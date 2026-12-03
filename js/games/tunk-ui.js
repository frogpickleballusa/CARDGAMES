// Tunk UI — a smoky jazz-lounge table with flying cards and a big "TUNK!" stamp.
import { cardHTML, backHTML, esc, skinAttr } from '../cards.js';
import { fx, mark, active, flyBetween, popAt } from '../fx.js';
import { applyHandHide } from '../handhide.js';
import { total, discardKind, pickable } from './tunk-rules.js';

let ui = { sel: new Set(), order: [], prevLog: 0, prevHand: null, queue: [], rects: {}, showScores: false };
const initials = (n) => n.replace(/bot$/i, '').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
const rankTxt = (r) => (r === 'T' ? '10' : r);
const RANK_LIST = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K'];
const KIND_LABEL = { single: 'one card', book: 'a set', run: 'a run' };

function describe(e, names, me) {
  const nm = (s) => (s === me ? '<b>You</b>' : `<b>${esc(names[s])}</b>`);
  if (e.t === 'discard') return `${nm(e.seat)} discarded ${e.cards.length > 1 ? KIND_LABEL[e.kind] + ': ' : ''}${e.cards.map((c) => `<span class="cardref ${'HD'.includes(c[1]) ? 'red' : ''}">${c[0] === 'T' ? '10' : c[0]}${{ C: '♣', D: '♦', H: '♥', S: '♠' }[c[1]]}</span>`).join(' ')}`;
  if (e.t === 'draw') return e.from === 'pile' ? `${nm(e.seat)} picked up <span class="cardref ${'HD'.includes(e.card[1]) ? 'red' : ''}">${e.card[0] === 'T' ? '10' : e.card[0]}${{ C: '♣', D: '♦', H: '♥', S: '♠' }[e.card[1]]}</span>` : `${nm(e.seat)} drew from the deck`;
  if (e.t === 'tunk') return `${nm(e.seat)} called <b class="neon">TUNK!</b>`;
  if (e.t === 'guess') return `${nm(e.seat)} guessed <b>${rankTxt(e.rank)}</b>`;
  if (e.t === 'guessWin') return `The top card was <span class="cardref ${'HD'.includes(e.card[1]) ? 'red' : ''}">${rankTxt(e.card[0])}${{ C: '♣', D: '♦', H: '♥', S: '♠' }[e.card[1]]}</span>. ${nm(e.seat)} guessed ${rankTxt(e.guess)} and ${e.seat === me ? 'go' : 'goes'} first!`;
  return '';
}

function detect(pub, priv, me) {
  if (ui.handNo !== pub.handNo) {
    ui.handNo = pub.handNo; ui.prevLog = 0; ui.sel = new Set(); ui.order = []; mark('deal');
    ui.prevHand = null;
  }
  const newEvents = pub.log.slice(ui.prevLog);
  ui.prevLog = pub.log.length;
  for (const e of newEvents) {
    if (e.t === 'discard') ui.queue.push({ t: 'discard', seat: e.seat, cards: e.cards });
    if (e.t === 'draw') ui.queue.push({ t: 'draw', seat: e.seat, card: e.card });
    if (e.t === 'tunk') { ui.queue.push({ t: 'stamp', seat: e.seat, text: 'TUNK!' }); mark('stamp'); }
    if (e.t === 'guessWin') { mark('reveal'); ui.queue.push({ t: 'first', seat: e.seat }); }
    if (e.t === 'end' && e.reason === 'deck') { ui.queue.push({ t: 'stamp', seat: null, text: 'Deck’s out!' }); mark('stamp'); }
  }
  const hand = priv?.hand || [];
  if (ui.prevHand) for (const c of hand) if (!ui.prevHand.includes(c)) mark('new' + c);
  ui.prevHand = hand.slice();
  for (const c of [...ui.sel]) if (!hand.includes(c)) ui.sel.delete(c);
  ui.order = ui.order.filter((c) => ui.sel.has(c));
  if (pub.turn === me && pub.phase === 'turn' && ui.prevTurnKey !== `${pub.handNo}:${pub.log.length}`) mark('myturn');
  ui.prevTurnKey = pub.turn === me ? `${pub.handNo}:${pub.log.length}` : null;
}

