// The host runs the game engine (and the bots). Other players send actions;
// the host validates them, updates the state and publishes public + per-player views.
export class Host {
  constructor({ game, code = null, net = null, fast = null, seats, cfg, mySeat, onView, onError, skin = 'classic' }) {
    Object.assign(this, { game, code, net, fast, seats, cfg, mySeat, onView, onError, skin });
    this.q = Promise.resolve();
    this.botTimer = null;
    this.full = null;
    this.dirtySeats = false;
  }

  // Tell the game which seats are bots (Guandan take-backs skip over bot moves).
  syncBots() {
    if (!this.full) return;
    this.full.botSeats = this.seats.map((s) => !!s?.bot);
    // each bot's own difficulty (set per seat in the lobby), falling back to the room's default
    this.full.botLevels = this.seats.map((s) => (s?.bot ? (s.level || this.cfg?.botLevel || 'medium') : null));
    // seats whose player handed them to a bot for now (they can take them back)
    this.full.away = this.seats.map((s) => !!s?.away);
  }

  // Finished hands for the recap, straight from the game on this device.
  recaps() {
    return (this.game.archive?.(this.full || {}) || []).map((x) => x.data);
  }

  names() {
    return this.seats.map((s, i) => s?.name || `Seat ${i + 1}`);
  }

  start() {
    return this.enqueue(async () => {
      this.full = this.game.init(this.cfg, this.seats.length, this.names());
      this.full._lastAction = this.full._lastAction || 0;
      this.full.hostSeat = this.mySeat;
      this.full._seq = Date.now(); // keeps counting up even across a brand-new game in the same room
      this.full._gid = Date.now().toString(36); // identifies this game (coins are paid once per game)
      this.syncBots();
      await this.publish({ clear: true, status: 'playing', seats: true });
      this.scheduleBots();
    });
  }

  resume(full) {
    this.full = full;
    this.full.hostSeat = this.mySeat;
    this.syncBots();
    return this.enqueue(async () => {
      // recaps are kept in their own table, not in the saved game state
      if (this.net && this.game.archive && this.full.gid) {
        try {
          const f = this.full;
          f.recaps = (await this.net.fetchRecaps(this.code, f.gid)).filter((r) => r.hand < f.hand || (r.hand === f.hand && (f.phase === 'done' || f.phase === 'over')));
          this.savedRecaps = new Set(this.full.recaps.map((r) => this.full.gid + ':' + r.hand + ':' + (r.moves?.length || 0)));
        } catch (e) { console.warn(e); }
      }
      await this.publish({ status: 'playing' });
      if (this.net) {
        const rows = await this.net.fetchActions(this.code, this.full._lastAction || 0);
        for (const r of rows) await this.applyRemote(r);
      }
      this.scheduleBots();
    });
  }

  enqueue(fn) {
    this.q = this.q.then(fn).catch((e) => { console.error(e); this.onError?.(e.message || String(e)); });
    return this.q;
  }

  // An action from this device's own player.
  local(action) {
    return this.enqueue(() => this.apply(this.mySeat, action, true));
  }

  // An action row from another player (via Supabase).
  remote(row) {
    return this.enqueue(() => this.applyRemote(row));
  }

  // An action that came over the fast lane (already checked as really from that player).
  fastAction(uid, action) {
    return this.enqueue(() => this.applyFrom(uid, action));
  }

  async applyRemote(row) {
    if (!this.full || row.id <= (this.full._lastAction || 0)) return;
    this.full._lastAction = row.id;
    await this.applyFrom(row.uid, row.action, true);
  }

  // Each move carries a per-device number that only goes up, so a move that arrives twice
  // (fast lane + database) is only played once.
  async applyFrom(uid, action, viaDb = false) {
    if (!this.full || !action) return;
    // a player who subbed out can still ask for their seat back
    const seat = this.seats.findIndex((s) => s && s.uid === uid && (!s.bot || (s.away && action.type === '_subIn')));
    if (seat < 0) return;
    const n = action._n;
    if (n != null) {
      const seen = (this.full._nonce ||= {});
      if (n <= (seen[uid] || 0)) { if (viaDb && this.net) await this.publish({ quiet: true }); return; }
      seen[uid] = n;
    }
    await this.apply(seat, action, false);
  }

