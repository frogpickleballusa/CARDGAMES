// LITERATURE (Fish) — engine, bot and UI.
import { RANKS, suitOf, rankOf, shuffle } from '../cards.js';
import { render } from './literature-ui.js';

const LOW = ['2', '3', '4', '5', '6', '7'];
const HIGH = ['9', 'T', 'J', 'Q', 'K', 'A'];
const TEAM_NAMES = ['Team Coral', 'Team Lagoon'];
const team = (s) => s % 2;

export function setOf(c) {
  if (c[0] === 'X' || c[0] === '8') return '8J';
  return suitOf(c) + (LOW.includes(rankOf(c)) ? 'L' : 'H');
}
function setCards(id) {
  if (id === '8J') return ['8C', '8D', '8H', '8S', 'XB', 'XR'];
  const s = id[0];
  return (id[1] === 'L' ? LOW : HIGH).map((r) => r + s);
}
const ORDER_IDX = (c) => {
  const id = setOf(c);
  const sets = ['SL', 'SH', 'HL', 'HH', 'CL', 'CH', 'DL', 'DH', '8J'];
  return sets.indexOf(id) * 20 + (c[0] === 'X' ? (c[1] === 'B' ? 18 : 19) : RANKS.indexOf(rankOf(c)));
};
const sortHand = (h) => h.slice().sort((a, b) => ORDER_IDX(a) - ORDER_IDX(b));

function allSetIds(cfg) {
  const ids = [];
  for (const s of ['S', 'H', 'C', 'D']) ids.push(s + 'L', s + 'H');
  if (cfg.jokers) ids.push('8J');
  return ids;
}

// ---------- engine helpers ----------
function holderOf(f, c) {
  return f.hands.findIndex((h) => h.includes(c));
}
function fixTurn(f) {
  if (f.phase === 'over') return;
  const n = f.n;
  if (f.hands[f.turn].length > 0) { f.phase = 'play'; return; }
  const mates = [...Array(n).keys()].filter((s) => s !== f.turn && team(s) === team(f.turn) && f.hands[s].length);
  if (mates.length === 1) { f.turn = mates[0]; f.phase = 'play'; return; }
  if (mates.length > 1) { f.phase = 'pass'; return; }
  for (let k = 1; k <= n; k++) {
    const s = (f.turn + k) % n;
    if (f.hands[s].length) { f.turn = s; f.phase = 'play'; return; }
  }
}
function askable(f, seat) {
  // cards this seat may ask for
  const hand = f.hands[seat];
  const out = [];
  for (const id of f.setIds) {
    if (f.owner[id] !== null) continue;
    const cards = setCards(id);
    if (!cards.some((c) => hand.includes(c))) continue;
    for (const c of cards) if (!hand.includes(c)) out.push(c);
  }
  return out;
}
const opponentsWithCards = (f, seat) => [...Array(f.n).keys()].filter((s) => team(s) !== team(seat) && f.hands[s].length);

