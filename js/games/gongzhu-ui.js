// Gongzhu UI — cute animated table: flying cards, a pig for Q♠, a lamb for J♦.
import { suitOf, rankOf, rankVal, cardHTML, cardLabel, esc, skinAttr } from '../cards.js';
import { fx, mark, active, flyBetween, popAt } from '../fx.js';
import { applyHandHide } from '../handhide.js';
import { RULES_HTML } from './gongzhu.js';

const N = 4;
const SPECIAL = ['AH', 'QS', 'JD', 'TC'];
const SUIT_ORDER = { S: 0, H: 1, C: 2, D: 3 };
const sortHand = (h) => h.slice().sort((a, b) => SUIT_ORDER[suitOf(a)] - SUIT_ORDER[suitOf(b)] || rankVal(b) - rankVal(a));

// ---- original cartoon critters ----
export const PIG = `<svg viewBox="0 0 64 64" class="critter-svg"><path d="M13 22 10 6l14 10z" fill="#f2879f"/><path d="M51 22 54 6 40 16z" fill="#f2879f"/>
<ellipse cx="32" cy="36" rx="23" ry="20" fill="#f9b3c2"/><circle cx="16" cy="42" r="4" fill="#ff7f9d" opacity=".45"/><circle cx="48" cy="42" r="4" fill="#ff7f9d" opacity=".45"/>
<circle cx="23.5" cy="31" r="3.2" fill="#3b2a2a"/><circle cx="40.5" cy="31" r="3.2" fill="#3b2a2a"/><circle cx="24.6" cy="29.8" r="1" fill="#fff"/><circle cx="41.6" cy="29.8" r="1" fill="#fff"/>
<ellipse cx="32" cy="43" rx="9.5" ry="7" fill="#f2879f"/><ellipse cx="28.6" cy="43" rx="2" ry="2.8" fill="#b2506a"/><ellipse cx="35.4" cy="43" rx="2" ry="2.8" fill="#b2506a"/></svg>`;
export const LAMB = `<svg viewBox="0 0 64 64" class="critter-svg"><g fill="#fff" stroke="#e5ddd0" stroke-width="1.2">
<circle cx="19" cy="22" r="9"/><circle cx="32" cy="15" r="10"/><circle cx="45" cy="22" r="9"/><circle cx="14" cy="35" r="9"/><circle cx="50" cy="35" r="9"/><circle cx="22" cy="47" r="9"/><circle cx="42" cy="47" r="9"/><circle cx="32" cy="33" r="17"/></g>
<ellipse cx="16" cy="35" rx="7" ry="3.4" fill="#3d3532" transform="rotate(-25 16 35)"/><ellipse cx="48" cy="35" rx="7" ry="3.4" fill="#3d3532" transform="rotate(25 48 35)"/>
<ellipse cx="32" cy="39" rx="11" ry="13" fill="#3d3532"/><circle cx="32" cy="25" r="6.5" fill="#fff"/>
<circle cx="27.4" cy="37" r="3.2" fill="#fff"/><circle cx="36.6" cy="37" r="3.2" fill="#fff"/><circle cx="27.9" cy="37.6" r="1.7" fill="#222"/><circle cx="37.1" cy="37.6" r="1.7" fill="#222"/>
<path d="M29 46q3 3 6 0" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="24" cy="43" r="2.2" fill="#ff9fb3" opacity=".6"/><circle cx="40" cy="43" r="2.2" fill="#ff9fb3" opacity=".6"/></svg>`;
const critter = (kind, bubble) => `<div class="critter ${kind}">${kind === 'pig' ? PIG : LAMB}${bubble ? `<span class="bubble">${bubble}</span>` : ''}</div>`;

const POS = ['bottom', 'left', 'top', 'right'];
const DIR = { bottom: [0, 150], left: [-170, 0], top: [0, -150], right: [170, 0] };
let ui = { exposeSel: new Set(), showScores: false, prev: null, queue: [] };

function seatPos(seat, me) { return POS[(seat - me + N) % N]; }

