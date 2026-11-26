// GONGZHU (拱猪, Chase the Pig) — engine, bot and UI.
import { deck52, shuffle, suitOf, rankOf, rankVal, cardHTML, backHTML, cardLabel, esc, SUIT_SYM } from '../cards.js';

const N = 4;
const HEART_VAL = { A: -50, K: -40, Q: -30, J: -20, T: -10, 9: -10, 8: -10, 7: -10, 6: -10, 5: -10, 4: 0, 3: 0, 2: 0 };
const SPECIAL = ['AH', 'QS', 'JD', 'TC'];
const isScoring = (c) => suitOf(c) === 'H' || c === 'QS' || c === 'JD' || c === 'TC';
const SUIT_ORDER = { S: 0, H: 1, C: 2, D: 3 };
const sortHand = (h) => h.slice().sort((a, b) => SUIT_ORDER[suitOf(a)] - SUIT_ORDER[suitOf(b)] || rankVal(b) - rankVal(a));

// ---------- scoring ----------
export function scoreCaptured(cards, exposedList, cfg) {
  const exp = new Set(exposedList);
  const has = (c) => cards.includes(c);
  const hearts = cards.filter((c) => suitOf(c) === 'H');
  const allHearts = hearts.length === 13;
  if (allHearts && has('QS') && has('JD') && has('TC') && cfg.grandSlam) return cfg.grandSlam;
  let s = 0;
  if (allHearts) s = 200;
  else for (const c of hearts) s += HEART_VAL[rankOf(c)] * (c === 'AH' && exp.has('AH') ? 2 : 1);
  if (has('QS')) s += exp.has('QS') ? -200 : -100;
  if (has('JD')) s += exp.has('JD') ? 200 : 100;
  if (has('TC')) {
    const others = cards.filter((c) => c !== 'TC' && !(suitOf(c) === 'H' && HEART_VAL[rankOf(c)] === 0));
    if (others.length === 0 && !allHearts) s = exp.has('TC') ? 100 : 50;
    else s *= exp.has('TC') ? 4 : 2;
  }
  return s;
}

const allExposed = (f) => f.exposed.flat();

// ---------- engine ----------
function dealHand(f) {
  const d = shuffle(deck52());
  f.hands = [0, 1, 2, 3].map((i) => sortHand(d.slice(i * 13, i * 13 + 13)));
  f.exposed = [[], [], [], []];
  f.exposeDone = [false, false, false, false];
  f.captured = [[], [], [], []];
  f.tricksWon = [0, 0, 0, 0];
  f.trick = [];
  f.ledCount = { C: 0, D: 0, H: 0, S: 0 };
  f.played = [];
  f.lastTrick = null;
  f.handResult = null;
  f.handNo += 1;
  let lead = 0;
  if (f.cfg.firstLead === '2H') lead = f.hands.findIndex((h) => h.includes('2H'));
  else if (f.cfg.firstLead === 'rotate') lead = (f.handNo - 1) % N;
  else lead = f.hands.findIndex((h) => h.includes('2C'));
  f.leader = f.turn = lead;
  f.phase = f.cfg.expose ? 'expose' : 'play';
}

function legalCards(f, seat) {
  const hand = f.hands[seat];
  if (f.phase !== 'play' || f.turn !== seat) return [];
  let cand = hand;
  const led = f.trick.length ? suitOf(f.trick[0].card) : null;
  if (led) {
    const follow = hand.filter((c) => suitOf(c) === led);
    if (follow.length) cand = follow;
  }
  const exp = f.exposed[seat];
  if (exp.length) {
    const filtered = cand.filter((c) => {
      if (!exp.includes(c)) return true;
      const s = suitOf(c);
      const firstRound = led ? led === s && f.ledCount[s] === 1 : f.ledCount[s] === 0;
      if (!firstRound) return true;
      return hand.filter((x) => suitOf(x) === s).length === 1;
    });
    if (filtered.length) cand = filtered;
  }
  return cand;
}

function trickWinner(trick) {
  const led = suitOf(trick[0].card);
  let best = trick[0];
  for (const p of trick) if (suitOf(p.card) === led && rankVal(p.card) > rankVal(best.card)) best = p;
  return best.seat;
}