const game = {
  id: 'literature',
  name: 'Literature',
  subtitle: 'a.k.a. Fish · team deduction',
  blurb: '2 teams. Ask opponents for cards and remember everything you hear. Claim the most half-suits to win.',
  seatOptions: [6, 8],
  defaultSeats: 6,
  cfgFields: [
    { key: 'jokers', label: 'Deck', options: [[false, '48 cards (no 8s) · 8 sets'], [true, '54 cards (8s + Jokers) · 9 sets']] },
    { key: 'wrongClaim', label: 'Wrong claim (cards all on your team)', options: [['void', 'Set is cancelled'], ['opponents', 'Opponents get the set']] },
    { key: 'claimAnytime', label: 'When can you claim?', options: [[false, 'Only on your turn'], [true, 'Any time']] },
  ],
  defaultCfg: () => ({ jokers: false, wrongClaim: 'void', claimAnytime: false }),
  teamOf: (s) => team(s),
  teamNames: TEAM_NAMES,
  rulesHTML: `
    <p><b>2 teams</b> (6 or 8 players), with teammates sitting in alternate seats. The 8s are removed, which leaves 8 <b>half-suits</b> of 6 cards each: Low (2–7) and High (9–A) of every suit. (In the jokers variant, the four 8s plus 2 jokers make a 9th set.)</p>
    <p><b>On your turn</b>, ask one opponent for one specific card. You must already hold another card from that half-suit, and you can't ask for a card you already have.</p>
    <ul><li>If they have it, they hand it over and <b>you go again</b>.</li><li>If not, <b>it becomes their turn</b>.</li></ul>
    <p>Everyone sees every question and answer, so pay attention! No table talk: you can't tell teammates what you're holding.</p>
    <p><b>Claiming:</b> name which teammate holds each card of a half-suit. If you get every card right, your team wins the set. If any card is with the opponents, they win it. If all the cards are on your team but you placed one wrong, the set is cancelled (or goes to the opponents, depending on settings).</p>
    <p>If you run out of cards, you pass your turn to a teammate. When every set has been claimed, the team with the most sets wins.</p>`,

  init(cfg, n, names) {
    cfg = { ...game.defaultCfg(), ...cfg };
    const setIds = allSetIds(cfg);
    const deck = shuffle(setIds.flatMap(setCards));
    const hands = Array.from({ length: n }, () => []);
    deck.forEach((c, i) => hands[i % n].push(c));
    const owner = {};
    for (const id of setIds) owner[id] = null;
    return {
      cfg, n, names, setIds, owner,
      hands: hands.map(sortHand),
      turn: Math.floor(Math.random() * n),
      phase: 'play', log: [], scores: [0, 0], winner: null,
    };
  },

  act(f, seat, a) {
    if (f.phase === 'over') throw new Error('Game over');
    if (a.type === 'ask') {
      if (f.phase !== 'play' || f.turn !== seat) throw new Error('Not your turn');
      const t = a.target;
      if (t == null || t < 0 || t >= f.n || team(t) === team(seat)) throw new Error('Ask an opponent');
      if (!f.hands[t].length) throw new Error('That player has no cards');
      if (!askable(f, seat).includes(a.card)) throw new Error('You can’t ask for that card');
      const ok = f.hands[t].includes(a.card);
      if (ok) {
        f.hands[t] = f.hands[t].filter((c) => c !== a.card);
        f.hands[seat] = sortHand([...f.hands[seat], a.card]);
      } else f.turn = t;
      f.log.push({ t: 'ask', from: seat, to: t, card: a.card, ok });
      fixTurn(f);
      return;
    }
    if (a.type === 'claim') {
      if (f.phase !== 'play' && !(f.cfg.claimAnytime)) throw new Error('Not now');
      if (!f.cfg.claimAnytime && f.turn !== seat) throw new Error('Not your turn');
      const id = a.set;
      if (!f.setIds.includes(id) || f.owner[id] !== null) throw new Error('That set is already done');
      const cards = setCards(id);
      const asg = a.assign || {};
      for (const c of cards) {
        const s = asg[c];
        if (s == null || team(s) !== team(seat)) throw new Error('Assign every card to someone on your team');
      }
      const holders = Object.fromEntries(cards.map((c) => [c, holderOf(f, c)]));
      const my = team(seat), other = 1 - my;
      let result;
      if (cards.some((c) => team(holders[c]) !== my)) result = other;
      else if (cards.every((c) => holders[c] === asg[c])) result = my;
      else result = f.cfg.wrongClaim === 'opponents' ? other : 'void';
      f.owner[id] = result;
      if (result === 0 || result === 1) f.scores[result] += 1;
      for (let s = 0; s < f.n; s++) f.hands[s] = f.hands[s].filter((c) => !cards.includes(c));
      f.log.push({ t: 'claim', by: seat, set: id, result: result === my ? 'won' : result === 'void' ? 'void' : 'lost', assign: asg, holders });
      if (f.setIds.every((x) => f.owner[x] !== null)) {
        f.phase = 'over';
        f.winner = f.scores[0] === f.scores[1] ? 'tie' : f.scores[0] > f.scores[1] ? 0 : 1;
        return;
      }
      fixTurn(f);
      return;
    }
    if (a.type === 'pass') {
      if (f.phase !== 'pass' || f.turn !== seat) throw new Error('Not now');
      if (team(a.to) !== team(seat) || !f.hands[a.to]?.length) throw new Error('Pick a teammate who has cards');
      f.turn = a.to;
      f.phase = 'play';
      f.log.push({ t: 'pass', from: seat, to: a.to });
      return;
    }
    throw new Error('Unknown action');
  },

  pending(f) {
    if (f.phase === 'play' || f.phase === 'pass') return [f.turn];
    return [];
  },
  botDelay: () => 950,
  bot: botMove,

  publicView(f) {
    return {
      phase: f.phase, names: f.names, n: f.n, turn: f.turn,
      counts: f.hands.map((h) => h.length),
      setIds: f.setIds, owner: f.owner, scores: f.scores, winner: f.winner,
      log: f.log, cfg: f.cfg,
    };
  },
  privateView(f, seat) {
    return { hand: f.hands[seat], askable: askable(f, seat) };
  },
  // final placing of each seat (1 = best) once the game is over, used for coins
  standings: (f) => (f.phase === 'over' ? f.names.map((_, s) => (f.winner === 'tie' || team(s) === f.winner ? 1 : 2)) : null),
  render,
};
export default game;