function captureRects(root) {
  ui.rects = {};
  root.querySelectorAll('.tk-hand [data-c]').forEach((el) => { ui.rects[el.dataset.c] = el.getBoundingClientRect(); });
}

function runQueue(root, me) {
  const q = ui.queue;
  ui.queue = [];
  const seatEl = (s) => (s === me ? root.querySelector('.tk-hand') : root.querySelector(`[data-seat="${s}"]`));
  const pile = root.querySelector('.tk-pile .tk-pcards') || root.querySelector('.tk-pile');
  const deck = root.querySelector('.tk-deck');
  q.forEach((e, i) => {
    const later = (fn, ms = 0) => setTimeout(fn, ms + i * 120);
    if (e.t === 'discard') {
      const from = e.seat === me && ui.rects[e.cards[0]] ? ui.rects[e.cards[0]] : seatEl(e.seat);
      const html = `<div class="fly-fan">${e.cards.map((c) => cardHTML(c, { small: true })).join('')}</div>`;
      later(() => flyBetween(from, pile, html, { duration: 650, arc: -40, skin: ui.pub?._skins?.[e.seat] }));
    } else if (e.t === 'draw') {
      const from = e.card ? pile : deck;
      const html = e.card ? cardHTML(e.card, { small: true }) : backHTML({ small: true });
      later(() => flyBetween(from, seatEl(e.seat), html, { duration: 650, arc: -50, skin: ui.pub?._skins?.[e.seat] }), 150);
    } else if (e.t === 'stamp') {
      const target = e.seat != null ? seatEl(e.seat) : root.querySelector('.tk-table');
      later(() => popAt(target, `<div class="stamp">${e.text}</div>`, {
        duration: 1500,
        keyframes: (x, y) => [
          { transform: `translate(${x}px, ${y}px) scale(3) rotate(-20deg)`, opacity: 0 },
          { transform: `translate(${x}px, ${y}px) scale(.9) rotate(-8deg)`, opacity: 1, offset: 0.18 },
          { transform: `translate(${x}px, ${y}px) scale(1.05) rotate(-8deg)`, opacity: 1, offset: 0.28 },
          { transform: `translate(${x}px, ${y}px) scale(1) rotate(-8deg)`, opacity: 1, offset: 0.85 },
          { transform: `translate(${x}px, ${y - 10}px) scale(1) rotate(-8deg)`, opacity: 0 },
        ],
      }));
    } else if (e.t === 'first') {
      later(() => popAt(seatEl(e.seat), '<div class="first-badge">🎯 Goes first!</div>', { duration: 1800, offsetY: -10 }), 700);
    } else if (e.t === 'pts') {
      later(() => popAt(seatEl(e.seat), `<span class="pts-float ${e.v > 0 ? 'neg' : 'pos'}">${e.v > 0 ? '+' : ''}${e.v}</span>`, {
        duration: 1600, keyframes: (x, y) => [
          { transform: `translate(${x}px, ${y}px) scale(.6)`, opacity: 0 },
          { transform: `translate(${x}px, ${y - 20}px) scale(1.3)`, opacity: 1, offset: 0.2 },
          { transform: `translate(${x}px, ${y - 50}px) scale(1)`, opacity: 0 },
        ],
      }));
    }
  });
}

