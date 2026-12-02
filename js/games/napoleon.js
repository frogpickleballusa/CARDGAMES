// Napoleon (ナポレオン) — the Japanese trick-taking game with a secret partner.
// Standard rules from pagat.com, with every special rule as an on/off option.
import { deck52, shuffle, suitOf, rankOf, cardLabel, SUIT_SYM } from '../cards.js';
import { render } from './napoleon-ui.js';

const RANK_ORDER = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
const rv = (c) => RANK_ORDER.indexOf(rankOf(c));
export const BID_SUITS = ['C', 'D', 'H', 'S', 'N']; // N = no trump (only if allowed)
export const isScoring = (c) => c[0] !== 'X' && ['A', 'K', 'Q', 'J', 'T'].includes(rankOf(c));
const JOKER = 'XR';
const SAME_COLOR = { C: 'S', S: 'C', D: 'H', H: 'D' };

// Cards per hand and blind size by player count (one more card in the blind with a joker).
const DEAL = { 4: [12, 4], 5: [10, 2], 6: [8, 4] };
// Chips: [Napoleon, adjutant, each opponent] for a normal hand, by player count.
const PAY = { 4: [3, 1, 2], 5: [2, 1, 1], 6: [3, 1, 1] };

export const bidLabel = (b) => (b ? `${b.n}${b.s === 'N' ? ' NT' : SUIT_SYM[b.s]}` : '');
const bidRank = (b) => b.n * 10 + (b.s === 'N' ? 5 : BID_SUITS.indexOf(b.s));
export const beats = (a, b) => !b || bidRank(a) > bidRank(b);

export const rightJack = (trump) => (trump && trump !== 'N' ? 'J' + trump : null);
export const leftJack = (trump) => (trump && trump !== 'N' ? 'J' + SAME_COLOR[trump] : null);

// What's powerful in this trick: the first trick has no trumps (and, by default, no special cards).
function powers(f, trickNo) {
  const first = trickNo === 1;
  const fx = f.cfg.firstTrick; // 'none' | 'mighty' | 'all'
  return {
    mighty: !first || fx === 'mighty' || fx === 'all',
    jacks: !first || fx === 'all',
    trumps: !first,
    sameTwo: !first,
  };
}

// The suit the others must follow. A led joker calls for trumps (after the first trick).
function ledSuit(f, trick) {
  if (!trick.length) return null;
  const c = trick[0].card;
  if (c === JOKER) return f.trump !== 'N' && f.trickNo > 1 ? f.trump : null;
  return suitOf(c);
}

export function trickWinner(f, trick, trickNo = f.trickNo) {
  const p = powers(f, trickNo);
  const cards = trick.map((t) => t.card);
  const has = (c) => cards.includes(c);
  const who = (c) => trick.find((t) => t.card === c).seat;
  if (p.mighty && has('AS')) {
    if (f.cfg.yoromeki && has('QH')) return who('QH'); // the Q♥ seduces the Mighty
    return who('AS');
  }
  const rj = rightJack(f.trump), lj = leftJack(f.trump);
  if (p.jacks && rj && has(rj)) return who(rj);
  if (p.jacks && lj && has(lj)) return who(lj);
  if (cards[0] === JOKER && trickNo > 1) return trick[0].seat; // a led joker is the next strongest
  if (p.sameTwo && !has(JOKER)) {
    const s = suitOf(cards[0]);
    if (cards.every((c) => suitOf(c) === s) && has('2' + s)) return who('2' + s);
  }
  if (p.trumps && f.trump !== 'N') {
    const trumps = trick.filter((t) => t.card !== JOKER && suitOf(t.card) === f.trump);
    if (trumps.length) return trumps.reduce((a, b) => (rv(b.card) > rv(a.card) ? b : a)).seat;
  }
  const led = cards[0] === JOKER ? null : suitOf(cards[0]);
  const follow = trick.filter((t) => t.card !== JOKER && suitOf(t.card) === led);
  if (!follow.length) return trick[0].seat;
  return follow.reduce((a, b) => (rv(b.card) > rv(a.card) ? b : a)).seat;
}

export function legalCards(f, seat) {
  const hand = f.hands[seat];
  if (f.phase !== 'play' || f.turn !== seat) return [];
  if (!f.trick.length) {
    // can't lead the joker to the first trick
    const ok = hand.filter((c) => !(c === JOKER && f.trickNo === 1));
    return ok.length ? ok : hand;
  }
  const s = ledSuit(f, f.trick);
  if (!s) return hand;
  const follow = hand.filter((c) => c !== JOKER && suitOf(c) === s);
  if (!follow.length) return hand;
  return hand.includes(JOKER) ? [...follow, JOKER] : follow; // the joker can always be played
}

