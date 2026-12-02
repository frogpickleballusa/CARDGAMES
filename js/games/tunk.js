// TUNK — engine and bots (house rules: discard first, then draw; call "Tunk!" when you think you're lowest).
import { deck52, shuffle } from '../cards.js';
import { val, total, discardKind, pickable, sortHand, allDiscards, ord } from './tunk-rules.js';
import { render } from './tunk-ui.js';

const HAND_SIZE = 5;
const RANKS_ORDER = 'A23456789TJQK';

function dealHand(f) {
  // more than 6 players: add a second deck (its cards get a 'b' suffix so every card is unique)
  const d = shuffle(f.cfg.decks > 1 ? [...deck52(), ...deck52().map((c) => c + 'b')] : deck52());
  f.hands = Array.from({ length: f.n }, () => sortHand(d.splice(0, HAND_SIZE)));
  const up = d.pop();
  f.deck = d;
  f.prevGroup = { seat: null, cards: [up], kind: 'single' }; // what the next player may pick up from
  f.curGroup = null; // what the current player just discarded
  f.pile = 1;
  f.handNo += 1;
  f.turn = (f.starter + f.handNo - 1) % f.n;
  f.phase = 'turn';
  f.startedBy = f.turn;
  if (f.cfg.guessFirst) {
    // Guess the face-down top card: starting with last hand's loser, closest guess goes first.
    const first = f.lastLoser ?? f.starter;
    f.guessOrder = Array.from({ length: f.n }, (_, k) => (first + k) % f.n);
    f.guesses = {};
    f.phase = 'guess';
    f.turn = f.guessOrder[0];
  }
  f.log = [];
  f.handResult = null;
}

function endHand(f, reason, caller = null) {
  const totals = f.hands.map(total);
  const points = Array(f.n).fill(0);
  let outcome = null;
  if (reason === 'tunk') {
    const mine = totals[caller];
    const beaten = totals.some((t, s) => s !== caller && t <= mine);
    if (!beaten) {
      outcome = 'won';
      for (let s = 0; s < f.n; s++) if (s !== caller) points[s] = totals[s];
      if (f.cfg.winnerMinus) points[caller] = -mine;
    } else {
      outcome = 'caught';
      points[caller] = 50;
      if (f.cfg.othersScoreOnCatch) for (let s = 0; s < f.n; s++) if (s !== caller) points[s] = totals[s];
    }
  } else {
    const low = Math.min(...totals);
    for (let s = 0; s < f.n; s++) if (totals[s] === low) points[s] = 50;
    outcome = 'deck';
  }
  f.scores = f.scores.map((x, i) => x + points[i]);
  f.history.push(points);
  f.handResult = { reason, caller, outcome, totals, points, hands: f.hands.map((h) => h.slice()) };
  // "Lost last" = whoever had the most points added this hand (a caught Tunk caller, the deck-out loser, ...).
  // Ties go to the first such player clockwise from who started the hand.
  const worst = Math.max(...points);
  const startedBy = f.startedBy ?? 0;
  f.lastLoser = Array.from({ length: f.n }, (_, k) => (startedBy + k) % f.n).find((s) => points[s] === worst);
  f.log.push({ t: 'end', reason, caller, outcome });
  const busted = f.scores.map((s, i) => (s >= f.cfg.target ? i : -1)).filter((i) => i >= 0);
  if (busted.length) {
    f.phase = 'gameOver';
    f.losers = busted;
    const best = Math.min(...f.scores);
    f.winners = f.scores.map((s, i) => (s === best ? i : -1)).filter((i) => i >= 0);
  } else f.phase = 'handEnd';
}