export function render(root, ctx) {
  const { pub, priv, mySeat, send, isHost, seats } = ctx;
  const me = mySeat ?? 0;
  ui.pub = pub;
  const names = pub.names;
  const hand = priv?.hand || [];
  ui.ctx = ctx;
  if (root.querySelector('.tk-hand')) captureRects(root);
  detect(pub, priv, me);
  const myTurn = pub.turn === me && (pub.phase === 'turn' || pub.phase === 'draw' || pub.phase === 'guess');

  // guesses stay visible until the first discard of the hand
  const showGuesses = pub.guesses && !pub.log.some((e) => e.t === 'discard' || e.t === 'tunk');
  // ---- opponents ----
  const opp = (s) => {
    const isTurn = pub.turn === s && (pub.phase === 'turn' || pub.phase === 'draw' || pub.phase === 'guess');
    const n = pub.counts[s];
    const backs = Array.from({ length: n }, (_, i) => `<i style="--k:${i - (n - 1) / 2}"></i>`).join('');
    return `<div class="tk-opp ${isTurn ? 'turn' : ''}" data-seat="${s}">
      <div class="tk-av">${esc(initials(names[s]))}${isTurn ? '<span class="thinking-dots"><i></i><i></i><i></i></span>' : ''}</div>
      <div class="tk-oname">${esc(names[s])}${seats?.[s]?.bot ? ' <span class="bot-dot">🤖</span>' : ''}</div>
      <div class="tk-ofan">${backs}</div>
      <div class="tk-ocount"><b>${n}</b> card${n === 1 ? '' : 's'}</div>
      ${showGuesses && pub.guesses[s] ? `<div class="guess-chip">🎯 ${rankTxt(pub.guesses[s])}</div>` : ''}
      <div class="tk-oscore">${pub.scores[s]} pts</div>
    </div>`;
  };
  const others = [...Array(pub.n).keys()].map((k) => (me + 1 + k) % pub.n).filter((s) => s !== me);

  // ---- table: deck + discard ----
  const myDraw = pub.turn === me && pub.phase === 'draw';
  const picks = new Set(myDraw ? pickable(pub.prevGroup) : []);
  const prevCards = pub.prevGroup?.cards || [];
  const guessing = pub.phase === 'guess';
  const prevWho = pub.phase === 'guess' ? 'face down until everyone guesses' : pub.prevGroup?.seat == null ? 'Starting card' : pub.prevGroup.seat === me ? 'Your last discard' : `${esc(names[pub.prevGroup.seat])}’s discard`;
  const deckStack = Array.from({ length: Math.min(4, Math.ceil(pub.deckCount / 10)) }, (_, i) => `<div class="stk" style="--i:${i}">${backHTML()}</div>`).join('');
  const table = `<div class="tk-table">
    <button class="tk-deck ${myDraw ? 'can' : ''}" ${myDraw ? 'data-draw="deck"' : ''}><div class="stack">${deckStack}</div><span>${pub.deckCount} left</span>${myDraw ? '<b class="tap">Draw</b>' : ''}</button>
    <div class="tk-pile">
      <div class="tk-plabel">${pub.phase === 'draw' && pub.turn !== me ? 'They may pick up the top card' : myDraw ? 'Or pick up the top card' : 'Discard pile'} · <span class="muted">${prevWho}</span></div>
      <div class="tk-pcards stacked">${guessing ? `<div class="pc-slot pc-top mystery">${backHTML()}<span class="q">?</span></div>` : ''}${prevCards.map((c, i) => {
        const isTop = i === prevCards.length - 1;
        const rv = fx('reveal', 'a-flipin', 700);
        return `<div${skinAttr(pub, pub.prevGroup?.seat)} class="pc-slot ${isTop ? 'pc-top' : 'pc-under'} ${prevCards.length === 1 && pub.prevGroup.seat == null ? rv.c : ''}" style="${prevCards.length === 1 && pub.prevGroup.seat == null ? rv.s : ''}">${cardHTML(c, { cls: picks.has(c) ? 'pickable' : myDraw ? 'dim' : '', attrs: picks.has(c) ? `data-draw="pile" data-card="${c}"` : '' })}${isTop && prevCards.length > 1 ? '<span class="top-tag">top</span>' : ''}</div>`;
      }).join('') || (guessing ? '' : '<span class="muted sm">—</span>')}</div>
      ${pub.curGroup ? `<div class="just"><span class="muted sm">${pub.curGroup.seat === me ? 'You' : esc(names[pub.curGroup.seat])} just discarded</span><div class="row"${skinAttr(pub, pub.curGroup.seat)}>${pub.curGroup.cards.map((c) => cardHTML(c, { small: true })).join('')}</div></div>` : ''}
    </div>
  </div>`;

  // ---- banner ----
  const last = pub.log.filter((e) => e.t !== 'end').slice(-1)[0];
  const bannerTxt = last ? describe(last, names, me) : `${pub.turn === me ? '<b>You</b> start' : `<b>${esc(names[pub.turn])}</b> starts`} this hand.`;
  const bk = `bn${pub.handNo}:${pub.log.length}`;
  if (ui.bk !== bk) { ui.bk = bk; mark(bk); }
  const ban = fx(bk, 'a-card', 400);

  // ---- my controls ----
  const sel = [...ui.sel];
  const kind = discardKind(sel, pub.cfg);
  const topCard = ui.order[ui.order.length - 1];
  let controls = '';
  if (guessing) {
    const taken = new Set(Object.values(pub.guesses || {}));
    const order = pub.guessOrder || [];
    const chips = order.map((s) => `<span class="gchip ${s === pub.turn ? 'now' : ''}">${s === me ? 'You' : esc(names[s])}: <b>${pub.guesses[s] ? rankTxt(pub.guesses[s]) : s === pub.turn ? '…' : '–'}</b></span>`).join('');
    controls = `<div class="guess-panel">
      <div class="guess-title">🎯 Guess the top card!</div>
      <div class="hint">Closest rank goes first (A = 1 … K = 13). No repeats. Ties go to whoever guessed earlier. ${order[0] == null ? '' : pub.handNo > 1 ? `${order[0] === me ? 'You lost last hand, so you guess' : `<b>${esc(names[order[0]])}</b> lost last hand and guesses`} first.` : `${order[0] === me ? 'You guess' : `<b>${esc(names[order[0]])}</b> guesses`} first.`}</div>
      <div class="gchips">${chips}</div>
      ${pub.turn === me ? `<div class="rank-grid">${RANK_LIST.map((r) => `<button class="rank-btn" ${taken.has(r) ? 'disabled' : `data-guess="${r}"`}>${rankTxt(r)}</button>`).join('')}</div>` : `<div class="hint">Waiting for <b>${esc(names[pub.turn])}</b> to guess…</div>`}
    </div>`;
  } else if (pub.turn === me && pub.phase === 'turn') {
    controls = `<div class="tk-controls">
      <button class="btn tunk-btn" data-act="tunk">TUNK!</button>
      <button class="btn primary" data-act="discard" ${kind ? '' : 'disabled'}>${kind ? `Discard ${KIND_LABEL[kind]}` : sel.length ? 'Not a valid discard' : 'Select card(s) to discard'}</button>
      <div class="hint">${kind && sel.length > 1 ? `The card you tapped <b>last</b> goes on top (marked <b>top</b>). It’s the only one the next player can pick up. To pick a different top card, tap it off and back on.` : `Call <b>Tunk</b> if you think you’re lowest, or discard one card, a set (2–4 of a kind)${pub.cfg.runs !== false ? ' or a run (3+ in a row, same suit)' : ''}.`}</div>
    </div>`;
  } else if (myDraw) {
    controls = '<div class="tk-controls"><div class="hint big">Now draw: tap the <b>deck</b>, or a <b>glowing card</b> from the discard pile.</div></div>';
  } else if (pub.phase === 'turn' || pub.phase === 'draw') {
    controls = `<div class="tk-controls"><div class="hint">Waiting for <b>${esc(names[pub.turn])}</b>…</div></div>`;
  }

  const dealing = fx('deal', 'x', 1200).c;
  const handHTML = hand.map((c, i) => {
    const selectable = pub.turn === me && pub.phase === 'turn';
    const d = dealing ? fx('deal', 'a-deal', 500, 200 + i * 70) : fx('new' + c, 'a-newcard', 700, 500);
    const hop = !d.c && selectable ? fx('myturn', 'a-hop', 500, i * 50) : { c: '', s: '' };
    const isTop = ui.sel.size > 1 && c === topCard;
    return `<div class="hand-slot ${d.c || hop.c}" style="${d.s || hop.s}">${cardHTML(c, { cls: `${selectable ? 'selectable' : ''} ${ui.sel.has(c) ? 'sel' : ''}`, attrs: selectable ? `data-pick="${c}"` : '' })}${isTop ? '<span class="top-tag mine">top</span>' : ''}</div>`;
  }).join('');

  // ---- modals ----
  let modal = '';
  const end = pub.phase === 'handEnd' || pub.phase === 'gameOver';
  const stamping = active('stamp', 1400);
  if (end && stamping) { clearTimeout(ui.waitT); ui.waitT = setTimeout(() => render(root, ui.ctx), 1450); }
  if (end && !stamping) {
    const r = pub.handResult;
    if (ui.resultFor !== pub.handNo + pub.phase) {
      ui.resultFor = pub.handNo + pub.phase; mark('results');
      r.points.forEach((v, s) => { if (v) ui.queue.push({ t: 'pts', seat: s, v }); });
    }
    const head = r.reason === 'deck' ? 'The deck ran out! Lowest hand takes 50'
      : r.outcome === 'won' ? `${r.caller === me ? 'You' : esc(names[r.caller])} called Tunk and won the hand!`
      : `${r.caller === me ? 'You' : esc(names[r.caller])} called Tunk… and got caught! +50`;
    const order = [...Array(pub.n).keys()].sort((a, b) => r.totals[a] - r.totals[b]);
    const rows = order.map((s, i) => {
      const a = fx('results', 'a-slide', 450, 250 + i * 110);
      return `<tr class="${a.c} ${s === r.caller ? 'caller' : ''}" style="${a.s}"><td>${esc(names[s])}${s === r.caller ? ' <span class="tag neon-tag">TUNK</span>' : ''}</td>
        <td class="mini-hand">${r.hands[s].map((c) => cardHTML(c, { small: true })).join('')}</td><td><b>${r.totals[s]}</b></td>
        <td class="${r.points[s] > 0 ? 'neg' : r.points[s] < 0 ? 'pos' : ''}">${r.points[s] > 0 ? '+' : ''}${r.points[s]}</td><td><b>${pub.scores[s]}</b></td></tr>`;
    }).join('');
    const over = pub.phase === 'gameOver';
    const m = fx('results', 'a-pop', 500);
    modal = `<div class="modal"><div class="modal-box wide tk-modal ${m.c}" style="${m.s}">
      <h3>${over ? `Game over! ${pub.losers.map((l) => esc(names[l])).join(' & ')} hit ${pub.cfg.target}` : `Hand ${pub.handNo}`}</h3>
      <p>${head}</p>
      ${over ? `<p class="winner-line">🏆 Winner: <b>${pub.winners.map((w) => esc(names[w])).join(' & ')}</b> with the lowest score</p>` : ''}
      <table class="results"><tr><th>Player</th><th>Hand</th><th>Total</th><th>+</th><th>Score</th></tr>${rows}</table>
      ${over ? (isHost ? '<button class="btn primary" data-act="restart">Play again</button>' : '<p class="muted">Waiting for the host to start a new game.</p>') : '<button class="btn primary" data-act="next">Deal next hand</button>'}
      <button class="btn ghost" data-peek="1">👀 See the table</button>
    </div></div>`;
  }
  if (ui.showScores) {
    const rows = pub.history.map((h, i) => `<tr><td>${i + 1}</td>${h.map((p) => `<td class="${p > 0 ? 'neg' : p < 0 ? 'pos' : ''}">${p}</td>`).join('')}</tr>`).join('');
    modal = `<div class="modal" data-act="closeScores"><div class="modal-box wide tk-modal">
      <h3>Score sheet <span class="muted sm">(first to ${pub.cfg.target} loses)</span></h3>
      <table class="results"><tr><th>#</th>${names.map((n) => `<th>${esc(n)}</th>`).join('')}</tr>${rows || `<tr><td colspan="${pub.n + 1}" class="muted">No hands finished yet</td></tr>`}
      <tr class="total"><td>Total</td>${pub.scores.map((s) => `<td>${s}</td>`).join('')}</tr></table>
      <button class="btn" data-act="closeScores">Close</button></div></div>`;
  }

  if (!root.querySelector('.tk-body')) root.innerHTML = '<div class="tk"><div class="tk-body"></div><div class="tk-modal-host"></div></div>';
  const myTotal = total(hand);
  root.querySelector('.tk-body').innerHTML = `
    <div class="tk-bar"><span>Hand ${pub.handNo} · first to ${pub.cfg.target} loses</span><button class="btn sm" data-act="scores">Scores</button></div>
    <div class="tk-opps n${others.length}">${others.map(opp).join('')}</div>
    ${table}
    <div class="tk-banner ${ban.c}" style="${ban.s}">${bannerTxt}</div>
    <div class="tk-me ${myTurn ? 'turn' : ''}" data-seat="${me}"><span class="tk-av">${esc(initials(names[me]))}</span><div><b>${esc(names[me])}</b> <span class="muted">· ${pub.scores[me]} pts</span></div>
      ${showGuesses && pub.guesses[me] ? `<span class="guess-chip">🎯 ${rankTxt(pub.guesses[me])}</span>` : ''}<div class="tk-total"><small>Your hand · ${hand.length} card${hand.length === 1 ? '' : 's'}</small><b>${myTotal}</b></div></div>
    ${controls}
    <div class="hand tk-hand"${skinAttr(pub, me)}>${handHTML}</div>`;
  const host = root.querySelector('.tk-modal-host');
  if (host._html !== modal) { host.innerHTML = modal; host._html = modal; }
  runQueue(root, me);
  applyHandHide(root, 'tunk', '.tk-hand', '.card');

  root.onclick = (e) => {
    const t = e.target.closest('[data-pick],[data-draw],[data-act],[data-guess]');
    if (!t || t.disabled) return;
    const d = t.dataset;
    if (d.guess) { send({ type: 'guess', rank: d.guess }); return; }
    if (d.pick) {
      if (ui.sel.has(d.pick)) { ui.sel.delete(d.pick); ui.order = ui.order.filter((c) => c !== d.pick); }
      else { ui.sel.add(d.pick); ui.order.push(d.pick); }
      render(root, ctx); return;
    }
    if (d.draw) { send(d.draw === 'pile' ? { type: 'draw', from: 'pile', card: d.card } : { type: 'draw', from: 'deck' }); return; }
    const a = d.act;
    if (a === 'tunk') send({ type: 'tunk' });
    else if (a === 'discard') { const cards = [...ui.sel]; const top = ui.order[ui.order.length - 1]; ui.sel = new Set(); ui.order = []; send({ type: 'discard', cards, top }); }
    else if (a === 'next') send({ type: 'next' });
    else if (a === 'restart') send({ type: 'restart' });
    else if (a === 'scores') { ui.showScores = true; render(root, ctx); }
    else if (a === 'closeScores' && (t.tagName === 'BUTTON' || e.target === t)) { ui.showScores = false; render(root, ctx); }
  };
}