const pts = (cards) => cards.filter(isScoring).length;

function dealHand(f) {
  const n = f.n;
  const [per, blind] = DEAL[n];
  const deck = shuffle(f.cfg.joker ? [...deck52(), JOKER] : deck52());
  f.handNo += 1;
  f.hands = Array.from({ length: n }, (_, i) => sortCards(deck.slice(i * per, (i + 1) * per)));
  f.blind = deck.slice(n * per, n * per + blind + (f.cfg.joker ? 1 : 0));
  f.phase = 'bid';
  f.bids = Array(n).fill(null); // last thing each player said: {n,s} or 'pass'
  f.passed = Array(n).fill(false);
  f.high = null; // {seat, n, s}
  f.turn = (f.dealer + 1) % n;
  f.napoleon = null; f.trump = null; f.bid = null;
  f.called = null; f.adjutant = null; f.revealed = false; f.alone = false;
  f.trick = []; f.lastTrick = null; f.trickNo = 1;
  f.captured = Array.from({ length: n }, () => []);
  f.oppDiscard = [];
  f.handResult = null;
  f.justFinishedTrick = false;
  f.blindTaken = false;
}

// Hand sort: by suit, high to low (the joker at the end).
export function sortCards(cards, trump = null) {
  const order = ['S', 'H', 'C', 'D'];
  if (trump && trump !== 'N') order.splice(order.indexOf(trump), 1), order.unshift(trump);
  return cards.slice().sort((a, b) => {
    if (a === JOKER) return 1;
    if (b === JOKER) return -1;
    const s = order.indexOf(suitOf(a)) - order.indexOf(suitOf(b));
    return s || rv(b) - rv(a);
  });
}

function endBidding(f) {
  const h = f.high;
  f.napoleon = h.seat;
  f.trump = h.s;
  f.bid = { n: h.n, s: h.s };
  f.phase = 'call';
  f.turn = h.seat;
  f.hands.forEach((hand, i) => { f.hands[i] = sortCards(hand, f.trump); });
}

function finishHand(f) {
  const n = f.n;
  const team = f.alone ? [f.napoleon] : [f.napoleon, f.adjutant];
  const got = team.reduce((s, i) => s + pts(f.captured[i]), 0);
  const bidN = f.bid.n;
  const allTwenty = got === 20;
  const made = got >= bidN && !(f.cfg.siberia && bidN < 20 && allTwenty);
  const mult = bidN === 20 ? 2 : 1;
  const delta = Array(n).fill(0);
  if (f.alone) {
    for (let i = 0; i < n; i++) delta[i] = i === f.napoleon ? (n - 1) : -1;
  } else {
    const [pn, pa, po] = PAY[n];
    for (let i = 0; i < n; i++) delta[i] = i === f.napoleon ? pn : i === f.adjutant ? pa : -po;
  }
  for (let i = 0; i < n; i++) { delta[i] *= (made ? 1 : -1) * mult; f.scores[i] += delta[i]; }
  f.history.push(delta.slice());
  f.handResult = {
    got, bid: f.bid, made, siberia: f.cfg.siberia && bidN < 20 && allTwenty, alone: f.alone,
    napoleon: f.napoleon, adjutant: f.adjutant, called: f.called, delta,
    pts: f.captured.map(pts), blind: f.blind.slice(), oppDiscard: f.oppDiscard.slice(),
  };
  f.revealed = true;
  f.dealer = (f.dealer + 1) % n;
  if (f.handNo >= f.cfg.hands) {
    f.phase = 'gameOver';
    const best = Math.max(...f.scores);
    f.winners = f.scores.map((s, i) => (s === best ? i : -1)).filter((i) => i >= 0);
  } else f.phase = 'handEnd';
}

