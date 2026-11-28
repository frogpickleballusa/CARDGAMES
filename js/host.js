// The host runs the game engine (and the bots). Other players send actions;
// the host validates them, updates the state and publishes public + per-player views.
export class Host {
  constructor({ game, code = null, net = null, seats, cfg, mySeat, onView, onError }) {
    Object.assign(this, { game, code, net, seats, cfg, mySeat, onView, onError });
    this.q = Promise.resolve();
    this.botTimer = null;
    this.full = null;
    this.dirtySeats = false;
  }

  names() {
    return this.seats.map((s, i) => s?.name || `Seat ${i + 1}`);
  }

  start() {
    return this.enqueue(async () => {
      this.full = this.game.init(this.cfg, this.seats.length, this.names());
      this.full._lastAction = this.full._lastAction || 0;
      this.full.hostSeat = this.mySeat;
      await this.publish({ clear: true, status: 'playing', seats: true });
      this.scheduleBots();
    });
  }

  resume(full) {
    this.full = full;
    this.full.hostSeat = this.mySeat;
    return this.enqueue(async () => {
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

  async applyRemote(row) {
    if (!this.full || row.id <= (this.full._lastAction || 0)) return;
    this.full._lastAction = row.id;
    const seat = this.seats.findIndex((s) => s && !s.bot && s.uid === row.uid);
    if (seat < 0) return;
    await this.apply(seat, row.action, false);
  }

  async apply(seat, action, isLocal) {
    if (action.type === 'restart') {
      if (seat !== this.mySeat) return;
      const last = this.full?._lastAction || 0;
      this.full = this.game.init(this.cfg, this.seats.length, this.names());
      this.full._lastAction = last;
      this.full.hostSeat = this.mySeat;
    } else {
      try {
        this.game.act(this.full, seat, action);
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
    if (!this.full || !this.game.deadline) return;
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
    if (!this.full) return;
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
      await this.publish({ seats: true, clear: true });
      this.scheduleBots();
    });
  }

  // Show the new state on this device right away, then save it in the background.
  // Saves run one at a time in order; if several pile up, only the newest state is written
  // (it contains everything), so a slow connection never holds up the game.
  async publish({ clear = false, status = null, seats = false }) {
    const pub = this.game.publicView(this.full);
    this.onView?.(pub, this.game.privateView(this.full, this.mySeat), this.seats);
    if (!this.net) return;
    const hands = this.seats
      .map((s, i) => (s && !s.bot && s.uid ? { seat: i, uid: s.uid, view: this.game.privateView(this.full, i) } : null))
      .filter(Boolean);
    const prev = this.pendingSave;
    this.pendingSave = {
      code: this.code, pub, full: JSON.parse(JSON.stringify(this.full)), hands,
      seats: seats || prev?.seats ? this.seats : null,
      status: status ?? prev?.status ?? null,
      clear: clear || !!prev?.clear,
    };
    if (!this.saving) this.saveLoop();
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