function capturedHTML(cards, s) {
  if (!cards.length) return '<span class="muted sm">—</span>';
  const sorted = sortHand(cards);
  const hearts = sorted.filter((c) => suitOf(c) === 'H');
  const parts = [];
  const wig = (k) => fx('cap' + k + s, 'a-wiggle', 900, 1000);
  if (cards.includes('QS')) { const a = wig('QS'); parts.push(`<span class="cap-critter ${a.c}" style="${a.s}" title="The Pig (Q♠)">${PIG}</span>`); }
  if (cards.includes('JD')) { const a = wig('JD'); parts.push(`<span class="cap-critter ${a.c}" style="${a.s}" title="The Sheep (J♦)">${LAMB}</span>`); }
  if (cards.includes('TC')) parts.push('<span class="chip-card x2" title="10♣ doubles">10♣ ×2</span>');
  if (hearts.length) parts.push(`<span class="chip-card red">${hearts.map((c) => cardLabel(c).replace('♥', '')).join(' ')}♥</span>`);
  return parts.join('');
}

function detect(pub, priv, me) {
  const P = ui.prev;
  const visible = pub.trick.length ? pub.trick : pub.lastTrick ? pub.lastTrick.cards : [];
  const visKey = visible.map((p) => p.card).join(',');
  const lastKey = pub.lastTrick ? pub.lastTrick.cards.map((p) => p.card).join(',') + pub.handNo : '';
  if (P) {
    const prevCards = new Set(P.visCards);
    if (visKey !== P.visKey) {
      visible.forEach((p) => {
        if (prevCards.has(p.card)) return;
        mark('play' + p.card);
        if (p.card === 'QS') ui.queue.push({ t: 'critter', kind: 'pig', card: 'QS', bubble: 'Oink!' });
        if (p.card === 'JD') ui.queue.push({ t: 'critter', kind: 'lamb', card: 'JD', bubble: 'Baa!' });
        if (p.card === 'TC') ui.queue.push({ t: 'pop', card: 'TC', html: '<span class="sparkle">×2 ✨</span>' });
        if (suitOf(p.card) === 'H') ui.queue.push({ t: 'pop', card: p.card, html: '<span class="heartlet">♥</span>', small: true });
      });
    }
    if (!pub.trick.length && pub.lastTrick && lastKey !== P.lastKey && pub.phase !== 'expose') {
      mark('sweep');
      const w = pub.lastTrick.winner;
      const cards = pub.lastTrick.cards.map((p) => p.card);
      if (cards.includes('QS')) { ui.queue.push({ t: 'run', kind: 'pig', card: 'QS', to: w }); mark('capQS' + w); }
      if (cards.includes('JD')) { ui.queue.push({ t: 'run', kind: 'lamb', card: 'JD', to: w }); mark('capJD' + w); }
      const delta = pub.running[w] - (P.running[w] ?? 0);
      if (delta && P.handNo === pub.handNo) ui.queue.push({ t: 'pts', seat: w, delta });
    }
    if (pub.handNo !== P.handNo) mark('deal');
    if (pub.phase === 'play' && pub.turn === me && (P.turn !== me || P.phase !== 'play')) mark('myturn');
    pub.exposed.forEach((e, s) => { if (e.length && !(P.exposed[s] || []).length) mark('exp' + s); });
  } else if (priv?.hand?.length === 13) mark('deal');
  ui.prev = { visKey, visCards: visible.map((p) => p.card), lastKey, handNo: pub.handNo, turn: pub.turn, phase: pub.phase, running: pub.running.slice(), exposed: pub.exposed.map((e) => e.slice()) };
}