export const RULES_HTML = `
  <p><b>Napoleon (ナポレオン)</b>: one player bids to be Napoleon and secretly picks a partner, the <b>adjutant</b>. Everyone else teams up to stop them.</p>
  <p><b>Scoring cards:</b> only the A, K, Q, J and 10 of each suit count, 1 point each (20 in all).</p>
  <p><b>Deal:</b> 5 players get 10 cards each and 2 go face down as the blind (4 players: 12 each, 4 in the blind; 6 players: 8 each, 4 in the blind; one more with the joker).</p>
  <p><b>Bidding:</b> starting left of the dealer, bid how many scoring cards your team will take (11–20, or the minimum set for the game) and a trump suit, or pass. A pass is final. Higher numbers win; at the same number ♣ &lt; ♦ &lt; ♥ &lt; ♠ (&lt; No Trump if it's on). The last bidder is <b>Napoleon</b>. If everyone passes, the cards are redealt.</p>
  <p><b>The adjutant:</b> Napoleon names any card. Whoever holds it is secretly Napoleon's partner, revealed only when the card is played. If it's in the blind or in Napoleon's own hand, Napoleon plays alone.</p>
  <p><b>The blind:</b> Napoleon picks up the blind and discards the same number. Any scoring cards discarded go to the other team.</p>
  <p><b>Play:</b> Napoleon leads first; the winner of each trick leads the next. Follow suit if you can. In the <b>first trick</b> there are no trumps or special cards (unless the game is set otherwise); the highest card of the suit led wins.</p>
  <p><b>From the second trick on</b>, the strongest card wins:</p>
  <ol>
    <li><b>👑 Mighty</b> — the A♠, always the top card.</li>
    <li><b>⚔️ Right jack</b> — the jack of trumps.</li>
    <li><b>🗡 Left jack</b> — the other jack of the same colour (it stays its own suit).</li>
    <li><b>✌️ Same two</b> — if every card in the trick is the same suit, the 2 of that suit wins.</li>
    <li>Otherwise the highest trump, then the highest card of the suit led.</li>
  </ol>
  <p><b>Scoring (chips):</b> if Napoleon's team takes at least the bid, Napoleon gets +2, the adjutant +1 and each opponent −1; if not, the reverse. A bid of 20 doubles everything. Playing alone, Napoleon gets ±4 and each opponent ∓1. (4 players: ±3 / ±1 / ∓2. 6 players: ±3 / ±1 / ∓1.)</p>
  <p><b>Optional rules</b> (set when you make the game):</p>
  <ul>
    <li><b>Siberia</b> (on by default): taking all 20 points on a bid under 20 counts as a loss.</li>
    <li><b>No Trump bids</b>: NT ranks above spades. No jacks are special, but the Mighty and same two still are.</li>
    <li><b>Joker</b>: can be played at any time and can't win unless it's led. When led (not on the first trick), everyone must play a trump if they can, and it beats everything except the Mighty and the jacks.</li>
    <li><b>Yoromeki 💃</b>: the Q♥ beats the Mighty when both are in the same trick.</li>
    <li><b>Special cards in the first trick</b>: the Mighty only, or the Mighty and both jacks.</li>
  </ul>`;