function finishHand(f) {
  const exp = allExposed(f);
  const pts = f.captured.map((c) => scoreCaptured(c, exp, f.cfg));
  f.scores = f.scores.map((s, i) => s + pts[i]);
  f.history.push(pts);
  f.handResult = { points: pts, captured: f.captured.map((c) => c.slice()) };
  const lost = f.scores.some((s) => s <= f.cfg.target);
  const handsDone = f.cfg.maxHands && f.handNo >= f.cfg.maxHands;
  if (lost || handsDone) {
    f.phase = 'gameOver';
    const best = Math.max(...f.scores);
    f.winners = f.scores.map((s, i) => (s === best ? i : -1)).filter((i) => i >= 0);
  } else f.phase = 'handEnd';
}

const game = {
  id: 'gongzhu',
  name: 'Gongzhu',
  subtitle: '拱猪 · Chase the Pig',
  blurb: '4 players, every player for themselves. Dodge the Pig (Q♠) and the hearts, and grab the Sheep (J♦).',
  seatOptions: [4],
  defaultSeats: 4,
  cfgFields: [
    { key: 'expose', label: 'Exposing (亮牌)', options: [[true, 'On'], [false, 'Off']] },
    { key: 'firstLead', label: 'First lead', options: [['2C', 'Holder of 2♣'], ['2H', 'Holder of 2♥'], ['rotate', 'Rotate each hand']] },
    { key: 'grandSlam', label: 'Take all 16 scoring cards', options: [[800, '+800'], [1000, '+1000'], [0, 'No bonus (score normally)']] },
    { key: 'target', label: 'Game ends at', options: [[-1000, '−1000'], [-500, '−500'], [-2000, '−2000']] },
  ],
  defaultCfg: () => ({ expose: true, firstLead: '2C', grandSlam: 800, target: -1000, maxHands: 0 }),
  teamOf: () => null,
  rulesHTML: `
    <p><b>4 players, every player for themselves.</b> 52 cards, 13 each. No trumps. You must follow the suit that was led if you can. The highest card of the led suit wins the trick, and the winner leads next.</p>
    <p>Only these cards score:</p>
    <ul>
      <li><b>Q♠ the Pig</b>: −100</li>
      <li><b>J♦ the Sheep</b>: +100</li>
      <li><b>10♣ the Transformer</b>: doubles your other points. If it's your only scoring card, it's +50.</li>
      <li><b>Hearts</b>: A −50, K −40, Q −30, J −20, 10 through 5 −10 each, 4/3/2 are 0. All the hearts together are −200.</li>
    </ul>
    <p><b>Collect all 13 hearts</b> and they're worth +200 instead. Take <b>all 16 scoring cards</b> for the grand-slam bonus.</p>
    <p><b>Exposing (亮牌):</b> before play you can show A♥, Q♠, J♦ or 10♣ to double that card's value. You can't play an exposed card the first time its suit is led unless it's your only card in that suit.</p>
    <p>Scores carry over. The game ends when someone reaches the target score, and the highest total wins.</p>`,

  init(cfg, n, names) {
    const f = { cfg: { ...game.defaultCfg(), ...cfg }, names, scores: [0, 0, 0, 0], history: [], handNo: 0, winners: null };
    dealHand(f);
    return f;
  },

  act(f, seat, a) {
    if (a.type === 'expose') {
      if (f.phase !== 'expose' || f.exposeDone[seat]) throw new Error('Not exposing now');
      const cards = (a.cards || []).filter((c) => SPECIAL.includes(c) && f.hands[seat].includes(c));
      f.exposed[seat] = [...new Set(cards)];
      f.exposeDone[seat] = true;
      if (f.exposeDone.every(Boolean)) f.phase = 'play';
      return;
    }
    if (a.type === 'play') {
      if (f.phase !== 'play' || f.turn !== seat) throw new Error('Not your turn');
      f.justFinishedTrick = false;
      if (!legalCards(f, seat).includes(a.card)) throw new Error('You can’t play that card');
      f.hands[seat] = f.hands[seat].filter((c) => c !== a.card);
      if (!f.trick.length) f.ledCount[suitOf(a.card)] += 1;
      f.trick.push({ seat, card: a.card });
      f.played.push(a.card);
      if (f.trick.length < N) {
        f.turn = (seat + 1) % N;
        return;
      }
      const w = trickWinner(f.trick);
      f.captured[w].push(...f.trick.map((p) => p.card).filter(isScoring));
      f.tricksWon[w] += 1;
      f.lastTrick = { cards: f.trick, winner: w };
      f.trick = [];
      f.leader = f.turn = w;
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
    if (f.phase === 'expose') return [0, 1, 2, 3].filter((i) => !f.exposeDone[i]);
    if (f.phase === 'play') return [f.turn];
    return [];
  },

  botDelay(f) {
    if (f.justFinishedTrick) return 1600;
    return f.phase === 'expose' ? 400 : 750;
  },

  bot(f, seat) {
    if (f.phase === 'expose') return { type: 'expose', cards: botExpose(f.hands[seat]) };
    return { type: 'play', card: botPlay(f, seat) };
  },

  publicView(f) {
    const exp = allExposed(f);
    return {
      phase: f.phase,
      names: f.names,
      scores: f.scores,
      history: f.history,
      handNo: f.handNo,
      counts: f.hands.map((h) => h.length),
      exposed: f.exposed,
      exposeDone: f.exposeDone,
      trick: f.trick,
      turn: f.turn,
      lastTrick: f.lastTrick,
      captured: f.captured,
      tricksWon: f.tricksWon,
      running: f.captured.map((c) => scoreCaptured(c, exp, f.cfg)),
      handResult: f.handResult,
      winners: f.winners,
      cfg: f.cfg,
    };
  },

  privateView(f, seat) {
    return { hand: f.hands[seat], legal: legalCards(f, seat) };
  },

  render,
};
export default game;

// ---------- bot ----------
function botExpose(hand) {
  const out = [];
  const highD = ['AD', 'KD', 'QD'].filter((c) => hand.includes(c)).length;
  if (hand.includes('JD') && highD >= 2) out.push('JD');
  const spades = hand.filter((c) => suitOf(c) === 'S');
  if (hand.includes('QS') && spades.length >= 6 && !hand.includes('AS') && !hand.includes('KS')) out.push('QS');
  return out;
}

function cardValue(c) {
  if (c === 'QS') return -100;
  if (c === 'JD') return 100;
  if (c === 'TC') return -25;
  if (suitOf(c) === 'H') return HEART_VAL[rankOf(c)];
  return 0;
}

function botPlay(f, seat) {
  const legal = legalCards(f, seat);
  if (legal.length === 1) return legal[0];
  const hand = f.hands[seat];
  const seen = new Set([...f.played, ...hand]);
  const trick = f.trick;

  // Leading
  if (!trick.length) {
    let best = null, bestScore = -Infinity;
    for (const c of legal) {
      const s = suitOf(c);
      const higherOut = deck52().filter((x) => suitOf(x) === s && rankVal(x) > rankVal(c) && !seen.has(x)).length;
      const lowerOut = deck52().filter((x) => suitOf(x) === s && rankVal(x) < rankVal(c) && !seen.has(x)).length;
      let score = -rankVal(c) * 2 + higherOut * 3 - lowerOut * 2;
      if (c === 'QS' || c === 'JD' || c === 'TC' || c === 'AH' || c === 'KH') score -= 60;
      if (s === 'S' && hand.includes('QS') && c !== 'QS') score -= 25; // protect the pig
      if (s === 'S' && !hand.includes('QS') && rankVal(c) < rankVal('QS') && !seen.has('QS')) score += 8; // smoke out the pig
      if (s === 'H') score -= 6 - (higherOut > 0 ? 6 : 0);
      if (s === 'D' && hand.includes('JD') && c !== 'JD' && rankVal(c) > rankVal('JD')) score += 10; // clear the way for the sheep
      if (score > bestScore) { bestScore = score; best = c; }
    }
    return best;
  }

  const led = suitOf(trick[0].card);
  const last = trick.length === N - 1;
  const trickPts = trick.reduce((s, p) => s + cardValue(p.card), 0);
  const curWin = trick.reduce((b, p) => (suitOf(p.card) === led && rankVal(p.card) > rankVal(b.card) ? p : b), trick[0]);
  const following = suitOf(legal[0]) === led;

  let best = null, bestScore = -Infinity;
  for (const c of legal) {
    const v = cardValue(c);
    let pWin = 0;
    if (following && rankVal(c) > rankVal(curWin.card)) {
      if (last) pWin = 1;
      else {
        const higherOut = deck52().filter((x) => suitOf(x) === led && rankVal(x) > rankVal(c) && !seen.has(x)).length;
        pWin = higherOut === 0 ? 0.9 : 0.35;
        // others may dump points on us if they're void
      }
    }
    const expectedFuture = last ? 0 : -12;
    let score = pWin * (trickPts + v + expectedFuture) + (1 - pWin) * (-v * 0.6);
    // shed high cards when safe, keep low cards as exits
    score += (pWin === 0 ? rankVal(c) * 0.8 : -rankVal(c) * 0.3);
    if (!following) {
      // discarding: prefer to dump dangerous cards
      if (c === 'QS') score += 200;
      if (suitOf(c) === 'H') score += 20 + rankVal(c);
      if (suitOf(c) === 'S' && rankVal(c) > rankVal('QS') && hand.includes('QS') === false && !seen.has('QS')) score += 30;
      if (c === 'JD') score -= 150;
    }
    if (score > bestScore) { bestScore = score; best = c; }
  }
  return best;
}

// ---------- UI ----------
let ui = { exposeSel: new Set(), showScores: false };

function seatPos(seat, me) {
  return ['bottom', 'left', 'top', 'right'][(seat - me + N) % N];
}

function capturedHTML(cards) {
  if (!cards.length) return '<span class="muted">—</span>';
  const sorted = sortHand(cards);
  const special = sorted.filter((c) => c === 'QS' || c === 'JD' || c === 'TC');
  const hearts = sorted.filter((c) => suitOf(c) === 'H');
  const parts = [];
  for (const c of special) parts.push(`<span class="chip-card ${c === 'JD' ? 'good' : 'bad'}">${cardLabel(c)}</span>`);
  if (hearts.length) parts.push(`<span class="chip-card red">${hearts.map((c) => cardLabel(c).replace('♥', '')).join(' ')}♥</span>`);
  return parts.join('');
}

function render(root, ctx) {
  const { pub, priv, mySeat, send, isHost, seats } = ctx;
  const me = mySeat ?? 0;
  const names = pub.names;
  const hand = priv?.hand || [];
  const legal = new Set(priv?.legal || []);
  const expAll = new Set(pub.exposed.flat());

  const seatBox = (s) => {
    const pos = seatPos(s, me);
    const isTurn = pub.phase === 'play' && pub.turn === s;
    const exp = pub.exposed[s].length ? `<div class="exposed">Exposed: ${pub.exposed[s].map((c) => `<b class="${c === 'JD' ? 'good' : 'bad'}">${cardLabel(c)}</b>`).join(' ')}</div>` : '';
    const waiting = pub.phase === 'expose' && !pub.exposeDone[s] ? '<span class="tag">deciding…</span>' : '';
    const bot = seats?.[s]?.bot ? '<span class="tag bot">BOT</span>' : '';
    return `<div class="gz-seat pos-${pos} ${isTurn ? 'turn' : ''}">
      <div class="seat-name">${esc(names[s])}${s === me ? ' (you)' : ''} ${bot} ${waiting}</div>
      <div class="seat-stats"><span>Total <b>${pub.scores[s]}</b></span><span>This hand <b class="${pub.running[s] < 0 ? 'neg' : pub.running[s] > 0 ? 'pos' : ''}">${pub.running[s]}</b></span>${s !== me ? `<span>${pub.counts[s]} card${pub.counts[s] === 1 ? '' : 's'}</span>` : ''}</div>
      <div class="seat-capt">${capturedHTML(pub.captured[s])}</div>
      ${exp}
    </div>`;
  };

  // center trick
  let center = '';
  const trickToShow = pub.trick.length ? pub.trick : pub.lastTrick && pub.phase === 'play' ? pub.lastTrick.cards : [];
  const done = !pub.trick.length && pub.lastTrick && pub.phase === 'play';
  center = trickToShow.map((p) => `<div class="tslot t-${seatPos(p.seat, me)} ${done && p.seat === pub.lastTrick.winner ? 'win' : ''}">${cardHTML(p.card, { cls: expAll.has(p.card) ? 'exp' : '' })}</div>`).join('');
  let status = '';
  if (pub.phase === 'expose') status = pub.exposeDone[me] ? 'Waiting for others to decide what to expose…' : 'Choose cards to expose';
  else if (pub.phase === 'play') {
    if (done && !pub.trick.length) status = `${esc(names[pub.lastTrick.winner])} took the trick`;
    if (pub.turn === me) status = (status ? status + ' · ' : '') + '<b>Your turn</b>';
    else if (!done) status = `${esc(names[pub.turn])} is thinking…`;
  }

  const handHTML = hand.map((c) => {
    const ok = pub.phase === 'play' && pub.turn === me && legal.has(c);
    return cardHTML(c, { cls: `${ok ? 'playable' : pub.phase === 'play' && pub.turn === me ? 'dim' : ''} ${expAll.has(c) ? 'exp' : ''}`, attrs: ok ? `data-play="${c}"` : '' });
  }).join('');

  let modal = '';
  if (pub.phase === 'expose' && !pub.exposeDone[me]) {
    const can = hand.filter((c) => SPECIAL.includes(c));
    modal = `<div class="modal"><div class="modal-box">
      <h3>Expose cards? (亮牌)</h3>
      <p class="muted">An exposed card counts double. You can't play it the first time its suit is led unless it's your only card in that suit.</p>
      ${can.length ? `<div class="expose-row">${can.map((c) => cardHTML(c, { cls: `selectable ${ui.exposeSel.has(c) ? 'sel' : ''}`, attrs: `data-exp="${c}"` })).join('')}</div>` : '<p>You have none of A♥, Q♠, J♦ or 10♣.</p>'}
      <button class="btn primary" data-act="expose">${ui.exposeSel.size ? `Expose ${ui.exposeSel.size} card${ui.exposeSel.size > 1 ? 's' : ''}` : 'Don’t expose'}</button>
    </div></div>`;
  }
  if (pub.phase === 'handEnd' || pub.phase === 'gameOver') {
    const r = pub.handResult;
    const rows = [0, 1, 2, 3].map((s) => `<tr class="${pub.winners?.includes(s) ? 'winner' : ''}"><td>${esc(names[s])}</td><td class="capt">${capturedHTML(r.captured[s])}</td><td class="${r.points[s] < 0 ? 'neg' : r.points[s] > 0 ? 'pos' : ''}">${r.points[s] > 0 ? '+' : ''}${r.points[s]}</td><td><b>${pub.scores[s]}</b></td></tr>`).join('');
    const over = pub.phase === 'gameOver';
    modal = `<div class="modal"><div class="modal-box wide">
      <h3>${over ? `Game over — ${pub.winners.map((w) => esc(names[w])).join(' & ')} win${pub.winners.length > 1 ? '' : 's'}!` : `Hand ${pub.handNo} results`}</h3>
      <table class="results"><tr><th>Player</th><th>Took</th><th>Hand</th><th>Total</th></tr>${rows}</table>
      ${over ? (isHost ? '<button class="btn primary" data-act="restart">Play again</button>' : '<p class="muted">Waiting for the host to start a new game.</p>') : '<button class="btn primary" data-act="next">Deal next hand</button>'}
    </div></div>`;
  }
  if (ui.showScores) {
    const rows = pub.history.map((h, i) => `<tr><td>${i + 1}</td>${h.map((p) => `<td>${p}</td>`).join('')}</tr>`).join('');
    modal = `<div class="modal" data-act="closeScores"><div class="modal-box wide">
      <h3>Score sheet</h3>
      <table class="results"><tr><th>#</th>${names.map((n) => `<th>${esc(n)}</th>`).join('')}</tr>${rows || '<tr><td colspan="5" class="muted">No hands finished yet</td></tr>'}
      <tr class="total"><td>Total</td>${pub.scores.map((s) => `<td>${s}</td>`).join('')}</tr></table>
      <button class="btn" data-act="closeScores">Close</button></div></div>`;
  }

  root.innerHTML = `<div class="gz">
    <div class="gz-bar"><span>Hand ${pub.handNo} · ends at ${pub.cfg.target}</span><button class="btn sm" data-act="scores">Score sheet</button></div>
    <div class="gz-table">
      ${[0, 1, 2, 3].filter((s) => s !== me).map(seatBox).join('')}
      <div class="gz-center">${center}</div>
    </div>
    <div class="gz-status">${status}</div>
    ${seatBox(me)}
    <div class="hand">${handHTML}</div>
    ${modal}
  </div>`;

  root.onclick = (e) => {
    const t = e.target.closest('[data-play],[data-exp],[data-act]');
    if (!t) return;
    if (t.dataset.play) send({ type: 'play', card: t.dataset.play });
    else if (t.dataset.exp) {
      const c = t.dataset.exp;
      ui.exposeSel.has(c) ? ui.exposeSel.delete(c) : ui.exposeSel.add(c);
      render(root, ctx);
    } else {
      const a = t.dataset.act;
      if (a === 'expose') { send({ type: 'expose', cards: [...ui.exposeSel] }); ui.exposeSel = new Set(); }
      else if (a === 'next') send({ type: 'next' });
      else if (a === 'restart') send({ type: 'restart' });
      else if (a === 'scores') { ui.showScores = true; render(root, ctx); }
      else if (a === 'closeScores' && (t.tagName === 'BUTTON' || e.target === t)) { ui.showScores = false; render(root, ctx); }
    }
  };
}
