// GUANDAN (掼蛋, "throw eggs") — adapter that plugs the Guandan Table rules engine and bots
// (copied unchanged into ./guandan/) into Card Night's room/host system.
import './guandan/engine.js';
import './guandan/bot.js';
import { render } from './guandan-ui.js';

const GD = globalThis.GD;
const BOT = globalThis.BOT;
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const RK = (r) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r] || String(r));
const TEAM_NAMES = ['Team Yolk', 'Team Robin'];
const clone = (x) => JSON.parse(JSON.stringify(x));

const fail = (err) => { if (err) throw new Error(err); };
const payOf = (f, seat) => (f.tribute || []).find((t) => typeof t === 'object' && t.from === seat && !t.gave);
const backOf = (f, seat) => (f.tribute || []).find((t) => typeof t === 'object' && t.to === seat && t.gave && !t.back);

const game = {
  id: 'guandan',
  name: 'Guandan',
  subtitle: '掼蛋 · throw eggs!',
  blurb: '4, 6 or 8 players in two teams. Climb from 2 to A by getting rid of your cards first: pairs, straights, plates, and egg-cracking bombs!',
  seatOptions: [4, 6, 8],
  defaultSeats: 4,
  teamOf: (s) => s % 2,
  teamNames: TEAM_NAMES,
  cfgFields: [
    { key: 'lv0', label: 'Team Yolk starts on', options: RANKS.map((r) => [r, RK(r)]) },
    { key: 'lv1', label: 'Team Robin starts on', options: RANKS.map((r) => [r, RK(r)]) },
    { key: 'decl', label: 'First hand is played at', options: [[0, 'Team Yolk’s level'], [1, 'Team Robin’s level']] },
    { key: 'botLevel', label: 'Bots', options: [['medium', 'Medium'], ['hard', 'Hard (plays for its team)']] },
  ],
  defaultCfg: () => ({ lv0: 2, lv1: 2, decl: 0, botLevel: 'medium' }),
  rulesHTML: `
    <p><b>Teams:</b> 4, 6 or 8 players in two teams, sitting alternately (Team Yolk 🟡 and Team Robin 🔵). One deck per two players, jokers included, and everyone gets 27 cards.</p>
    <p><b>Goal:</b> get rid of all your cards. When a hand ends, the team whose players finished earlier (the lower total of finishing places) wins and moves its level up by 1–3. Your team wins the game by winning a hand played at <b>its own level A</b>.</p>
    <p><b>The level card:</b> each hand is played at the winning team's level (e.g. 7s). That rank is the highest normal card (above A, below jokers), and the <b>heart of that rank is wild</b>. It can stand in for any card except a joker.</p>
    <p><b>What you can play:</b> single, pair, triple, full house (3+2), straight (5 in a row), tube (3 pairs in a row), plate (2 triples in a row). Follow the same shape with a higher one, or pass. A–2–3–4–5 counts as a straight.</p>
    <p><b>Bombs</b> beat everything else: 4+ of a kind (more cards beat fewer), a straight flush beats a 5-card bomb, and the <b>joker bomb</b> (every joker in play) beats all.</p>
    <p><b>Tribute:</b> after the first hand, the losing team's last finishers give their highest card to the winners, who give back a card of 10 or lower. There's no tribute if the payers hold all the big jokers.</p>
    <p class="muted sm">Rules engine from the Guandan Table site.</p>`,

  init(cfg, n, names) {
    cfg = { ...game.defaultCfg(), ...cfg };
    const uids = Array.from({ length: n }, (_, i) => 'seat' + i);
    const f = GD.newGame(names, uids, [cfg.lv0, cfg.lv1], cfg.decl, 0);
    f.botLevel = cfg.botLevel;
    f.events = []; // simple counter for the UI
    return f;
  },

  act(f, seat, a) {
    if (a.type === 'play') {
      const ids = Array.isArray(a.ids) ? a.ids.map(String) : [];
      const before = f.last;
      fail(GD.play(f, seat, ids));
      f.lastEvent = { t: 'play', seat, ids, c: f.log[f.log.length - 1]?.c, beat: !!before, k: (f.lastEvent?.k || 0) + 1 };
      return;
    }
    if (a.type === 'pass') { fail(GD.pass(f, seat)); f.lastEvent = { t: 'pass', seat, k: (f.lastEvent?.k || 0) + 1 }; return; }
    if (a.type === 'pay') { fail(GD.pay(f, seat, String(a.id))); f.lastEvent = { t: 'pay', seat, k: (f.lastEvent?.k || 0) + 1 }; return; }
    if (a.type === 'giveBack') { fail(GD.giveBack(f, seat, String(a.id))); f.lastEvent = { t: 'back', seat, k: (f.lastEvent?.k || 0) + 1 }; return; }
    if (a.type === 'next') {
      if (f.phase !== 'done') throw new Error('Not ready for the next hand.');
      GD.nextHand(f);
      f.lastEvent = { t: 'deal', k: (f.lastEvent?.k || 0) + 1 };
      return;
    }
    throw new Error('Unknown action');
  },

  pending(f) {
    if (f.phase === 'play') return [f.turn];
    if (f.phase === 'return') {
      const out = [];
      for (let s = 0; s < f.n; s++) if (payOf(f, s) || backOf(f, s)) out.push(s);
      return out;
    }
    return [];
  },
  botDelay: (f) => (f.phase === 'return' ? 900 : f.last ? 1000 : 1400),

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
    const ids = BOT.decide(f, seat, f.botLevel || 'medium');
    if (ids && GD.choose(ids, f.L, f.last ? f.last.c : null, f.n)) return { type: 'play', ids };
    if (f.last) return { type: 'pass' };
    return { type: 'play', ids: [GD.sortHand(f.hands[seat], f.L).pop()] };
  },

  publicView(f) {
    const p = clone(f);
    p.counts = Array.from({ length: f.n }, (_, i) => f.hands[i].length);
    delete p.hands;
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
  render,
};
export default game;
export { GD, RK, TEAM_NAMES };