  async apply(seat, action, isLocal) {
    if (action.type === '_subOut' || action.type === '_subIn') {
      // a player hands their own seat to an expert bot (e.g. they have to leave), or takes it back
      const s = this.seats[seat];
      if (!this.full || !s) return;
      if (action.type === '_subOut') { if (s.bot) return; this.seats[seat] = { ...s, bot: true, away: true, level: 'expert' }; }
      else { if (!s.away) return; const { away, level, ...rest } = s; this.seats[seat] = { ...rest, bot: false }; }
      this.syncBots();
      await this.publish({ seats: true, clear: true });
      this.scheduleBots();
      return;
    }
    if (action.type === '_skin') {
      // each player's own deck skin (their cards are shown in it for everyone)
      if (!this.full || typeof action.skin !== 'string' || !/^[a-z]-[a-z0-9]+$|^classic$/.test(action.skin)) return;
      (this.full._skins ||= {})[seat] = action.skin;
      await this.publish({});
      return;
    }
    if (action.type === '_pause' || action.type === '_resume') {
      // any player can pause or resume; while paused, bots, the turn timer and moves all wait
      if (!this.full) return;
      const p = this.full._pause;
      if (action.type === '_pause') {
        if (p) return;
        this.full._pause = { by: seat, at: Date.now() };
      } else {
        if (!p) return;
        if (typeof this.full.turnAt === 'number') this.full.turnAt += Date.now() - p.at; // give back the time spent paused
        this.full._pause = null;
      }
      await this.publish({});
      this.scheduleBots();
      return;
    }
    if (this.full?._pause && action.type !== 'restart') {
      if (isLocal) this.onError?.('The game is paused. Tap Resume to keep playing.');
      return;
    }
    if (action.type === 'restart') {
      if (seat !== this.mySeat) return;
      const last = this.full?._lastAction || 0, seq = this.full?._seq || 0, nonce = this.full?._nonce || {}, skins = this.full?._skins;
      this.full = this.game.init(this.cfg, this.seats.length, this.names());
      this.full._lastAction = last; this.full._seq = seq; this.full._nonce = nonce; this.full._skins = skins;
      this.full._gid = Date.now().toString(36);
      this.full.hostSeat = this.mySeat;
      this.syncBots();
    } else {
      // bookkeeping the game doesn't own (a take-back restores an old snapshot, but these must never go backwards)
      const keep = { _seq: this.full._seq, _nonce: this.full._nonce, _lastAction: this.full._lastAction, botSeats: this.full.botSeats, botLevels: this.full.botLevels, away: this.full.away, _pause: this.full._pause, _gid: this.full._gid, _skins: this.full._skins };
      try {
        this.game.act(this.full, seat, action);
        Object.assign(this.full, keep);
      } catch (e) {
        if (isLocal) this.onError?.(e.message);
        if (this.net && !isLocal) await this.publish({}); // keep the record of _lastAction
        return;
      }
    }
    await this.publish({});
    this.scheduleBots();
  }

  // Turn timer: games that have one report a deadline; when a human's time runs out the host plays a time-out for them.
  scheduleTimer() {
    clearTimeout(this.turnTimer);
    if (!this.full || !this.game.deadline || this.full._pause) return;
    const d = this.game.deadline(this.full);
    if (!d || this.seats[d.seat]?.bot) return;
    this.turnTimer = setTimeout(() => this.enqueue(async () => {
      const now = this.game.deadline(this.full);
      if (!now || now.seat !== d.seat || now.at !== d.at) return;
      try { this.game.act(this.full, d.seat, { type: 'timeout' }); } catch (e) { return; }
      await this.publish({});
      this.scheduleBots();
    }), Math.max(0, d.at - Date.now()));
  }

  scheduleBots() {
    this.scheduleTimer();
    clearTimeout(this.botTimer);
    if (!this.full || this.full._pause) return;
    const botSeat = () => {
      const req = this.game.pending(this.full).find((x) => this.seats[x]?.bot);
      if (req != null) return req;
      return (this.game.optional?.(this.full) || []).find((x) => this.seats[x]?.bot);
    };
    if (botSeat() == null) return;
    const delay = this.game.botDelay ? this.game.botDelay(this.full) : 800;
    this.botTimer = setTimeout(() => this.enqueue(async () => {
      const s = botSeat();
      if (s == null) return;
      const a = this.game.bot(this.full, s);
      try { this.game.act(this.full, s, a); } catch (e) { console.error('bot error', e, a); return; }
      await this.publish({});
      this.scheduleBots();
    }), delay);
  }

