// Literature UI — a cozy library, with tropical fish (it's Go Fish's clever cousin).
import { SUIT_SYM, SUIT_NAME, suitOf, rankOf, cardHTML, cardLabel, esc, RANKS, skinAttr } from '../cards.js';
import { fx, mark, flyBetween, popAt } from '../fx.js';
import { applyHandHide } from '../handhide.js';

const LOW = ['2', '3', '4', '5', '6', '7'];
const HIGH = ['9', 'T', 'J', 'Q', 'K', 'A'];
const TEAM_NAMES = ['Team Coral', 'Team Lagoon'];
const team = (s) => s % 2;
const setOf = (c) => (c[0] === 'X' || c[0] === '8' ? '8J' : suitOf(c) + (LOW.includes(rankOf(c)) ? 'L' : 'H'));
const setCards = (id) => (id === '8J' ? ['8C', '8D', '8H', '8S', 'XB', 'XR'] : (id[1] === 'L' ? LOW : HIGH).map((r) => r + id[0]));
const setName = (id) => (id === '8J' ? '8s & Jokers' : `${id[1] === 'L' ? 'Low' : 'High'} ${SUIT_SYM[id[0]]}`);
const setLongName = (id) => (id === '8J' ? '8s & Jokers' : `${id[1] === 'L' ? 'Low' : 'High'} ${SUIT_NAME[id[0]]} (${id[1] === 'L' ? '2–7' : '9–A'})`);
const SPINE = { S: ['#3b4f7a', '#24324f'], H: ['#a23b4b', '#6e2230'], C: ['#3f7a4f', '#24502f'], D: ['#c9862f', '#8f5a17'], '8J': ['#6b4c9a', '#45306a'] };
const spineColor = (id) => (id === '8J' ? SPINE['8J'] : SPINE[id[0]])[id[1] === 'L' ? 0 : 1];

