// GUANDAN (掼蛋, "throw eggs") — adapter that plugs the Guandan Table rules engine and bots
// (copied unchanged into ./guandan/) into Card Night's room/host system.
import './guandan/engine.js';
import './guandan/bot.js';
import './guandan/recap.js';
import { render } from './guandan-ui.js';

const GD = globalThis.GD;
const BOT = globalThis.BOT;
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const RK = (r) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r] || String(r));
const TEAM_NAMES = ['Team Yolk', 'Team Robin', 'Team Mint', 'Team Plum'];
// 6 players can play as 3 teams of 2, 8 players as 4 teams of 2 (partners sit across from each other)
const nTeams = (cfg, n) => ((cfg?.teams === 3 || cfg?.teams === 4) && n === cfg.teams * 2 ? cfg.teams : 2);
const clone = (x) => JSON.parse(JSON.stringify(x));

const fail = (err) => { if (err) throw new Error(err); };
// snapshot without the previous snapshot, a pending request or the finished-hand recaps
const strip = (f) => { const c = clone({ ...f, prev: null, recaps: null }); delete c.prev; delete c.undoReq; delete c.recaps; return c; };
// put the table back the way it was before the last move, keeping who hosts and how far the action log got
function restore(f, seat) {
  const prev = f.prev;
  const keep = { hostSeat: f.hostSeat, botSeats: f.botSeats, botLevels: f.botLevels, away: f.away, gid: f.gid, _lastAction: f._lastAction, k: f.lastEvent?.k || 0, recaps: f.recaps || [] };
  for (const key of Object.keys(f)) delete f[key];
  Object.assign(f, prev, { hostSeat: keep.hostSeat, botSeats: keep.botSeats, botLevels: keep.botLevels, away: keep.away, gid: keep.gid, _lastAction: keep._lastAction });
  // recaps of hands that the take-back reopens are dropped
  f.recaps = keep.recaps.filter((r) => r.hand < f.hand);
  f.lastEvent = { t: 'undo', seat, k: keep.k + 1 };
  f.turnAt = Date.now();
}
const payOf = (f, seat) => (f.tribute || []).find((t) => typeof t === 'object' && t.from === seat && !t.gave);
const backOf = (f, seat) => (f.tribute || []).find((t) => typeof t === 'object' && t.to === seat && t.gave && !t.back);