const game = {
  id: 'napoleon',
  name: 'Napoleon',
  subtitle: 'ナポレオン · bid, call a secret partner',
  blurb: '4–6 players. Bid to become Napoleon, secretly call a partner by naming a card, and grab the aces and picture cards.',
  seatOptions: [4, 5, 6],
  defaultSeats: 5,
  cfgFields: [
    { key: 'hands', label: 'Game length', options: [[10, '10 hands'], [5, '5 hands'], [15, '15 hands'], [20, '20 hands']] },
    { key: 'minBid', label: 'Lowest bid', options: [[11, '11'], [12, '12'], [13, '13']] },
    { key: 'siberia', label: 'Siberia (taking all 20 on a smaller bid loses)', options: [[true, 'On'], [false, 'Off']] },
    { key: 'noTrump', label: 'No Trump bids', options: [[false, 'Off'], [true, 'On']] },
    { key: 'joker', label: 'Joker', options: [[false, 'Off'], [true, 'On']] },
    { key: 'yoromeki', label: 'Yoromeki (Q♥ beats the Mighty)', options: [[false, 'Off'], [true, 'On']] },
    { key: 'firstTrick', label: 'Special cards in the first trick', options: [['none', 'None (standard)'], ['mighty', 'Mighty only'], ['all', 'Mighty and jacks']] },
  ],
  defaultCfg: () => ({ hands: 10, minBid: 11, siberia: true, noTrump: false, joker: false, yoromeki: false, firstTrick: 'none' }),
  teamOf: () => null,
  rulesHTML: RULES_HTML,

  init(cfg, n, names) {
    const f = {
      cfg: { ...game.defaultCfg(), ...cfg }, n, names,
      scores: Array(n).fill(0), history: [], handNo: 0, dealer: Math.floor(Math.random() * n), winners: null,
    };
    dealHand(f);
    return f;
  },

  act(f, seat, a) {
    f.justFinishedTrick = false;
    if (a.type === 'bid' || a.type === 'pass') {
      if (f.phase !== 'bid' || f.turn !== seat) throw new Error('Not your turn to bid');
      if (a.type === 'bid') {
        const b = { n: +a.n, s: a.s };
        if (!(b.n >= f.cfg.minBid && b.n <= 20)) throw new Error(`Bid ${f.cfg.minBid} to 20`);
        if (!BID_SUITS.includes(b.s) || (b.s === 'N' && !f.cfg.noTrump)) throw new Error('Pick a suit');
        if (!beats(b, f.high)) throw new Error(`You have to beat ${bidLabel(f.high)}`);
        f.high = { seat, ...b };
        f.bids[seat] = b;
      } else {
        f.passed[seat] = true;
        f.bids[seat] = 'pass';
      }
      const left = f.passed.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
      if (!left.length) { // everyone passed: same dealer deals again
        f.redeals = (f.redeals || 0) + 1;
        f.handNo -= 1;
        dealHand(f);
        f.lastRedeal = Date.now();
        return;
      }
      if (left.length === 1 && f.high && f.high.seat === left[0]) { endBidding(f); return; }
      let t = (seat + 1) % f.n;
      while (f.passed[t]) t = (t + 1) % f.n;
      f.turn = t;
      return;
    }
    if (a.type === 'call') {
      if (f.phase !== 'call' || seat !== f.napoleon) throw new Error('Not now');
      const c = a.card;
      const valid = c === JOKER ? f.cfg.joker : /^[2-9TJQKA][CDHS]$/.test(c);
      if (!valid) throw new Error('Pick a card');
      f.called = c;
      const holder = f.hands.findIndex((h) => h.includes(c));
      f.adjutant = holder >= 0 && holder !== f.napoleon ? holder : null;
      f.alone = f.adjutant == null;
      // Napoleon picks up the blind
      f.hands[seat] = sortCards([...f.hands[seat], ...f.blind], f.trump);
      f.blindTaken = true;
      f.phase = 'discard';
      return;
    }
    if (a.type === 'discard') {
      if (f.phase !== 'discard' || seat !== f.napoleon) throw new Error('Not now');
      const k = f.blind.length;
      const ids = [...new Set(a.cards || [])];
      if (ids.length !== k || !ids.every((c) => f.hands[seat].includes(c))) throw new Error(`Choose ${k} cards to put down`);
      f.hands[seat] = f.hands[seat].filter((c) => !ids.includes(c));
      f.discarded = ids;
      f.oppDiscard = ids.filter(isScoring); // scoring cards put down go to the other team
      f.phase = 'play';
      f.turn = f.napoleon;
      f.leader = f.napoleon;
      return;
    }
    if (a.type === 'play') {
      if (f.phase !== 'play' || f.turn !== seat) throw new Error('Not your turn');
      if (!legalCards(f, seat).includes(a.card)) throw new Error('You can’t play that card');
      f.hands[seat] = f.hands[seat].filter((c) => c !== a.card);
      f.trick.push({ seat, card: a.card });
      if (a.card === f.called && !f.revealed) f.revealed = true;
      if (f.trick.length < f.n) { f.turn = (seat + 1) % f.n; return; }
      const w = trickWinner(f, f.trick);
      f.captured[w].push(...f.trick.map((t) => t.card).filter(isScoring));
      f.lastTrick = { cards: f.trick, winner: w, trickNo: f.trickNo, why: whyWon(f, f.trick, w) };
      f.trick = [];
      f.trickNo += 1;
      f.turn = f.leader = w;
      f.justFinishedTrick = true;
      if (f.hands.every((h) => h.length === 0)) finishHand(f);
      return;
    }
    if (a.type === 'next') {
      if (f.phase !== 'handEnd') throw new Error('Hand not finished');
      dealHand(f);
      return;
    }
    throw new Error('Unknown action');
  },

  pending(f) {
    if (['bid', 'call', 'discard', 'play'].includes(f.phase)) return [f.turn];
    return [];
  },

  botDelay(f) {
    if (f.justFinishedTrick) return 1400;
    if (f.phase === 'bid') return 700;
    if (f.phase === 'call' || f.phase === 'discard') return 1000;
    return 650;
  },

  bot(f, seat) { return botMove(f, seat); },

  publicView(f) {
    return {
      phase: f.phase, n: f.n, names: f.names, scores: f.scores, history: f.history, handNo: f.handNo, cfg: f.cfg,
      dealer: f.dealer, turn: f.turn, counts: f.hands.map((h) => h.length),
      bids: f.bids, passed: f.passed, high: f.high, redeals: f.redeals || 0, lastRedeal: f.lastRedeal || 0,
      napoleon: f.napoleon, bid: f.bid, trump: f.trump, called: f.called,
      adjutant: f.revealed ? f.adjutant : null, revealed: f.revealed, alone: f.revealed ? f.alone : null,
      blindSize: f.blind.length,
      trick: f.trick, lastTrick: f.lastTrick, trickNo: f.trickNo,
      captured: f.captured, oppDiscard: f.phase === 'play' || f.handResult ? f.oppDiscard : [],
      handResult: f.handResult, winners: f.winners,
    };
  },

  privateView(f, seat) {
    return {
      hand: f.hands[seat],
      legal: legalCards(f, seat),
      blind: seat === f.napoleon && f.blindTaken ? f.blind : null,
      amAdjutant: f.adjutant === seat,
    };
  },

  // final placing of each seat (1 = best) once the game is over, used for coins
  standings: (f) => (f.phase === 'gameOver' ? f.scores.map((v) => 1 + f.scores.filter((o) => o > v).length) : null),
  render,
};
export default game;