function runQueue(root) {
  const q = ui.queue;
  ui.queue = [];
  for (const e of q) {
    const cardEl = e.card ? root.querySelector(`[data-tc="${e.card}"]`) : null;
    if (e.t === 'critter') {
      setTimeout(() => popAt(root.querySelector(`[data-tc="${e.card}"]`) || cardEl, critter(e.kind, e.bubble), {
        duration: 1900, cls: 'critter-pop',
        keyframes: (x, y) => [
          { transform: `translate(${x}px, ${y}px) scale(.2)`, opacity: 0 },
          { transform: `translate(${x}px, ${y - 70}px) scale(1.15)`, opacity: 1, offset: 0.18 },
          { transform: `translate(${x}px, ${y - 55}px) scale(1) rotate(-6deg)`, offset: 0.32 },
          { transform: `translate(${x}px, ${y - 68}px) scale(1) rotate(6deg)`, offset: 0.46 },
          { transform: `translate(${x}px, ${y - 55}px) scale(1) rotate(-4deg)`, offset: 0.6 },
          { transform: `translate(${x}px, ${y - 62}px) scale(1)`, opacity: 1, offset: 0.85 },
          { transform: `translate(${x}px, ${y - 40}px) scale(.6)`, opacity: 0 },
        ],
      }), 280);
    } else if (e.t === 'pop') {
      setTimeout(() => popAt(root.querySelector(`[data-tc="${e.card}"]`), e.html, { duration: e.small ? 1000 : 1400, offsetY: -30 }), 300);
    } else if (e.t === 'run') {
      const from = cardEl || root.querySelector('.gz-center');
      flyBetween(from, root.querySelector(`[data-seat="${e.to}"]`), critter(e.kind, e.kind === 'pig' ? 'Oink oink!' : 'Baa~'), { duration: 1100, delay: 650, arc: -90, cls: 'critter-run' });
    } else if (e.t === 'pts') {
      setTimeout(() => popAt(root.querySelector(`[data-seat="${e.seat}"]`), `<span class="pts-float ${e.delta < 0 ? 'neg' : 'pos'}">${e.delta > 0 ? '+' : ''}${e.delta}</span>`, {
        duration: 1600, keyframes: (x, y) => [
          { transform: `translate(${x}px, ${y}px) scale(.6)`, opacity: 0 },
          { transform: `translate(${x}px, ${y - 20}px) scale(1.3)`, opacity: 1, offset: 0.2 },
          { transform: `translate(${x}px, ${y - 50}px) scale(1)`, opacity: 0 },
        ],
      }), 1300);
    }
  }
}

// Cheat sheet: what every scoring card is worth, with this hand's exposed cards doubled and
// a note of who has already taken each one.
function valuesHTML(pub, names) {
  const exp = new Set(pub.exposed.flat());
  const takenBy = {};
  pub.captured.forEach((cs, s) => cs.forEach((c) => { takenBy[c] = s; }));
  const fmt = (v) => (v > 0 ? '+' + v : String(v));
  const row = (c, title, base, note, expNote) => {
    const isExp = exp.has(c);
    const who = takenBy[c] != null ? `<span class="cv-taken">taken by ${esc(names[takenBy[c]])}</span>` : '';
    return `<div class="cv-row ${isExp ? 'is-exp' : ''} ${takenBy[c] != null ? 'is-taken' : ''}">
      <span class="cv-card">${cardHTML(c, { small: true })}</span>
      <span class="cv-text"><b>${title}</b><span class="muted">${note}</span>${isExp ? `<span class="cv-exp">Exposed this hand: ${expNote}</span>` : ''}${who}</span>
      <span class="cv-val ${base < 0 ? 'neg' : base > 0 ? 'pos' : ''}">${isExp && typeof base === 'number' ? fmt(base * 2) : typeof base === 'number' ? fmt(base) : base}</span>
    </div>`;
  };
  const hearts = ['AH', 'KH', 'QH', 'JH', 'TH', '9H', '8H', '7H', '6H', '5H', '4H', '3H', '2H'];
  const hv = { A: -50, K: -40, Q: -30, J: -20, T: -10, 9: -10, 8: -10, 7: -10, 6: -10, 5: -10, 4: 0, 3: 0, 2: 0 };
  const heartCells = hearts.map((c) => {
    const v = hv[rankOf(c)] * (c === 'AH' && exp.has('AH') ? 2 : 1);
    return `<div class="cv-heart ${takenBy[c] != null ? 'is-taken' : ''} ${c === 'AH' && exp.has('AH') ? 'is-exp' : ''}">${cardHTML(c, { small: true })}<b class="${v < 0 ? 'neg' : ''}">${v === 0 ? '0' : v}</b></div>`;
  }).join('');
  const pop = ui.valuesPop ? 'a-pop' : ''; // pop in once when opened, not on every update after
  ui.valuesPop = false;
  const tabs = `<div class="gz-tabs"><button class="gz-tab ${ui.showValues === 'rules' ? 'on' : ''}" data-act="tabRules">📖 Rules</button><button class="gz-tab ${ui.showValues !== 'rules' ? 'on' : ''}" data-act="tabValues">🃏 Card values</button></div>`;
  if (ui.showValues === 'rules') {
    return `<div class="modal" data-act="closeValues"><div class="modal-box wide gz-modal gz-values gz-rules ${pop}">
    ${tabs}
    <div class="rules">${RULES_HTML}</div>
    <button class="btn" data-act="closeValues">Close</button>
  </div></div>`;
  }
  return `<div class="modal" data-act="closeValues"><div class="modal-box wide gz-modal gz-values ${pop}">
    ${tabs}
    <p class="muted sm">Only these 16 cards score. Exposed cards count double. Faded cards have already been taken this hand.</p>
    <h4>Special cards</h4>
    ${row('QS', '🐷 Q♠ the Pig', -100, 'The worst card to take.', '−200')}
    ${row('JD', '🐑 J♦ the Sheep', 100, 'The only card worth plus points.', '+200')}
    ${row('TC', '🔄 10♣ the Transformer', '×2', 'Doubles all your other points this hand. If it’s the only scoring card you took, it’s +50.', 'quadruples your points instead (or +100 on its own)')}
    <h4>Hearts</h4>
    <div class="cv-hearts">${heartCells}</div>
    <p class="muted sm">All 13 hearts add up to −200. If you take <b>all 13 hearts</b> they’re worth <b>+200</b> instead.${pub.cfg.grandSlam ? ` Take <b>all 16 scoring cards</b> for <b>+${pub.cfg.grandSlam}</b>.` : ''}${exp.has('AH') ? ' A♥ is exposed this hand, so it’s −100.' : ''}</p>
    <button class="btn" data-act="closeValues">Close</button>
  </div></div>`;
}