const game = {
  id: 'guandan',
  name: 'Guandan',
  subtitle: '掼蛋 · throw eggs!',
  blurb: '4, 6 or 8 players in teams (2 teams, or 3-4 teams of 2). Climb from 2 to A by getting rid of your cards first: pairs, straights, plates, and egg-cracking bombs!',
  seatOptions: [4, 6, 8],
  defaultSeats: 4,
  teamOf: (s, cfg, n) => s % nTeams(cfg, n),
  teamNames: TEAM_NAMES,
  cfgFields: [
    { key: 'teams', label: 'Teams', options: [[2, '2 teams'], [3, '3 teams of 2 (6 players)'], [4, '4 teams of 2 (8 players)']] },
    { key: 'lv0', label: 'Team Yolk starts on', options: RANKS.map((r) => [r, RK(r)]) },
    { key: 'lv1', label: 'Team Robin starts on', options: RANKS.map((r) => [r, RK(r)]) },
    { key: 'lv2', label: 'Team Mint starts on (3 or 4 teams)', options: RANKS.map((r) => [r, RK(r)]) },
    { key: 'lv3', label: 'Team Plum starts on (4 teams)', options: RANKS.map((r) => [r, RK(r)]) },
    { key: 'decl', label: 'First hand is played at', options: [[0, 'Team Yolk’s level'], [1, 'Team Robin’s level'], [2, 'Team Mint’s level'], [3, 'Team Plum’s level']] },
    { key: 'timer', label: 'Turn timer', options: [[20, '20 seconds'], [0, 'Off'], [10, '10 seconds'], [15, '15 seconds'], [30, '30 seconds'], [45, '45 seconds'], [60, '60 seconds']] },
    { key: 'deal', label: 'Deal', options: [['balanced', 'Balanced (teams get similar bombs)'], ['random', 'Fully random']] },
    { key: 'trib', label: 'Tribute', options: [['off', 'Off (no tribute between hands)'], ['on', 'On (only between opposing teams)'], ['place', 'By placement (teammates can pay each other)']] },
    { key: 'botLevel', label: 'New bots start as', options: [['medium', 'Medium'], ['hard', 'Hard (plays for its team)'], ['expert', 'Expert (plans the whole hand)']] },
  ],
  defaultCfg: () => ({ teams: 2, lv0: 2, lv1: 2, lv2: 2, lv3: 2, decl: 0, botLevel: 'medium', timer: 20, trib: 'off' }),
  rulesHTML: `
    <p><b>Teams:</b> 4, 6 or 8 players in two teams, sitting alternately (Team Yolk 🟡 and Team Robin 🔵). One deck per two players, jokers included, and everyone gets 27 cards.</p>
    <p><b>3 or 4 teams:</b> with 6 or 8 players you can pick 3 or 4 teams of 2 (Yolk 🟡, Robin 🔵, Mint 🟢, Plum 🟣). Partners sit across from each other and every team has its own level. The team of the first player out wins the hand and moves up by where the partner finished: 2nd +3, 3rd or 4th +2, later +1. The hand ends as soon as that partner is out; anyone still holding cards is placed by how few they have left. On a +3 the last two players pay tribute, otherwise the last one.</p>
    <p><b>Goal:</b> get rid of all your cards. When a hand ends, the team whose players finished earlier (the lower total of finishing places) wins and moves its level up by 1–3. Your team wins the game by winning a hand played at <b>its own level A</b>.</p>
    <p><b>The level card:</b> each hand is played at the winning team's level (e.g. 7s). That rank is the highest normal card (above A, below jokers), and the <b>heart of that rank is wild</b>. It can stand in for any card except a joker.</p>
    <p><b>What you can play:</b> single, pair, triple, full house (3+2), straight (5 in a row), tube (3 pairs in a row), plate (2 triples in a row). Follow the same shape with a higher one, or pass. A–2–3–4–5 counts as a straight. Jokers pair or make a triple only with the same kind (small with small, big with big); a triple of same-kind jokers can be the triple of a full house, and ranks above any other full house.</p>
    <p><b>Bombs</b> beat everything else: 4+ of a kind (more cards beat fewer), a straight flush beats a 5-card bomb, and the <b>joker bomb</b> (every joker in play) beats all.</p>
    <p><b>Tribute:</b> after the first hand, the losing team's last finishers give their highest card to the winners, who give back a card of 10 or lower (not a joker or a card of the level being played, e.g. no 3s when playing 3s). There's no tribute if the payers hold all the big jokers. The host can turn tribute off (in the setup, or between hands); then the first player out last hand simply leads the next one. Tribute is <b>Off</b> unless the setup turns it on. <b>On</b> means tribute only goes between opposing teams; <b>By placement</b> means the top finishers get tribute from the bottom finishers whatever their team, so teammates can pay each other. The host can switch it between hands.</p>
    <p><b>Take-backs:</b> right after your own move you can ask to take it back, even after bots have played since (their moves are undone too). The host can undo their own move straight away; anyone else's request waits for the host to approve or deny it.</p>
    <p><b>Deal:</b> <i>Balanced</i> (the default) shuffles normally but throws out lopsided deals, so both teams start with a similar number of bombs, wild hearts and jokers. <i>Fully random</i> deals exactly as it comes.</p>
    <p><b>End of a hand:</b> the last play and everyone's leftover cards stay on show until the host deals the next hand. <b>Recap</b> replays any hand of the game with every hand face-up, for everyone.</p>
    <p><b>Sub out:</b> if you have to leave mid-game, tap 🤖 <b>Sub me out</b>: an expert bot plays your seat until you tap ↩ <b>Take my seat back</b>.</p>
    <p><b>Pause:</b> anyone can pause the game for everyone (⏸ at the top); timers and bots wait until someone resumes.</p>
    <p><b>Turn timer</b> (if on): when your time runs out you pass automatically, or if you were leading, the lead moves to the next player. The opening lead of each hand is untimed; the timer starts once the first cards are played, and every turn after that is timed, including leading a new trick.</p>
    <p>Swipe sideways across your cards to flip them face down (swipe again to show them).</p>
    <p class="muted sm">Rules engine from the Guandan Table site.</p>`,

  init(cfg, n, names) {
    cfg = { ...game.defaultCfg(), ...cfg };
    const uids = Array.from({ length: n }, (_, i) => 'seat' + i);
    const f = GD.newGame(names, uids, [cfg.lv0, cfg.lv1, cfg.lv2, cfg.lv3], cfg.decl, cfg.timer, cfg.deal, cfg.trib, nTeams(cfg, n));
    f.botLevel = cfg.botLevel;
    f.gid = Date.now(); // tells this game's recaps apart from an earlier game in the same room
    f.turnAt = Date.now();
    return f;
  },

  act(f, seat, a) {
    const bump = (ev) => { f.lastEvent = { ...ev, k: (f.lastEvent?.k || 0) + 1 }; f.turnAt = Date.now(); };
    if (a.type === 'play' || a.type === 'pass') {
      if (f.undoReq) throw new Error('Paused while the host decides on a take-back.');
      const before = strip(f);
      if (a.type === 'play') {
        const ids = Array.isArray(a.ids) ? a.ids.map(String) : [];
        fail(GD.play(f, seat, ids));
        bump({ t: 'play', seat, ids, c: f.log[f.log.length - 1]?.c });
      } else {
        fail(GD.pass(f, seat));
        bump({ t: 'pass', seat });
      }
      // remember the table before this move, so the player can ask to take it back.
      // Bot moves don't count: a take-back always goes back to before the last real person's move
      // (undoing any bot plays that came after it).
      if (!f.botSeats?.[seat]) { f.prev = before; f.prevSeat = seat; }
      f.timedOut = null;
      return;
    }
    if (a.type === 'timeout') {
      // sent by the host's clock when a human player runs out of time
      const d = game.deadline(f);
      if (!d || d.seat !== seat || Date.now() < d.at - 1500) throw new Error('stale');
      const before = strip(f);
      fail(GD.timeout(f, seat));
      f.prev = before; f.prevSeat = seat; f.timedOut = seat;
      bump({ t: 'timeout', seat });
      return;
    }
    if (a.type === 'pay' || a.type === 'giveBack') {
      fail(a.type === 'pay' ? GD.pay(f, seat, String(a.id)) : GD.giveBack(f, seat, String(a.id)));
      delete f.prev; delete f.undoReq;
      bump({ t: a.type === 'pay' ? 'pay' : 'back', seat });
      return;
    }
    if (a.type === 'askUndo') {
      if (!f.prev || f.undoReq || f.prevSeat !== seat) throw new Error('Nothing to take back.');
      if (seat === f.hostSeat) { restore(f, seat); return; }
      f.undoReq = { seat };
      bump({ t: 'askUndo', seat });
      return;
    }
    if (a.type === 'approveUndo') {
      if (seat !== f.hostSeat) throw new Error('Only the host can approve.');
      if (!f.undoReq || !f.prev) throw new Error('Nothing to approve.');
      restore(f, f.undoReq.seat);
      return;
    }
    if (a.type === 'denyUndo') {
      if (seat !== f.hostSeat) throw new Error('Only the host can deny.');
      const who = f.undoReq?.seat;
      delete f.undoReq;
      bump({ t: 'denyUndo', seat: who });
      return;
    }
    if (a.type === 'setTrib') {
      if (seat !== f.hostSeat) throw new Error('Only the host can change tribute.');
      f.trib = a.trib === 'off' || a.trib === 'place' ? a.trib : 'on';
      bump({ t: 'setTrib' });
      return;
    }
    if (a.type === 'next') {
      if (f.phase !== 'done') throw new Error('Not ready for the next hand.');
      if (seat !== f.hostSeat) throw new Error('Only the host can deal the next hand.');
      if (f.undoReq) throw new Error('Paused while the host decides on a take-back.');
      GD.nextHand(f);
      delete f.prev;
      bump({ t: 'deal' });
      return;
    }
    throw new Error('Unknown action');
  },

  // Turn timer: the opening lead of each hand is untimed; every turn after the first play is timed.
  deadline(f) {
    const secs = typeof f.timer === 'number' ? f.timer : 0;
    if (!secs || f.phase !== 'play' || f.undoReq) return null;
    if (!f.log?.length && !f.last) return null; // no timer until the first play of each hand
    return { seat: f.turn, at: (f.turnAt || Date.now()) + secs * 1000 };
  },

  pending(f) {
    if (f.undoReq) return []; // everyone waits for the host's decision
    if (f.phase === 'play') return [f.turn];
    if (f.phase === 'return') {
      const out = [];
      for (let s = 0; s < f.n; s++) if (payOf(f, s) || backOf(f, s)) out.push(s);
      return out;
    }
    return [];
  },
  botDelay: (f) => (f.phase === 'return' ? 700 : f.last ? 750 : 1000),

  bot(f, seat) {
    if (f.phase === 'return') {
      const p = payOf(f, seat);
      if (p) return { type: 'pay', id: p.opts[0] };
      if (backOf(f, seat)) {
        const r = GD.sortHand(GD.returnable(f, seat), f.L);
        return { type: 'giveBack', id: r[r.length - 1] };
      }
      return null;
    }
    // Same choice the Guandan Table bot makes, with its safety net.
    const ids = BOT.decide(f, seat, (f.botLevels || [])[seat] || f.botLevel || 'medium');
    if (ids && GD.choose(ids, f.L, f.last ? f.last.c : null, f.n)) return { type: 'play', ids };
    if (f.last) return { type: 'pass' };
    return { type: 'play', ids: [GD.sortHand(f.hands[seat], f.L).pop()] };
  },

  publicView(f) {
    const p = clone({ ...f, prev: null });
    p.counts = Array.from({ length: f.n }, (_, i) => f.hands[i].length);
    delete p.hands;
    delete p.prev;
    delete p.rec; delete p.recaps; delete p._why;
    p.recapHands = (f.recaps || []).map((r) => r.hand);
    p.canUndo = f.prev ? f.prevSeat : null; // which seat may ask to take back the last move
    p.tribute = (f.tribute || []).map((t) => {
      if (typeof t !== 'object') return t;
      const { opts, ...rest } = t;
      return { ...rest, choosing: !!opts };
    });
    p.teamNames = TEAM_NAMES;
    return p;
  },
  privateView(f, seat) {
    const v = { hand: f.hands[seat] };
    const p = payOf(f, seat);
    if (p && f.phase === 'return') v.payOpts = p.opts;
    if (backOf(f, seat) && f.phase === 'return') v.returnable = GD.returnable(f, seat);
    return v;
  },
  // final placing of each seat (1 = best) once the game is over, used for coins
  standings: (f) => (f.phase === 'over' && f.winner != null ? f.names.map((_, s) => (s % 2 === f.winner ? 1 : 2)) : null),
  render,
  // finished hands, for the recap (saved by the host so everyone can replay them)
  archive: (f) => (f.recaps || []).map((r) => ({ hand: r.hand, data: r })),
  perBotLevel: true,
};
export default game;
export { GD, RK, TEAM_NAMES };