// A short reason shown when a trick is won by something special.
function whyWon(f, trick, w) {
  const card = trick.find((t) => t.seat === w).card;
  const p = powers(f, f.trickNo);
  if (card === 'QH' && f.cfg.yoromeki && p.mighty && trick.some((t) => t.card === 'AS')) return 'yoromeki';
  if (card === 'AS' && p.mighty) return 'mighty';
  if (p.jacks && card === rightJack(f.trump)) return 'right';
  if (p.jacks && card === leftJack(f.trump)) return 'left';
  if (card === JOKER) return 'joker';
  if (rankOf(card) === '2' && p.sameTwo) return 'two';
  return null;
}

// ---------------- bots ----------------
// How strong a card is in the trick-taking sense (for picking the cheapest winner).
function power(f, c) {
  if (c === 'AS') return 100;
  if (c === rightJack(f.trump)) return 90;
  if (c === leftJack(f.trump)) return 80;
  if (c === JOKER) return 1;
  const t = f.trump !== 'N' && suitOf(c) === f.trump;
  return (t ? 40 : 0) + rv(c);
}

// Rough number of scoring cards a hand could bring in with suit s as trumps.
function handValue(hand, s) {
  let v = 0;
  const trumps = hand.filter((c) => c !== JOKER && suitOf(c) === s);
  if (hand.includes('AS')) v += 2.4;
  if (s !== 'N' && hand.includes('J' + s)) v += 2;
  if (s !== 'N' && hand.includes('J' + SAME_COLOR[s])) v += 1.6;
  if (s !== 'N') {
    v += trumps.length * 0.85;
    v += trumps.filter((c) => ['A', 'K', 'Q'].includes(rankOf(c))).length * 0.6;
  }
  for (const c of hand) if (c !== 'AS' && rankOf(c) === 'A' && suitOf(c) !== s) v += 0.9;
  for (const c of hand) if (rankOf(c) === 'K' && suitOf(c) !== s) v += 0.3;
  return v;
}

function botBid(f, seat) {
  const hand = f.hands[seat];
  let best = null;
  for (const s of ['C', 'D', 'H', 'S']) {
    const v = handValue(hand, s);
    if (!best || v > best.v) best = { s, v };
  }
  // what we think the team can take: our cards plus about a fair share from the partner + blind
  const scale = 10 / DEAL[f.n][0];
  const est = Math.floor(6.5 + best.v * scale);
  const want = Math.min(est, 20);
  for (let n = f.cfg.minBid; n <= want; n++) {
    const b = { n, s: best.s };
    if (beats(b, f.high)) return { type: 'bid', ...b };
  }
  return { type: 'pass' };
}

function botCall(f, seat) {
  const hand = f.hands[seat];
  const t = f.trump;
  const wish = ['AS', rightJack(t), leftJack(t), t !== 'N' ? 'A' + t : null, 'AH', 'AC', 'AD', t !== 'N' ? 'K' + t : null, 'KS', 'KH', 'KC', 'KD']
    .filter(Boolean);
  for (const c of wish) if (!hand.includes(c)) return { type: 'call', card: c };
  return { type: 'call', card: hand.includes('2C') ? '3C' : '2C' };
}