// ---- original tropical fish ----
export const PALETTE = [
  [['#ff7a59', '#ffd166'], ['#ff5d8f', '#ffc2d4'], ['#ffa62b', '#ff6b35'], ['#f94144', '#f9c74f']], // coral
  [['#2bb3b1', '#b8f2ef'], ['#4361ee', '#4cc9f0'], ['#8f4fd8', '#d4a5ff'], ['#06d6a0', '#118ab2']], // lagoon
];
const fishColors = (s) => PALETTE[team(s)][Math.floor(s / 2) % 4];
export function fishSVG([c1, c2], cls = '') {
  return `<svg class="fish ${cls}" viewBox="0 0 66 42"><path d="M49 21 63 8c-1.5 4-2 8.6-1.2 13 -.8 4.4-.3 9 1.2 13z" fill="${c2}"/>
  <path d="M20 8c5-7 15-8 21-2l-4 5z" fill="${c2}"/><path d="M24 34c3 5 9 6 13 3l-5-4z" fill="${c2}"/>
  <ellipse cx="29" cy="21" rx="23" ry="14.5" fill="${c1}"/>
  <path d="M27 7.5c-4 9-4 18 0 27" stroke="${c2}" stroke-width="5" fill="none"/><path d="M38 9c-3 8-3 16 0 24" stroke="#fff" stroke-width="3" fill="none" opacity=".75"/>
  <circle cx="14" cy="17.5" r="4.6" fill="#fff"/><circle cx="13.2" cy="17.8" r="2.5" fill="#1d2433"/><circle cx="12.4" cy="16.9" r=".8" fill="#fff"/>
  <path d="M7 24.5q3 2.2 6 .3" stroke="#1d2433" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
}
const bubbles = '<span class="bubbles"><i></i><i></i><i></i><i></i></span>';

let ui = { mode: null, target: null, card: null, claimSet: null, assign: {}, logOpen: false, prevLog: null, prevHand: null, queue: [], rects: {} };
const resetUI = () => { Object.assign(ui, { mode: null, target: null, card: null, claimSet: null, assign: {} }); };

function describe(e, names, me) {
  const nm = (s) => (s === me ? '<b>You</b>' : `<b>${esc(names[s])}</b>`);
  if (e.t === 'ask') return `${nm(e.from)} asked ${e.to === me ? '<b>you</b>' : `<b>${esc(names[e.to])}</b>`} for <span class="cardref ${'HD'.includes(e.card[1]) || e.card === 'XR' ? 'red' : ''}">${cardLabel(e.card)}</span>${e.ok ? ' <span class="pos">· got it!</span>' : ' <span class="neg">· go fish!</span>'}`;
  if (e.t === 'pass') return `${nm(e.from)} passed the turn to ${e.to === me ? '<b>you</b>' : `<b>${esc(names[e.to])}</b>`}`;
  if (e.t === 'claim') {
    const r = e.result === 'won' ? '<span class="pos">correct! The book goes on their shelf</span>' : e.result === 'void' ? '<span class="neg">wrong, so the book is lost</span>' : '<span class="neg">wrong! It goes to the other team</span>';
    return `${nm(e.by)} claimed <b>${setName(e.set)}</b>: ${r}`;
  }
  return '';
}

function detect(pub, priv, me) {
  const hand = priv?.hand || [];
  if (ui.prevLog != null && pub.log.length > ui.prevLog) {
    for (const e of pub.log.slice(ui.prevLog)) {
      if (e.t === 'ask' && e.ok) ui.queue.push({ t: 'fly', from: e.to, to: e.from, card: e.card });
      if (e.t === 'ask' && !e.ok) ui.queue.push({ t: 'gofish', seat: e.to });
      if (e.t === 'claim') ui.queue.push({ t: 'book', set: e.set, result: e.result, team: e.result === 'won' ? team(e.by) : e.result === 'lost' ? 1 - team(e.by) : null });
    }
    mark('banner');
  }
  if (ui.prevLog != null && pub.log.length < ui.prevLog) mark('deal'); // new game
  if (ui.prevLog == null && pub.log.length === 0) mark('deal');
  if (ui.prevHand) for (const c of hand) if (!ui.prevHand.includes(c)) mark('new' + c);
  if (pub.turn !== ui.prevTurn) mark('turn');
  if (pub.phase === 'over' && ui.prevPhase !== 'over' && ui.prevPhase != null) mark('over');
  ui.prevLog = pub.log.length;
  ui.prevHand = hand.slice();
  ui.prevTurn = pub.turn;
  ui.prevPhase = pub.phase;
}

function captureRects(root) {
  ui.rects = {};
  root.querySelectorAll('[data-set]').forEach((el) => { ui.rects[el.dataset.set] = el.getBoundingClientRect(); });
}

function runQueue(root, me) {
  const q = ui.queue;
  ui.queue = [];
  q.forEach((e, i) => {
    const later = (fn, ms) => setTimeout(fn, ms + i * 150);
    if (e.t === 'fly') {
      const from = root.querySelector(`[data-seat="${e.from}"]`);
      const to = e.to === me ? (root.querySelector(`[data-book="${setOf(e.card)}"]`) || root.querySelector('.lit-hand')) : root.querySelector(`[data-seat="${e.to}"]`);
      later(() => flyBetween(from, to, cardHTML(e.card, { small: true }), { duration: 850, arc: -70, skin: ui.pub?._skins?.[e.from] }), 0);
      later(() => popAt(to, '<span class="got-it">Got it!</span>', { duration: 1200, offsetY: -24 }), 650);
    } else if (e.t === 'gofish') {
      const tile = root.querySelector(`[data-seat="${e.seat}"]`);
      later(() => popAt(tile, `<div class="swimmer">${fishSVG(fishColors(e.seat))}<span class="speech">Go fish!</span></div>`, {
        duration: 1800,
        keyframes: (x, y, r) => [
          { transform: `translate(${r.left - 30}px, ${y + 6}px) scaleX(1)`, opacity: 0 },
          { transform: `translate(${x}px, ${y - 4}px)`, opacity: 1, offset: 0.35 },
          { transform: `translate(${x + 6}px, ${y + 4}px)`, opacity: 1, offset: 0.65 },
          { transform: `translate(${r.right - 20}px, ${y - 8}px)`, opacity: 0 },
        ],
      }), 0);
    } else if (e.t === 'book') {
      const from = ui.rects[e.set] || root.querySelector('.catalog');
      const spine = `<div class="book-spine flying" style="--spine:${spineColor(e.set)}"><span>${setName(e.set)}</span></div>`;
      if (e.team === 0 || e.team === 1) {
        later(() => flyBetween(from, root.querySelector(`[data-shelf="${e.team}"] .shelf-books`), spine, { duration: 1000, arc: -50 }), 0);
      } else {
        later(() => popAt(from, spine, {
          duration: 1300,
          keyframes: (x, y) => [
            { transform: `translate(${x}px, ${y}px)`, opacity: 1 },
            { transform: `translate(${x - 6}px, ${y - 8}px) rotate(-12deg)`, offset: 0.2 },
            { transform: `translate(${x + 30}px, ${y + 120}px) rotate(80deg)`, opacity: 0 },
          ],
        }), 0);
      }
    }
  });
}

export function render(root, ctx) {
  const { pub, priv, mySeat, send, isHost, seats } = ctx;
  const me = mySeat ?? 0;
  ui.pub = pub;
  const n = pub.n;
  const names = pub.names;
  const hand = priv?.hand || [];
  const askableCards = priv?.askable || [];
  const myTurn = pub.turn === me;
  const myTeam = team(me);
  if (!myTurn && ui.mode && !(ui.mode === 'claim' && pub.cfg.claimAnytime)) resetUI();
  if (ui.claimSet && pub.owner[ui.claimSet] !== null) resetUI();
  detect(pub, priv, me);
  captureRects(root);

  // ---- shelves (scoreboard) ----
  const shelf = (t) => {
    const books = pub.setIds.filter((id) => pub.owner[id] === t);
    return `<div class="shelf team${t} ${myTeam === t ? 'mine' : ''}" data-shelf="${t}">
      <div class="shelf-label"><span class="shelf-fish">${fishSVG(PALETTE[t][0])}</span><b>${TEAM_NAMES[t]}</b>${myTeam === t ? '<small>your team</small>' : ''}<span class="shelf-score">${pub.scores[t]}</span></div>
      <div class="shelf-books">${books.map((id) => `<div class="book-spine" style="--spine:${spineColor(id)}" title="${setLongName(id)}"><span>${setName(id)}</span></div>`).join('') || '<span class="shelf-empty">empty shelf</span>'}</div>
      <div class="shelf-plank"></div></div>`;
  };
  const open = pub.setIds.filter((id) => pub.owner[id] === null);
  const lost = pub.setIds.filter((id) => pub.owner[id] === 'void');
  const catalog = `<div class="catalog"><span class="catalog-label">Still unclaimed</span><div class="catalog-books">${open.map((id) => `<span class="cat-book" data-set="${id}" style="--spine:${spineColor(id)}" title="${setLongName(id)}">${setName(id)}</span>`).join('') || '<span class="muted sm">All books claimed</span>'}</div>
    ${lost.length ? `<div class="lost">Lost: ${lost.map((id) => `<s>${setName(id)}</s>`).join(' ')}</div>` : ''}</div>`;

  // ---- players ----
  const order = [...Array(n).keys()].map((k) => (me + k) % n);
  const seatTile = (s) => {
    const isOpp = team(s) !== myTeam;
    const selectable = myTurn && pub.phase === 'play' && ui.mode === 'ask' && isOpp && pub.counts[s] > 0;
    const passable = myTurn && pub.phase === 'pass' && !isOpp && s !== me && pub.counts[s] > 0;
    const isTurn = pub.turn === s && pub.phase !== 'over';
    const ta = isTurn ? fx('turn', 'a-pop', 500) : { c: '', s: '' };
    const fanCount = Math.min(pub.counts[s], 6);
    const fan = Array.from({ length: fanCount }, (_, i) => `<i style="--k:${i - (fanCount - 1) / 2}"></i>`).join('');
    return `<div class="reader team${team(s)} ${isTurn ? 'turn' : ''} ${ui.target === s ? 'sel' : ''} ${selectable || passable ? 'clickable' : ''} ${pub.counts[s] === 0 ? 'out' : ''} ${ta.c}" style="${ta.s}" data-seat="${s}" ${selectable ? `data-target="${s}"` : ''} ${passable ? `data-pass="${s}"` : ''}>
      ${isTurn ? bubbles : ''}
      <div class="reader-fish">${fishSVG(fishColors(s), isTurn ? 'swim' : '')}</div>
      <div class="reader-name">${esc(names[s])}${s === me ? ' <small>(you)</small>' : ''}${seats?.[s]?.bot ? ' <span class="bot-dot">🤖</span>' : ''}</div>
      <div class="reader-cards"><span class="mini-fan">${fan}</span><b>${pub.counts[s]}</b></div>
    </div>`;
  };

  // ---- banner ----
  const last = pub.log[pub.log.length - 1];
  const bannerTxt = last ? describe(last, names, me) : `${pub.turn === me ? '<b>You</b> go' : `<b>${esc(names[pub.turn])}</b> goes`} first. Welcome to the library!`;
  const ban = fx('banner', 'a-card', 500);
  let status = '';
  if (pub.phase === 'over') status = '';
  else if (myTurn && pub.phase === 'pass') status = '<b>You’re out of cards.</b> Tap a teammate to hand them the turn.';
  else if (myTurn) status = '<b class="gold">Your turn!</b> Ask an opponent for a card, or claim a book.';
  else status = `Waiting for <b>${esc(names[pub.turn])}</b>…`;

  // ---- action panel ----
  let panel = '';
  const slipA = fx('slip', 'a-card', 500);
  if (pub.phase === 'play' && (myTurn || (pub.cfg.claimAnytime && hand.length))) {
    const canAsk = myTurn && askableCards.length && order.some((s) => team(s) !== myTeam && pub.counts[s] > 0);
    if (!ui.mode) {
      panel = `<div class="lit-actions">${canAsk ? '<button class="btn primary big-ish" data-act="ask">🎣 Ask for a card</button>' : ''}<button class="btn big-ish" data-act="claim">📚 Claim a book</button></div>`;
    } else if (ui.mode === 'ask') {
      const groups = {};
      for (const c of askableCards) (groups[setOf(c)] ||= []).push(c);
      panel = `<div class="slip ${slipA.c}" style="${slipA.s}">
        <div class="slip-head">Request slip</div>
        <div class="slip-line">Ask <b>${ui.target != null ? esc(names[ui.target]) : '<span class="muted">tap an opponent above ↑</span>'}</b> for <b>${ui.card ? cardLabel(ui.card) : '<span class="muted">pick a card ↓</span>'}</b></div>
        <div class="ask-groups">${Object.entries(groups).map(([id, cs]) => `<div class="ask-group"><div class="ask-label" style="--spine:${spineColor(id)}">${setName(id)}</div><div class="row">${cs.map((c) => cardHTML(c, { small: true, cls: `selectable ${ui.card === c ? 'sel' : ''}`, attrs: `data-card="${c}"` })).join('')}</div></div>`).join('')}</div>
        <div class="row center-row"><button class="btn" data-act="cancel">Cancel</button><button class="btn primary" data-act="doAsk" ${ui.target != null && ui.card ? '' : 'disabled'}>Ask!</button></div></div>`;
    } else if (ui.mode === 'claim') {
      const mates = order.filter((s) => team(s) === myTeam);
      let body = '';
      if (!ui.claimSet) {
        body = `<div class="row wrap center-row">${open.map((id) => `<button class="cat-book big" style="--spine:${spineColor(id)}" data-claimset="${id}">${setName(id)}</button>`).join('')}</div>`;
      } else {
        body = `<div class="claim-grid">${setCards(ui.claimSet).map((c) => {
          const mine = hand.includes(c);
          if (mine) ui.assign[c] = me;
          return `<div class="claim-row">${cardHTML(c, { small: true })}<div class="row wrap">${mates.map((s) => `<button class="btn xs ${ui.assign[c] === s ? 'on' : ''}" ${mine ? 'disabled' : `data-asg="${c}:${s}"`}>${s === me ? 'Me' : esc(names[s])}</button>`).join('')}</div></div>`;
        }).join('')}</div>`;
      }
      const ready = ui.claimSet && setCards(ui.claimSet).every((c) => ui.assign[c] != null);
      panel = `<div class="slip ${slipA.c}" style="${slipA.s}">
        <div class="slip-head">Claim a book</div>
        <div class="slip-line">${ui.claimSet ? `<b>${setLongName(ui.claimSet)}</b>: who has each card?` : 'Which book?'}</div>
        ${body}
        <div class="row center-row"><button class="btn" data-act="cancel">Cancel</button>${ui.claimSet ? `<button class="btn primary" data-act="doClaim" ${ready ? '' : 'disabled'}>Claim it</button>` : ''}</div></div>`;
    }
  }

  // ---- my hand as books ----
  const groups = {};
  for (const c of hand) (groups[setOf(c)] ||= []).push(c);
  const dealing = fx('deal', 'x', 1500).c;
  const handHTML = Object.entries(groups).map(([id, cs], gi) => {
    const g = dealing ? fx('deal', 'a-deal', 550, gi * 110) : { c: '', s: '' };
    return `<div class="hand-book ${g.c}" style="${g.s}--spine:${spineColor(id)}" data-book="${id}"><div class="hb-spine">${setName(id)}</div><div class="hb-cards">${cs.map((c) => { const a = fx('new' + c, 'a-newcard', 700, 600); return `<div class="${a.c}" style="${a.s}">${cardHTML(c)}</div>`; }).join('')}</div></div>`;
  }).join('') || '<span class="muted">No cards left</span>';

  const logHTML = pub.log.slice(-60).reverse().map((e) => `<li>${describe(e, names, me)}</li>`).join('');

  let modal = '';
  if (pub.phase === 'over') {
    const w = pub.winner;
    const myResult = w === 'tie' ? 'It’s a tie!' : w === myTeam ? 'Your team wins! 🎉' : 'Your team lost';
    const m = fx('over', 'a-pop', 600);
    modal = `<div class="modal"><div class="modal-box lit-modal ${m.c}" style="${m.s}">
      <div class="school">${[0, 1, 2, 3, 4].map((i) => `<span style="--d:${i * 0.35}s;--y:${(i % 3) * 14}px">${fishSVG(PALETTE[i % 2][i % 4])}</span>`).join('')}</div>
      <h3 class="center">${myResult}</h3>
      <p class="center"><span class="team0txt">${TEAM_NAMES[0]}</span> <b>${pub.scores[0]}</b> – <b>${pub.scores[1]}</b> <span class="team1txt">${TEAM_NAMES[1]}</span></p>
      ${isHost ? '<button class="btn primary" data-act="restart">Play again</button>' : '<p class="muted center">Waiting for the host to start a new game.</p>'}
      <button class="btn ghost" data-peek="1">👀 See the table</button>
    </div></div>`;
  }

  root.innerHTML = `<div class="lit2">
    <div class="shelves">${shelf(0)}${shelf(1)}</div>
    ${catalog}
    <div class="index-card ${ban.c}" style="${ban.s}">${bannerTxt}</div>
    <div class="readers n${n}">${order.map(seatTile).join('')}</div>
    ${status ? `<div class="lit-status">${status}</div>` : ''}
    ${panel}
    <div class="lit-hand"${skinAttr(pub, me)}>${handHTML}</div>
    <details class="ledger" ${ui.logOpen ? 'open' : ''}><summary data-log="1">📖 Library ledger (${pub.log.length})</summary><ul>${logHTML}</ul></details>
    ${modal}
  </div>`;
  runQueue(root, me);
  applyHandHide(root, 'literature', '.lit-hand', '.card');

  root.onclick = (e) => {
    if (e.target.closest('[data-log]')) { ui.logOpen = !ui.logOpen; return; }
    const t = e.target.closest('[data-act],[data-target],[data-card],[data-claimset],[data-asg],[data-pass]');
    if (!t || t.disabled) return;
    const d = t.dataset;
    if (d.target) ui.target = +d.target;
    else if (d.pass) { send({ type: 'pass', to: +d.pass }); return; }
    else if (d.card) ui.card = d.card;
    else if (d.claimset) { ui.claimSet = d.claimset; ui.assign = {}; }
    else if (d.asg) { const [c, s] = d.asg.split(':'); ui.assign[c] = +s; }
    else if (d.act === 'ask') { resetUI(); ui.mode = 'ask'; mark('slip'); }
    else if (d.act === 'claim') { resetUI(); ui.mode = 'claim'; mark('slip'); }
    else if (d.act === 'cancel') resetUI();
    else if (d.act === 'doAsk') { send({ type: 'ask', target: ui.target, card: ui.card }); resetUI(); }
    else if (d.act === 'doClaim') { send({ type: 'claim', set: ui.claimSet, assign: { ...ui.assign } }); resetUI(); }
    else if (d.act === 'restart') { send({ type: 'restart' }); return; }
    render(root, ctx);
  };
}