export function render(root, ctx) {
  const { pub, priv, mySeat, send, isHost, seats } = ctx;
  const me = mySeat ?? 0;
  const names = pub.names;
  const hand = priv?.hand || [];
  const legal = new Set(priv?.legal || []);
  const expAll = new Set(pub.exposed.flat());
  ui.ctx = ctx;
  detect(pub, priv, me);
  const myTurn = pub.phase === 'play' && pub.turn === me;

  const seatBox = (s) => {
    const pos = seatPos(s, me);
    const isTurn = pub.phase === 'play' && pub.turn === s;
    const ea = fx('exp' + s, 'a-pop', 600);
    const exp = pub.exposed[s].length ? `<div class="exposed ${ea.c}" style="${ea.s}">Exposed ${pub.exposed[s].map((c) => `<b class="${c === 'JD' ? 'good' : 'bad'}">${cardLabel(c)}</b>`).join(' ')}</div>` : '';
    const waiting = pub.phase === 'expose' && !pub.exposeDone[s] ? '<span class="tag think">deciding<i>.</i><i>.</i><i>.</i></span>' : '';
    const bot = seats?.[s]?.bot ? '<span class="tag bot">BOT</span>' : '';
    const run = pub.running[s];
    const initials = names[s].replace(/bot$/i, '').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    return `<div class="gz-seat pos-${pos} ${isTurn ? 'turn' : ''}" data-seat="${s}">
      <div class="seat-top"><span class="avatar">${esc(initials)}${isTurn ? '<span class="thinking-dots"><i></i><i></i><i></i></span>' : ''}</span>
        <div class="seat-id"><div class="seat-name">${esc(names[s])}${s === me ? ' (you)' : ''}</div><div class="seat-sub">${bot}${waiting}${s !== me ? `<span class="muted">${pub.counts[s]} card${pub.counts[s] === 1 ? '' : 's'}</span>` : ''}</div></div></div>
      <div class="seat-stats"><span>Total <b>${pub.scores[s]}</b></span><span>Hand <b class="${run < 0 ? 'neg' : run > 0 ? 'pos' : ''}">${run > 0 ? '+' : ''}${run}</b></span></div>
      <div class="seat-capt">${capturedHTML(pub.captured[s], s)}</div>
      ${exp}
    </div>`;
  };

  // center
  const sweeping = !pub.trick.length && pub.lastTrick && active('sweep', 1500) && pub.phase !== 'expose';
  const shown = pub.trick.length ? pub.trick : sweeping ? pub.lastTrick.cards : [];
  const wpos = pub.lastTrick ? seatPos(pub.lastTrick.winner, me) : 'bottom';
  const center = shown.map((p) => {
    const pos = seatPos(p.seat, me);
    const [dx, dy] = DIR[pos];
    const pa = fx('play' + p.card, 'a-in', 450);
    const sw = sweeping ? fx('sweep', 'a-sweep', 600, 850) : { c: '', s: '' };
    const [wx, wy] = DIR[wpos];
    return `<div${skinAttr(pub, p.seat)} class="tslot t-${pos} ${pa.c} ${sweeping && p.seat === pub.lastTrick.winner ? 'win' : ''}" style="${pa.s}--fx:${dx}px;--fy:${dy}px">
      <div class="${sw.c}" style="${sw.s}--wx:${wx * 0.9}px;--wy:${wy * 0.9}px">${cardHTML(p.card, { cls: expAll.has(p.card) ? 'exp' : '', attrs: `data-tc="${p.card}"` })}</div></div>`;
  }).join('');
  let status = '';
  if (pub.phase === 'expose') status = pub.exposeDone[me] ? 'Waiting for the others to decide what to expose…' : 'Choose cards to expose';
  else if (pub.phase === 'play') {
    if (sweeping) status = `<b>${esc(names[pub.lastTrick.winner])}</b> takes the trick`;
    else if (myTurn) status = '<b class="gold">Your turn!</b>';
    else status = `${esc(names[pub.turn])} is thinking…`;
  }

  // hand
  const dealing = fx('deal', 'x', 1200).c;
  const handHTML = hand.map((c, i) => {
    const ok = myTurn && legal.has(c);
    const d = dealing ? fx('deal', 'a-deal', 500, i * 45) : ok ? fx('myturn', 'a-hop', 500, i * 40) : { c: '', s: '' };
    return `<div class="hand-slot ${d.c}" style="${d.s}">${cardHTML(c, { cls: `${ok ? 'playable' : myTurn ? 'dim' : ''} ${expAll.has(c) ? 'exp' : ''}`, attrs: ok ? `data-play="${c}"` : '' })}</div>`;
  }).join('');

  // modals
  let modal = '';
  if (pub.phase === 'expose' && !pub.exposeDone[me]) {
    const can = hand.filter((c) => SPECIAL.includes(c));
    const popOnce = ui.exposePopFor !== pub.handNo ? 'a-pop' : '';
    ui.exposePopFor = pub.handNo;
    modal = `<div class="modal"><div class="modal-box gz-modal ${popOnce}">
      <h3>Expose cards? (亮牌)</h3>
      <p class="muted">An exposed card counts double. You can't play it the first time its suit is led unless it's your only card in that suit.</p>
      ${can.length ? `<div class="expose-row"${skinAttr(pub, me)}>${can.map((c) => cardHTML(c, { cls: `selectable ${ui.exposeSel.has(c) ? 'sel' : ''}`, attrs: `data-exp="${c}"` })).join('')}</div>` : '<p>You have none of A♥, Q♠, J♦ or 10♣.</p>'}
      <button class="btn primary" data-act="expose">${ui.exposeSel.size ? `Expose ${ui.exposeSel.size} card${ui.exposeSel.size > 1 ? 's' : ''}` : 'Don’t expose'}</button>
    </div></div>`;
  }
  const endPhase = pub.phase === 'handEnd' || pub.phase === 'gameOver';
  if (endPhase && sweeping) { clearTimeout(ui.waitT); ui.waitT = setTimeout(() => render(root, ui.ctx), 1550); }
  if (endPhase && !sweeping && ui.resultsFor !== pub.handNo + pub.phase) { ui.resultsFor = pub.handNo + pub.phase; mark('results'); }
  if (endPhase && !sweeping) {
    const r = pub.handResult;
    const over = pub.phase === 'gameOver';
    const rows = [0, 1, 2, 3].map((s, i) => {
      const a = fx('results', 'a-slide', 500, 200 + i * 120);
      return `<tr class="${pub.winners?.includes(s) ? 'winner' : ''} ${a.c}" style="${a.s}"><td>${pub.winners?.includes(s) ? '👑 ' : ''}${esc(names[s])}</td><td class="capt">${capturedHTML(r.captured[s], -1)}</td><td class="${r.points[s] < 0 ? 'neg' : r.points[s] > 0 ? 'pos' : ''}">${r.points[s] > 0 ? '+' : ''}${r.points[s]}</td><td><b>${pub.scores[s]}</b></td></tr>`;
    }).join('');
    const m = fx('results', 'a-pop', 500);
    modal = `<div class="modal"><div class="modal-box wide gz-modal ${m.c}" style="${m.s}">
      <h3>${over ? `🏆 Game over: ${pub.winners.map((w) => esc(names[w])).join(' & ')} win${pub.winners.length > 1 ? '' : 's'}!` : `Hand ${pub.handNo} results`}</h3>
      <table class="results"><tr><th>Player</th><th>Took</th><th>Hand</th><th>Total</th></tr>${rows}</table>
      ${over ? (isHost ? '<button class="btn primary" data-act="restart">Play again</button>' : '<p class="muted">Waiting for the host to start a new game.</p>') : '<button class="btn primary" data-act="next">Deal next hand</button>'}
      <button class="btn ghost" data-peek="1">👀 See the table</button>
    </div></div>`;
  }
  if (ui.showScores) {
    const rows = pub.history.map((h, i) => `<tr><td>${i + 1}</td>${h.map((p) => `<td class="${p < 0 ? 'neg' : p > 0 ? 'pos' : ''}">${p}</td>`).join('')}</tr>`).join('');
    modal = `<div class="modal" data-act="closeScores"><div class="modal-box wide gz-modal">
      <h3>Score sheet</h3>
      <table class="results"><tr><th>#</th>${names.map((n) => `<th>${esc(n)}</th>`).join('')}</tr>${rows || '<tr><td colspan="5" class="muted">No hands finished yet</td></tr>'}
      <tr class="total"><td>Total</td>${pub.scores.map((s) => `<td>${s}</td>`).join('')}</tr></table>
      <button class="btn" data-act="closeScores">Close</button></div></div>`;
  }

  if (ui.showValues) modal = valuesHTML(pub, names);

  if (!root.querySelector('.gz-body')) {
    root.innerHTML = '<div class="gz gz2"><div class="gz-body"></div><div class="gz-modal-host"></div></div>';
  }
  root.querySelector('.gz-body').innerHTML = `
    <div class="gz-bar"><span>Hand ${pub.handNo} · game ends at ${pub.cfg.target}</span><span class="gz-bar-btns"><button class="btn sm" data-act="rules">📖 Rules</button><button class="btn sm" data-act="values">🃏 Values</button><button class="btn sm" data-act="scores">📊 Scores</button></span></div>
    <div class="gz-table">
      ${[0, 1, 2, 3].filter((s) => s !== me).map(seatBox).join('')}
      <div class="gz-center"><div class="felt-oval"></div>${center}</div>
    </div>
    <div class="gz-status">${status}</div>
    ${seatBox(me)}
    <div class="hand ${myTurn ? 'my-turn' : ''}"${skinAttr(pub, me)}>${handHTML}</div>`;
  // Only touch the pop-up when it actually changes, so it doesn't flash or swallow taps
  // while the bots are moving in the background.
  const host = root.querySelector('.gz-modal-host');
  if (host._html !== modal) { host.innerHTML = modal; host._html = modal; }
  runQueue(root);
  applyHandHide(root, 'gongzhu', '.hand', '.card');

  root.onclick = (e) => {
    const t = e.target.closest('[data-play],[data-exp],[data-act]');
    if (!t) return;
    if (t.dataset.play) {
      if (ui.playing) return;
      ui.playing = true;
      t.classList.add('a-lift');
      setTimeout(() => { ui.playing = false; send({ type: 'play', card: t.dataset.play }); }, 160);
    } else if (t.dataset.exp) {
      const c = t.dataset.exp;
      ui.exposeSel.has(c) ? ui.exposeSel.delete(c) : ui.exposeSel.add(c);
      render(root, ctx);
    } else {
      const a = t.dataset.act;
      if (a === 'expose') { send({ type: 'expose', cards: [...ui.exposeSel] }); ui.exposeSel = new Set(); }
      else if (a === 'next') send({ type: 'next' });
      else if (a === 'restart') send({ type: 'restart' });
      else if (a === 'scores') { ui.showScores = true; render(root, ctx); }
      else if (a === 'values') { ui.showValues = 'values'; ui.valuesPop = true; render(root, ctx); }
      else if (a === 'rules') { ui.showValues = 'rules'; ui.valuesPop = true; render(root, ctx); }
      else if (a === 'tabRules') { ui.showValues = 'rules'; render(root, ctx); }
      else if (a === 'tabValues') { ui.showValues = 'values'; render(root, ctx); }
      else if (a === 'closeValues' && (t.tagName === 'BUTTON' || e.target === t)) { ui.showValues = false; render(root, ctx); }
      else if (a === 'closeScores' && (t.tagName === 'BUTTON' || e.target === t)) { ui.showScores = false; render(root, ctx); }
    }
  };
}