  // Host-only: hand a seat to a bot (e.g. someone dropped) or give it back.
  setBot(seat, isBot) {
    return this.enqueue(async () => {
      const s = this.seats[seat];
      if (!s) return;
      this.seats[seat] = { ...s, bot: isBot };
      if (!isBot) delete this.seats[seat].away;
      this.syncBots();
      await this.publish({ seats: true, clear: true });
      this.scheduleBots();
    });
  }

  // The deck skin of every seat: the host's own, what each player told us, plain for bots.
  seatSkins() {
    return this.seats.map((s, i) => (!s || (s.bot && !s.away) ? 'classic' : i === this.mySeat ? (this.skin || 'classic') : (this.full?._skins?.[i] || 'classic')));
  }

  // Show the new state on this device right away, then save it in the background.
  // Saves run one at a time in order; if several pile up, only the newest state is written
  // (it contains everything), so a slow connection never holds up the game.
  async publish({ clear = false, status = null, seats = false, quiet = false }) {
    // every published state gets a number, so devices can ignore anything older that arrives late
    const seq = quiet ? (this.full._seq || 0) : (this.full._seq = (this.full._seq || 0) + 1);
    const pub = { ...this.game.publicView(this.full), _seq: seq, _pause: this.full._pause || null,
      _skin: this.skin || 'classic', _skins: this.seatSkins(), _gid: this.full._gid || null,
      _standings: this.game.standings ? this.game.standings(this.full) : null };
    delete pub._nonce;
    if (!quiet) this.onView?.(pub, this.game.privateView(this.full, this.mySeat), this.seats);
    if (!this.net) return;
    const hands = this.seats
      .map((s, i) => (s && (!s.bot || s.away) && s.uid ? { seat: i, uid: s.uid, view: { ...this.game.privateView(this.full, i), _seq: seq } } : null))
      .filter(Boolean);
    // fast lane first (guests see the move in a few hundredths of a second), then the database save
    if (this.fast && !quiet) this.fast.sendViews(hands.filter((h) => h.seat !== this.mySeat), pub).catch((e) => console.warn(e));
    this.saveRecaps();
    const prev = this.pendingSave;
    const full = JSON.parse(JSON.stringify({ ...this.full, recaps: null }));
    delete full.recaps;
    this.pendingSave = {
      code: this.code, pub, full, hands,
      seats: seats || prev?.seats ? this.seats : null,
      status: status ?? prev?.status ?? null,
      clear: clear || !!prev?.clear,
    };
    if (!this.saving) this.saveLoop();
  }

  // Save each newly finished hand's recap once, so guests can replay it.
  saveRecaps() {
    if (!this.net || !this.game.archive || !this.full?.gid) return;
    const done = (this.savedRecaps ||= new Set());
    for (const x of this.game.archive(this.full)) {
      const key = this.full.gid + ':' + x.hand + ':' + (x.data.moves?.length || 0); // a take-back that reopens a hand changes this
      if (done.has(key)) continue;
      done.add(key);
      this.net.saveRecap(this.code, this.full.gid, x.hand, x.data).catch((e) => { done.delete(key); console.warn('recap save', e); });
    }
  }

  async saveLoop() {
    this.saving = true;
    while (this.pendingSave) {
      const p = this.pendingSave;
      this.pendingSave = null;
      for (let tries = 0; ; tries++) {
        try {
          await this.net.hostSave(p);
          break;
        } catch (e) {
          if (tries >= 4) { this.onError?.('Connection problem: ' + e.message); break; }
          await new Promise((r) => setTimeout(r, 600 * (tries + 1)));
        }
      }
    }
    this.saving = false;
  }

  // Resolves once everything published so far has been saved (used before leaving).
  async flush() {
    while (this.saving || this.pendingSave) await new Promise((r) => setTimeout(r, 50));
  }

  stop() {
    clearTimeout(this.botTimer);
    clearTimeout(this.turnTimer);
    this.full = null;
  }
}