function botDiscard(f, seat) {
  const hand = f.hands[seat];
  const k = f.blind.length;
  const keep = (c) => c === 'AS' || c === rightJack(f.trump) || c === leftJack(f.trump) || c === JOKER || (f.trump !== 'N' && suitOf(c) === f.trump);
  // throw away low side cards, shortest suits first (to make voids), never scoring cards if avoidable
  const counts = {};
  hand.forEach((c) => { if (c !== JOKER) counts[suitOf(c)] = (counts[suitOf(c)] || 0) + 1; });
  const cand = hand.filter((c) => !keep(c)).sort((a, b) =>
    (isScoring(a) - isScoring(b)) || (counts[suitOf(a)] - counts[suitOf(b)]) || (rv(a) - rv(b)));
  const out = cand.slice(0, k);
  if (out.length < k) out.push(...hand.filter((c) => !out.includes(c)).sort((a, b) => power(f, a) - power(f, b)).slice(0, k - out.length));
  return { type: 'discard', cards: out };
}

function botPlay(f, seat) {
  const legal = legalCards(f, seat);
  const onNapTeam = seat === f.napoleon || f.hands[seat].includes(f.called) || seat === f.adjutant;
  const knownTeam = (s) => {
    if (s === seat) return true;
    if (onNapTeam) return s === f.napoleon || (f.revealed && s === f.adjutant);
    // opponents: anyone who isn't Napoleon (or the revealed adjutant)
    return s !== f.napoleon && !(f.revealed && s === f.adjutant);
  };
  const trickPts = pts(f.trick.map((t) => t.card));
  const last = f.trick.length === f.n - 1;

  if (!f.trick.length) {
    // lead: Napoleon pulls trumps with strong cards; everyone cashes side-suit aces
    const strong = legal.filter((c) => c === 'AS' || c === rightJack(f.trump) || c === leftJack(f.trump));
    if (seat === f.napoleon && f.trickNo > 1 && strong.length) return { type: 'play', card: strong[0] };
    if (seat === f.napoleon && f.cfg.joker && legal.includes(JOKER) && f.trickNo > 1) return { type: 'play', card: JOKER };
    const aces = legal.filter((c) => rankOf(c) === 'A' && c !== 'AS' && suitOf(c) !== f.trump);
    if (aces.length) return { type: 'play', card: aces[0] };
    const low = legal.filter((c) => !isScoring(c) && c !== JOKER && power(f, c) < 40).sort((a, b) => rv(a) - rv(b));
    if (low.length) return { type: 'play', card: low[0] };
    return { type: 'play', card: legal.slice().sort((a, b) => power(f, a) - power(f, b))[0] };
  }

  const curW = trickWinner(f, f.trick);
  const mateWinning = knownTeam(curW);
  const winners = legal.filter((c) => trickWinner(f, [...f.trick, { seat, card: c }]) === seat);
  // cheapest card that still wins
  const cheapestWin = winners.slice().sort((a, b) => power(f, a) - power(f, b))[0];
  const dumpPoints = () => legal.filter((c) => isScoring(c) && c !== 'AS' && power(f, c) < 80).sort((a, b) => power(f, a) - power(f, b));
  const dumpLow = () => legal.slice().sort((a, b) => (isScoring(a) - isScoring(b)) || (power(f, a) - power(f, b)))[0];

  if (mateWinning && (last || power(f, f.trick.find((t) => t.seat === curW).card) >= 50)) {
    const p = dumpPoints();
    return { type: 'play', card: p.length ? p[p.length - 1] : dumpLow() };
  }
  if (cheapestWin) {
    const big = power(f, cheapestWin) >= 80;
    if (trickPts + (isScoring(cheapestWin) ? 1 : 0) >= (big ? 2 : 1) || last && trickPts) return { type: 'play', card: cheapestWin };
  }
  return { type: 'play', card: dumpLow() };
}

function botMove(f, seat) {
  if (f.phase === 'bid') return botBid(f, seat);
  if (f.phase === 'call') return botCall(f, seat);
  if (f.phase === 'discard') return botDiscard(f, seat);
  return { type: 'play', card: botPlay(f, seat).card };
}

export { JOKER, cardLabel };