const game = {
  id: 'tunk',
  name: 'Tunk',
  subtitle: 'a.k.a. Tonk · low hand wins',
  blurb: '2–10 players. Discard sets and runs, keep your hand low, and call “Tunk!” when you think you’re the lowest.',
  seatOptions: [2, 3, 4, 5, 6, 7, 8, 9, 10],
  defaultSeats: 4,
  cfgFields: [
    { key: 'target', label: 'Play to (first to reach it loses)', options: [[300, '300 points'], [200, '200 points'], [100, '100 points'], [500, '500 points']] },
    { key: 'winnerMinus', label: 'Tunk winner', options: [[false, 'Scores 0'], [true, 'Subtracts their own hand total']] },
    { key: 'othersScoreOnCatch', label: 'When a Tunk call is caught', options: [[false, 'Only the caller scores (+50)'], [true, 'Caller +50, others add their hand totals']] },
    { key: 'guessFirst', label: 'Who goes first?', options: [[true, 'Guess the top card (closest goes first)'], [false, 'Take turns going first']] },
    { key: 'runs', label: 'Runs (straights)', options: [[true, 'On: 3+ in a row, same suit'], [false, 'Off: sets only']] },
  ],
  defaultCfg: () => ({ target: 300, winnerMinus: false, othersScoreOnCatch: false, runs: true, guessFirst: true }),
  teamOf: () => null,
  rulesHTML: `
    <p><b>2–10 players</b>, 5 cards each. One deck for up to 6 players; a second deck is added for 7 or more. <b>Ace = 1</b>, 2–10 are face value, <b>J/Q/K = 10</b>. You want your hand total as <b>low</b> as possible.</p>
    <p><b>Who goes first</b> (if “Guess the top card” is on): the first card of the discard pile starts face down. Starting with whoever lost the last hand (the player who got the most points added) and going around the table, everyone guesses its rank (A, 2–10, J, Q, K; no repeats). The closest guess goes first, and on a tie the earlier guess wins. On the first hand of the game, a random player guesses first.</p>
    <p><b>On your turn</b>, do one of these:</p>
    <ul>
      <li><b>Call “Tunk!”</b> at the very start of your turn, before discarding or drawing. Everyone reveals their hand.</li>
      <li><b>Or discard, then draw.</b> Discard one card, a set (2–4 of a kind) or, if runs are on, a run (3+ in a row of the same suit, ace low). When you discard more than one card, <b>you choose which card goes on top</b>. Then draw the top card of the deck <i>or</i> take the <b>top card</b> of the previous player’s discard.</li>
    </ul>
    <p>Because you always discard before you draw, your hand can never be empty. The smallest it can get is 1 card.</p>
    <p><b>Scoring</b></p>
    <ul>
      <li><b>Tunk, and you’re strictly the lowest:</b> you win the hand, and every other player adds their hand total to their score.</li>
      <li><b>Tunk, but someone ties or beats you:</b> you’re caught and take a <b>50-point</b> penalty.</li>
      <li><b>The deck runs out</b> (no reshuffling): whoever has the lowest total <b>loses</b> and takes a 50-point penalty.</li>
    </ul>
    <p>The first player to reach the target score (e.g. 300) <b>loses</b>, and the lowest score wins.</p>`,


  init(cfg, n, names) {
    const f = { cfg: { ...game.defaultCfg(), ...cfg, decks: n > 6 ? 2 : 1 }, n, names, scores: Array(n).fill(0), history: [], handNo: 0, starter: Math.floor(Math.random() * n), winners: null, losers: null };
    dealHand(f);
    return f;
  },

  act(f, seat, a) {
    if (a.type === 'next') {
      if (f.phase !== 'handEnd') throw new Error('Hand not finished');
      dealHand(f);
      return;
    }
    if (f.turn !== seat) throw new Error('Not your turn');
    if (a.type === 'guess') {
      if (f.phase !== 'guess') throw new Error('Not guessing now');
      const r = String(a.rank || '');
      if (!RANKS_ORDER.includes(r) || r.length !== 1) throw new Error('Pick a card from A to K');
      if (Object.values(f.guesses).includes(r)) throw new Error('Someone already guessed that');
      f.guesses[seat] = r;
      f.log.push({ t: 'guess', seat, rank: r });
      const i = f.guessOrder.indexOf(seat);
      if (i < f.guessOrder.length - 1) { f.turn = f.guessOrder[i + 1]; return; }
      const up = f.prevGroup.cards[0];
      const target = ord(up);
      let best = null, bestD = Infinity;
      for (const s2 of f.guessOrder) { // earlier guessers win ties
        const d = Math.abs(ord(f.guesses[s2] + 'S') - target);
        if (d < bestD) { bestD = d; best = s2; }
      }
      f.log.push({ t: 'guessWin', seat: best, card: up, guess: f.guesses[best] });
      f.turn = best;
      f.startedBy = best;
      f.phase = 'turn';
      return;
    }
    if (a.type === 'tunk') {
      if (f.phase !== 'turn') throw new Error('You can only call Tunk at the start of your turn');
      f.log.push({ t: 'tunk', seat });
      endHand(f, 'tunk', seat);
      return;
    }
    if (a.type === 'discard') {
      if (f.phase !== 'turn') throw new Error('You already discarded');
      const cards = [...new Set(a.cards || [])];
      if (!cards.every((c) => f.hands[seat].includes(c))) throw new Error('You don’t have those cards');
      const kind = discardKind(cards, f.cfg);
      if (!kind) throw new Error('Discard one card, a set, or a run');
      f.hands[seat] = f.hands[seat].filter((c) => !cards.includes(c));
      // the chosen top card goes last; it's the only one the next player can pick up
      const top = cards.includes(a.top) ? a.top : cards[cards.length - 1];
      const ordered = [...cards.filter((c) => c !== top), top];
      f.curGroup = { seat, cards: ordered, kind };
      f.pile += cards.length;
      f.phase = 'draw';
      f.log.push({ t: 'discard', seat, cards: ordered, kind });
      return;
    }
    if (a.type === 'draw') {
      if (f.phase !== 'draw') throw new Error('Discard first');
      let card;
      if (a.from === 'pile') {
        if (!pickable(f.prevGroup).includes(a.card)) throw new Error('You can’t take that card');
        card = a.card;
        f.prevGroup.cards = f.prevGroup.cards.filter((c) => c !== card);
        f.pile -= 1;
      } else {
        if (!f.deck.length) throw new Error('The deck is empty');
        card = f.deck.pop();
      }
      f.hands[seat] = sortHand([...f.hands[seat], card]);
      f.log.push({ t: 'draw', seat, from: a.from === 'pile' ? 'pile' : 'deck', card: a.from === 'pile' ? card : null });
      f.prevGroup = f.curGroup;
      f.curGroup = null;
      f.turn = (seat + 1) % f.n;
      f.phase = 'turn';
      f.lastDrawn = { seat, card };
      if (!f.deck.length) endHand(f, 'deck');
      return;
    }
    throw new Error('Unknown action');
  },

  pending(f) {
    return f.phase === 'turn' || f.phase === 'draw' || f.phase === 'guess' ? [f.turn] : [];
  },
  botDelay: (f) => (f.phase === 'draw' ? 450 : f.phase === 'guess' ? 650 : (f.log.length && f.log[f.log.length - 1].t === 'guessWin' ? 1700 : 750)),
  bot: botMove,

  publicView(f) {
    return {
      phase: f.phase, names: f.names, n: f.n, scores: f.scores, history: f.history, handNo: f.handNo,
      counts: f.hands.map((h) => h.length), turn: f.turn, deckCount: f.deck.length, pileCount: f.pile,
      prevGroup: f.phase === 'guess' ? null : f.prevGroup, curGroup: f.curGroup,
      guessOrder: f.phase === 'guess' ? f.guessOrder : null, guesses: f.guesses || null, log: f.log, handResult: f.handResult,
      winners: f.winners, losers: f.losers, cfg: f.cfg,
    };
  },
  privateView(f, seat) {
    const v = { hand: f.hands[seat], total: total(f.hands[seat]) };
    if (f.lastDrawn && f.lastDrawn.seat === seat) v.lastDrawn = f.lastDrawn.card;
    return v;
  },
  // final placing of each seat (1 = best) once the game is over, used for coins
  standings: (f) => (f.phase === 'gameOver' ? f.scores.map((v) => 1 + f.scores.filter((o) => o < v).length) : null), // low score wins
  render,
};
export default game;