// ---------- bot ----------
// Builds knowledge purely from the public log + the bot's own hand (no peeking).
function knowledge(pub, seat, hand) {
  const n = pub.n;
  const known = new Map(); // card -> seat
  const notHas = Array.from({ length: n }, () => new Set());
  const showsSet = Array.from({ length: n }, () => new Set());
  for (const e of pub.log) {
    if (e.t === 'ask') {
      showsSet[e.from].add(setOf(e.card));
      notHas[e.from].add(e.card);
      if (e.ok) { known.set(e.card, e.from); notHas[e.to].add(e.card); notHas[e.from].delete(e.card); }
      else notHas[e.to].add(e.card);
    }
  }
  for (const c of hand) known.set(c, seat);
  for (const [c, s] of [...known]) if (s !== seat && hand.includes(c)) known.delete(c);
  const where = (c) => {
    if (hand.includes(c)) return [seat];
    if (known.has(c) && known.get(c) !== seat && pub.counts[known.get(c)] > 0) return [known.get(c)];
    const cands = [];
    for (let s = 0; s < n; s++) if (s !== seat && pub.counts[s] > 0 && !notHas[s].has(c)) cands.push(s);
    return cands;
  };
  return { where, showsSet };
}

function botMove(f, seat) {
  const pub = game.publicView(f);
  const hand = f.hands[seat];
  const n = f.n;
  if (f.phase === 'pass') {
    const mates = [...Array(n).keys()].filter((s) => s !== seat && team(s) === team(seat) && f.hands[s].length);
    mates.sort((a, b) => f.hands[b].length - f.hands[a].length);
    return { type: 'pass', to: mates[0] };
  }
  const K = knowledge(pub, seat, hand);
  const myTeam = team(seat);
  const active = f.setIds.filter((id) => f.owner[id] === null);

  // 1. certain claims
  for (const id of active) {
    const cards = setCards(id);
    const locs = cards.map((c) => K.where(c));
    if (locs.every((l) => l.length === 1 && team(l[0]) === myTeam) && cards.some((c) => hand.includes(c))) {
      return { type: 'claim', set: id, assign: Object.fromEntries(cards.map((c, i) => [c, locs[i][0]])) };
    }
  }
  // 2. asks
  const opps = opponentsWithCards(f, seat);
  let best = null, bestScore = -Infinity;
  for (const c of askable(f, seat)) {
    const l = K.where(c);
    if (l.length === 1 && team(l[0]) === myTeam) continue; // teammate has it
    const mine = setCards(setOf(c)).filter((x) => hand.includes(x)).length;
    for (const o of opps) {
      if (!l.includes(o)) continue;
      let score = l.length === 1 ? 1000 : 10 + mine * 3 + f.hands[o].length;
      if (K.showsSet[o].has(setOf(c))) score += 25;
      score += Math.random() * 4;
      if (score > bestScore) { bestScore = score; best = { type: 'ask', target: o, card: c }; }
    }
  }
  if (best && bestScore >= 1000) return best;
  // 3. near-certain claim: every card is either known on my team, or only teammates are candidates
  for (const id of active) {
    const cards = setCards(id);
    if (!cards.some((c) => hand.includes(c))) continue;
    const locs = cards.map((c) => K.where(c));
    if (locs.every((l) => l.length && l.every((s) => team(s) === myTeam)) && locs.filter((l) => l.length > 1).length <= (best ? 0 : 6)) {
      return { type: 'claim', set: id, assign: Object.fromEntries(cards.map((c, i) => [c, locs[i][0]])) };
    }
  }
  if (best) return best;
  // 4. forced claim (no legal asks): best guess
  const mates = [...Array(n).keys()].filter((s) => team(s) === myTeam);
  const id = active.find((x) => setCards(x).some((c) => hand.includes(c))) || active[0];
  const cards = setCards(id);
  const assign = {};
  for (const c of cards) {
    const l = K.where(c).filter((s) => team(s) === myTeam);
    assign[c] = l[0] ?? mates.sort((a, b) => f.hands[b].length - f.hands[a].length)[0];
  }
  return { type: 'claim', set: id, assign };
}