// ---------- bots ----------
function botMove(f, seat) {
  if (f.phase === 'guess') {
    // pick the rank that would be closest for the most possible top cards, given the guesses so far
    const taken = Object.values(f.guesses).map((r) => ord(r + 'S'));
    let best = null, bestWins = -1;
    for (const r of RANKS_ORDER) {
      const g = ord(r + 'S');
      if (taken.includes(g)) continue;
      let wins = 0;
      for (let t = 1; t <= 13; t++) if (taken.every((x) => Math.abs(g - t) < Math.abs(x - t))) wins++;
      wins += Math.random() * 0.5;
      if (wins > bestWins) { bestWins = wins; best = r; }
    }
    return { type: 'guess', rank: best };
  }
  const hand = f.hands[seat];
  const mine = total(hand);
  if (f.phase === 'turn') {
    // Opponents' totals are hidden; guess from how many cards they hold and what they picked up.
    const est = [];
    for (let s = 0; s < f.n; s++) if (s !== seat) est.push(f.hands[s].length * 5.2);
    const minEst = Math.min(...est);
    const minCards = Math.min(...f.hands.filter((_, s) => s !== seat).map((h) => h.length));
    const deckLow = f.deck.length <= f.n * 2; // deck about to run out: the lowest hand gets +50, so call it
    if (mine <= 2 || (mine <= 5 && minCards >= 2) || (mine <= 9 && mine < minEst * 0.45 && minCards >= 3)
      || (deckLow && mine <= 14 && mine < minEst * 0.8)) return { type: 'tunk' };
    // pick the discard that leaves the lowest hand, considering what we could pick up
    const picks = pickable(f.prevGroup);
    let best = null, bestScore = Infinity;
    for (const d of allDiscards(hand, f.cfg)) {
      const rest = hand.filter((c) => !d.includes(c));
      let draw = 6.5;
      for (const p of picks) {
        let v = val(p);
        if (rest.some((c) => c[0] === p[0])) v -= 3; // builds toward a set
        if (rest.some((c) => c[1] === p[1] && Math.abs(ord(c) - ord(p)) === 1)) v -= 1.5;
        draw = Math.min(draw, v);
      }
      // keep pairs/near-runs in hand: small bonus for leftover structure
      let structure = 0;
      const ranks = {};
      for (const c of rest) ranks[c[0]] = (ranks[c[0]] || 0) + 1;
      for (const r in ranks) if (ranks[r] >= 2) structure += 2;
      const score = total(rest) + draw - structure - d.length * 0.5;
      if (score < bestScore) { bestScore = score; best = d; }
    }
    const top = best.slice().sort((a, b) => val(b) - val(a) || ord(b) - ord(a))[0];
    return { type: 'discard', cards: best, top };
  }
  if (f.phase === 'draw') {
    const picks = pickable(f.prevGroup);
    let best = null, bestV = Infinity;
    for (const p of picks) {
      let v = val(p);
      if (hand.some((c) => c[0] === p[0])) v -= 3;
      if (hand.some((c) => c[1] === p[1] && Math.abs(ord(c) - ord(p)) === 1)) v -= 1.5;
      if (v < bestV) { bestV = v; best = p; }
    }
    if (best && (bestV <= 3.5 || !f.deck.length)) return { type: 'draw', from: 'pile', card: best };
    return { type: 'draw', from: 'deck' };
  }
  return null;
}
