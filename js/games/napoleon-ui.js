// Napoleon UI — French-empire table: navy velvet, gold trim, a bicorne hat for Napoleon,
// a medal for the adjutant, and little golden bees (Napoleon's emblem).
import { suitOf, rankOf, cardHTML, cardLabel, esc, SUIT_SYM, skinAttr } from '../cards.js';
import { fx, mark, active, flyBetween, popAt } from '../fx.js';
import { applyHandHide } from '../handhide.js';
import { RULES_HTML, bidLabel, beats, rightJack, leftJack, isScoring, sortCards } from './napoleon.js';

export const HAT = `<svg class="np-hat" viewBox="0 0 64 34" aria-hidden="true"><path d="M3 29 C14 6 50 6 61 29 C46 22 18 22 3 29Z" fill="#1c2340" stroke="#e8c15a" stroke-width="2.4" stroke-linejoin="round"/><circle cx="32" cy="17" r="5.4" fill="#2f5fbf"/><circle cx="32" cy="17" r="3.6" fill="#fff"/><circle cx="32" cy="17" r="1.8" fill="#d8343f"/></svg>`;
export const BEE = `<svg class="np-bee" viewBox="0 0 40 32" aria-hidden="true"><ellipse cx="14" cy="8" rx="8" ry="6" fill="#fffbe8" opacity=".9" stroke="#e8c15a" stroke-width="1.2"/><ellipse cx="25" cy="8" rx="8" ry="6" fill="#fffbe8" opacity=".9" stroke="#e8c15a" stroke-width="1.2"/><ellipse cx="20" cy="20" rx="12" ry="9" fill="#f6c63b" stroke="#a87a14" stroke-width="1.4"/><path d="M15 12 v16 M21 11 v18 M27 13 v14" stroke="#3a2a10" stroke-width="2.6"/><circle cx="31" cy="18" r="1.6" fill="#3a2a10"/><circle cx="12" cy="24" r="2" fill="#ff9fb0" opacity=".6"/></svg>`;
const MEDAL = '🎖️';

let ui = { prev: null, queue: [], bidN: null, bidS: null, callS: 'S', callR: 'A', disc: new Set(), sheet: null, sheetPop: false };

// Where the other players sit, going clockwise from my left.
const LAYOUT = { 3: ['left', 'top', 'right'], 4: ['left', 'tl', 'tr', 'right'], 5: ['left', 'tl', 'top', 'tr', 'right'] };
const OFF = { bottom: [0, 58], left: [-84, 0], tl: [-52, -46], top: [0, -60], tr: [52, -46], right: [84, 0] };
function posOf(seat, me, n) {
  if (seat === me) return 'bottom';
  return LAYOUT[n - 1][(seat - me + n) % n - 1];
}
const initials = (s) => s.replace(/bot$/i, '').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const ptsOf = (cards) => cards.filter(isScoring).length;
const suitTxt = (s) => (s === 'N' ? 'No Trump' : `${SUIT_SYM[s]}`);
const red = (s) => s === 'H' || s === 'D';

function specialsActive(pub, trickNo) {
  const ft = pub.cfg.firstTrick;
  return { mighty: trickNo > 1 || ft !== 'none', jacks: trickNo > 1 || ft === 'all' };
}

// The order of power once trumps are known — always on screen so nobody has to remember it.
function ladderHTML(pub) {
  if (!pub.trump) return '';
  const t = pub.trump;
  const bits = [`<span class="lad gold">👑 ${cardHTML('AS', { small: true })}<em>Mighty</em></span>`];
  if (pub.cfg.yoromeki) bits.unshift(`<span class="lad pink">💃 ${cardHTML('QH', { small: true })}<em>beats Mighty</em></span>`);
  if (t !== 'N') {
    bits.push(`<span class="lad">⚔️ ${cardHTML(rightJack(t), { small: true })}<em>Right J</em></span>`);
    bits.push(`<span class="lad">🗡 ${cardHTML(leftJack(t), { small: true })}<em>Left J</em></span>`);
  }
  if (pub.cfg.joker) bits.push(`<span class="lad">🃏<em>Joker if led</em></span>`);
  bits.push('<span class="lad">✌️<em>Same two</em></span>');
  if (t !== 'N') bits.push(`<span class="lad ${red(t) ? 'redtxt' : ''}">${SUIT_SYM[t]}<em>Trumps</em></span>`);
  const first = pub.phase === 'play' && pub.trickNo === 1 && pub.cfg.firstTrick !== 'all';
  return `<div class="np-ladder">${bits.join('<i class="gt">›</i>')}${first ? `<span class="np-first">1st trick: ${pub.cfg.firstTrick === 'mighty' ? 'only the Mighty is special' : 'no trumps or specials'}</span>` : ''}</div>`;
}

function detect(pub, priv, me) {
  const P = ui.prev;
  const vis = pub.trick.length ? pub.trick : pub.lastTrick ? pub.lastTrick.cards : [];
  const visKey = vis.map((t) => t.card).join(',');
  const lastKey = pub.lastTrick ? pub.handNo + ':' + pub.lastTrick.trickNo : '';
  if (P) {
    if (pub.handNo !== P.handNo || pub.redeals !== P.redeals) { mark('deal'); ui.disc = new Set(); ui.bidN = null; ui.bidS = null; }
    if (visKey !== P.visKey && pub.trick.length) {
      const prevSet = new Set(P.visCards);
      const sp = specialsActive(pub, pub.trickNo);
      pub.trick.forEach((t) => {
        if (prevSet.has(t.card)) return;
        mark('play' + t.card);
        if (t.card === 'AS' && sp.mighty) ui.queue.push({ t: 'pop', card: t.card, html: '<span class="np-pop gold">👑 Mighty!</span>' });
        else if (t.card === rightJack(pub.trump) && sp.jacks) ui.queue.push({ t: 'pop', card: t.card, html: '<span class="np-pop">⚔️ Right jack!</span>' });
        else if (t.card === leftJack(pub.trump) && sp.jacks) ui.queue.push({ t: 'pop', card: t.card, html: '<span class="np-pop">🗡 Left jack!</span>' });
        else if (t.card === 'QH' && pub.cfg.yoromeki && pub.trick.some((x) => x.card === 'AS')) ui.queue.push({ t: 'pop', card: t.card, html: '<span class="np-pop pink">💃 Yoromeki!</span>' });
        else if (t.card === 'XR' && pub.trick[0].card === 'XR') ui.queue.push({ t: 'pop', card: t.card, html: '<span class="np-pop">🃏 Trump hunt!</span>' });
      });
    }
    if (pub.revealed && !P.revealed && pub.phase === 'play') {
      ui.queue.push({ t: 'reveal', seat: pub.alone ? pub.napoleon : pub.adjutant, alone: pub.alone });
      mark('reveal');
    }
    if (pub.napoleon != null && P.napoleon == null) { ui.queue.push({ t: 'crown', seat: pub.napoleon }); mark('crown'); }
    if (!pub.trick.length && pub.lastTrick && lastKey !== P.lastKey) {
      mark('sweep');
      const p = ptsOf(pub.lastTrick.cards.map((t) => t.card));
      if (p) ui.queue.push({ t: 'pts', seat: pub.lastTrick.winner, p });
      const why = { mighty: '👑 Mighty takes it', right: '⚔️ Right jack takes it', left: '🗡 Left jack takes it', two: '✌️ Same two!', yoromeki: '💃 Yoromeki beats the Mighty!', joker: '🃏 Joker takes it' }[pub.lastTrick.why];
      if (why) ui.queue.push({ t: 'why', seat: pub.lastTrick.winner, html: why });
    }
    if (pub.phase === 'play' && pub.turn === me && (P.turn !== me || P.phase !== 'play')) mark('myturn');
    if (pub.phase === 'discard' && P.phase !== 'discard') mark('blind');
  } else mark('deal');
  ui.prev = { visKey, visCards: vis.map((t) => t.card), lastKey, handNo: pub.handNo, redeals: pub.redeals, turn: pub.turn, phase: pub.phase, revealed: pub.revealed, napoleon: pub.napoleon };
}

function runQueue(root, pub) {
  const q = ui.queue;
  ui.queue = [];
  for (const e of q) {
    if (e.t === 'pop') setTimeout(() => popAt(root.querySelector(`[data-tc="${e.card}"]`), e.html, { duration: 1500, offsetY: -46 }), 250);
    else if (e.t === 'reveal') {
      const name = esc(pub.names[e.seat]);
      setTimeout(() => popAt(root.querySelector('.np-center'), e.alone
        ? `<div class="np-banner">${HAT}<b>${name} is playing alone!</b><span>No adjutant this hand</span></div>`
        : `<div class="np-banner"><span class="big">${MEDAL}</span><b>${name} is the adjutant!</b><span>Napoleon's secret partner is revealed</span></div>`, {
        duration: 2600, keyframes: (x, y) => [
          { transform: `translate(${x}px, ${y + 30}px) scale(.4) rotate(-8deg)`, opacity: 0 },
          { transform: `translate(${x}px, ${y}px) scale(1.12) rotate(2deg)`, opacity: 1, offset: 0.15 },
          { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1, offset: 0.85 },
          { transform: `translate(${x}px, ${y - 30}px) scale(.9)`, opacity: 0 },
        ],
      }), 350);
    } else if (e.t === 'crown') {
      flyBetween(root.querySelector('.np-center'), root.querySelector(`[data-seat="${e.seat}"] .np-av`), `<span class="np-flyhat">${HAT}</span>`, { duration: 1000, arc: -80 });
    } else if (e.t === 'pts') {
      setTimeout(() => popAt(root.querySelector(`[data-seat="${e.seat}"]`), `<span class="pts-float pos">+${e.p}</span>`, { duration: 1500, offsetY: -24 }), 900);
    } else if (e.t === 'why') {
      setTimeout(() => popAt(root.querySelector('.np-center'), `<span class="np-pop">${e.html}</span>`, { duration: 1500 }), 150);
    }
  }
}

function seatHTML(pub, priv, s, me, seats) {
  const n = pub.n;
  const pos = posOf(s, me, n);
  const turn = ['bid', 'call', 'discard', 'play'].includes(pub.phase) && pub.turn === s;
  const isNap = pub.napoleon === s;
  const isAdj = pub.adjutant === s || (s === me && priv?.amAdjutant);
  const secretAdj = s === me && priv?.amAdjutant && !pub.revealed;
  const b = pub.bids?.[s];
  const bubble = pub.phase === 'bid' && b ? `<span class="np-bubble ${b === 'pass' ? 'pass' : ''} ${fx('bid' + s + JSON.stringify(b), 'a-pop', 500).c}">${b === 'pass' ? 'Pass' : bidLabel(b)}</span>` : '';
  const p = ptsOf(pub.captured[s] || []);
  const bot = seats?.[s]?.bot ? '<span class="tag bot">BOT</span>' : '';
  const dealer = pub.dealer === s ? '<span class="np-dealer" title="Dealer">D</span>' : '';
  const hatA = fx('crown', 'a-pop', 700, 900);
  return `<div class="np-seat p-${pos} ${turn ? 'turn' : ''} ${isNap ? 'nap' : ''} ${isAdj && (pub.revealed || s === me) ? 'adj' : ''}" data-seat="${s}">
    <div class="np-av">${isNap ? `<span class="np-crownhat ${hatA.c}" style="${hatA.s}">${HAT}</span>` : ''}${esc(initials(pub.names[s]))}${isAdj && (pub.revealed || s === me) ? `<span class="np-medal">${MEDAL}</span>` : ''}${turn ? '<span class="thinking-dots"><i></i><i></i><i></i></span>' : ''}</div>
    <div class="np-name">${esc(pub.names[s])}${s === me ? ' (you)' : ''}</div>
    <div class="np-sub">${bot}${dealer}${s !== me ? `<span>${pub.counts[s]}🂠</span>` : ''}<span class="np-pts" title="Scoring cards taken">★${p}</span></div>
    ${secretAdj ? '<div class="np-secret">🤫 You\'re the secret adjutant</div>' : ''}
    ${bubble}
  </div>`;
}

function centerHTML(pub, me) {
  const sweeping = !pub.trick.length && pub.lastTrick && active('sweep', 1500) && pub.phase !== 'bid';
  const shown = pub.trick.length ? pub.trick : sweeping ? pub.lastTrick.cards : [];
  const wpos = pub.lastTrick ? posOf(pub.lastTrick.winner, me, pub.n) : 'bottom';
  const cards = shown.map((t, i) => {
    const pos = posOf(t.seat, me, pub.n);
    const [dx, dy] = OFF[pos];
    const pa = fx('play' + t.card, 'a-in', 450);
    const sw = sweeping ? fx('sweep', 'a-sweep', 600, 850) : { c: '', s: '' };
    const [wx, wy] = OFF[wpos];
    const win = sweeping && t.seat === pub.lastTrick.winner;
    return `<div${skinAttr(pub, t.seat)} class="np-tslot ${pa.c} ${win ? 'win' : ''}" style="${pa.s}--x:${dx}px;--y:${dy}px;--fx:${dx * 1.6}px;--fy:${dy * 1.6}px;z-index:${i + 1}">
      <div class="${sw.c}" style="${sw.s}--wx:${wx * 1.4}px;--wy:${wy * 1.4}px">${cardHTML(t.card, { attrs: `data-tc="${t.card}"`, cls: t.card === pub.called && pub.revealed ? 'np-called' : '' })}</div></div>`;
  }).join('');
  let mid = '';
  if (pub.phase === 'bid') mid = `<div class="np-mid">${pub.high ? `<span class="muted sm">Highest bid</span><b class="np-bigbid ${pub.high.s && red(pub.high.s) ? 'redtxt' : ''}">${bidLabel(pub.high)}</b><span class="muted sm">${esc(pub.names[pub.high.seat])}</span>` : '<span class="muted">Bidding…</span>'}</div>`;
  else if (pub.phase === 'call' || pub.phase === 'discard') mid = `<div class="np-mid">${HAT}<span class="muted sm">${esc(pub.names[pub.napoleon])} is ${pub.phase === 'call' ? 'calling a partner' : 'taking the blind'}…</span></div>`;
  return `<div class="np-center"><div class="np-oval"><span class="np-bee-deco b1">${BEE}</span><span class="np-bee-deco b2">${BEE}</span></div>${mid}${cards}</div>`;
}

function contractHTML(pub) {
  if (!pub.bid) return '';
  const team = [pub.napoleon, pub.adjutant].filter((x) => x != null);
  const got = team.reduce((s, i) => s + ptsOf(pub.captured[i]), 0);
  const oppPts = pub.captured.reduce((s, c, i) => s + (team.includes(i) ? 0 : ptsOf(c)), 0) + (pub.oppDiscard?.length || 0);
  const stopAt = 21 - pub.bid.n;
  const called = pub.called ? `<span class="np-callchip">calls ${cardHTML(pub.called, { small: true })}</span>` : '';
  return `<div class="np-contract">
    <span class="np-chip nap">${HAT}<b>${esc(pub.names[pub.napoleon])}</b> bid <b class="${red(pub.trump) ? 'redtxt' : ''}">${bidLabel(pub.bid)}</b></span>${called}
    ${pub.phase === 'play' ? `<span class="np-race"><span class="np-chip">${got >= pub.bid.n ? '✅ ' : ''}Napoleon's team <b>${got}</b>/${pub.bid.n}${pub.revealed || pub.alone ? '' : ' <em>(+ hidden partner)</em>'}</span><span class="np-chip">${oppPts >= stopAt ? `🛑 Others stopped them! <b>${oppPts}</b>` : `Others <b>${oppPts}</b>/${stopAt} to stop them`}</span></span>` : ''}
  </div>`;
}

function bidPanel(pub, me) {
  // lowest number that can still beat the current bid (with some suit)
  const suitsAll = pub.cfg.noTrump ? ['C', 'D', 'H', 'S', 'N'] : ['C', 'D', 'H', 'S'];
  let min = pub.high ? pub.high.n : pub.cfg.minBid;
  if (pub.high && !suitsAll.some((s) => beats({ n: min, s }, pub.high))) min += 1;
  if (min > 20) return `<div class="np-panel"><div class="np-ptitle">Nobody can bid higher than ${bidLabel(pub.high)}.</div><div class="np-btns"><button class="btn primary" data-act="pass">Pass</button></div></div>`;
  if (ui.bidN == null || ui.bidN < min) ui.bidN = min;
  const suits = pub.cfg.noTrump ? ['C', 'D', 'H', 'S', 'N'] : ['C', 'D', 'H', 'S'];
  if (ui.bidS && !beats({ n: ui.bidN, s: ui.bidS }, pub.high)) ui.bidS = null;
  const nums = [];
  for (let n = min; n <= 20; n++) nums.push(`<button class="np-num ${ui.bidN === n ? 'on' : ''}" data-bidn="${n}">${n}</button>`);
  const sb = suits.map((s) => {
    const ok = beats({ n: ui.bidN, s }, pub.high);
    return `<button class="np-suit ${red(s) ? 'redtxt' : ''} ${ui.bidS === s ? 'on' : ''}" data-bids="${s}" ${ok ? '' : 'disabled'}>${s === 'N' ? 'NT' : SUIT_SYM[s]}</button>`;
  }).join('');
  const can = ui.bidS && beats({ n: ui.bidN, s: ui.bidS }, pub.high);
  return `<div class="np-panel">
    <div class="np-ptitle">Your bid — how many scoring cards your team will take, and trumps</div>
    <div class="np-nums">${nums.join('')}</div>
    <div class="np-suits">${sb}</div>
    <div class="np-btns"><button class="btn primary" data-act="bid" ${can ? '' : 'disabled'}>${can ? `Bid ${bidLabel({ n: ui.bidN, s: ui.bidS })}` : 'Pick a suit'}</button><button class="btn ghost" data-act="pass">Pass</button></div>
  </div>`;
}

function callPanel(pub, priv) {
  const t = pub.trump;
  const hand = new Set(priv?.hand || []);
  const seen = new Set();
  const quick = [['AS', '👑 Mighty'], [rightJack(t), '⚔️ Right jack'], [leftJack(t), '🗡 Left jack'], [t !== 'N' ? 'A' + t : null, 'Trump ace'], [t !== 'N' ? 'K' + t : null, 'Trump king']]
    .filter((x) => x[0] && !seen.has(x[0]) && seen.add(x[0]));
  // start on the strongest card you don't hold yourself
  if (ui.callFor !== pub.handNo) {
    ui.callFor = pub.handNo;
    const first = quick.find(([c]) => !hand.has(c)) || quick[0];
    ui.callS = first[0][1]; ui.callR = first[0][0];
  }
  const pick = ui.callS === 'X' ? 'XR' : ui.callR + ui.callS;
  const suits = ['S', 'H', 'C', 'D'].concat(pub.cfg.joker ? ['X'] : []);
  return `<div class="np-panel">
    <div class="np-ptitle">${HAT} You're Napoleon! Call your secret partner by naming a card</div>
    <div class="np-quick">${quick.map(([c, l]) => `<button class="np-q ${pick === c ? 'on' : ''}" data-callc="${c}">${cardHTML(c, { small: true })}<span>${l}</span></button>`).join('')}</div>
    <div class="np-suits">${suits.map((s) => `<button class="np-suit ${red(s) ? 'redtxt' : ''} ${ui.callS === s ? 'on' : ''}" data-calls="${s}">${s === 'X' ? '🃏' : SUIT_SYM[s]}</button>`).join('')}</div>
    ${ui.callS === 'X' ? '' : `<div class="np-nums">${['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'].map((r) => `<button class="np-num ${ui.callR === r ? 'on' : ''}" data-callr="${r}">${r === 'T' ? '10' : r}</button>`).join('')}</div>`}
    ${hand.has(pick) ? '<p class="np-warn">You hold this card yourself, so you\'d play alone (±4 chips).</p>' : ''}
    <div class="np-btns"><button class="btn primary" data-act="call">Call ${cardLabel(pick)}</button></div>
    <p class="muted sm">The blind (${pub.blindSize} cards) comes to you next. If the card you call is in it, you'll play alone.</p>
  </div>`;
}

function discardPanel(pub, priv) {
  const k = pub.blindSize;
  return `<div class="np-panel">
    <div class="np-ptitle">Put down ${k} cards (new cards from the blind are marked ✨). Scoring cards you put down go to the other team.</div>
    <div class="np-btns"><button class="btn primary" data-act="discard" ${ui.disc.size === k ? '' : 'disabled'}>Put down ${ui.disc.size}/${k}</button>${ui.disc.size ? '<button class="btn ghost" data-act="clearDisc">Clear</button>' : ''}</div>
  </div>`;
}

function resultsHTML(pub, isHost) {
  const r = pub.handResult;
  const over = pub.phase === 'gameOver';
  const names = pub.names;
  const pop = fx('results', 'a-pop', 500);
  const rows = names.map((nm, i) => {
    const role = i === r.napoleon ? HAT : i === r.adjutant ? MEDAL : '';
    const d = r.delta[i];
    const a = fx('results', 'a-slide', 500, 200 + i * 100);
    return `<tr class="${a.c} ${pub.winners?.includes(i) ? 'winner' : ''}" style="${a.s}"><td class="np-role">${role}</td><td>${pub.winners?.includes(i) ? '🏆 ' : ''}${esc(nm)}</td><td>★${r.pts[i]}</td><td class="${d > 0 ? 'pos' : d < 0 ? 'neg' : ''}">${d > 0 ? '+' : ''}${d}</td><td><b>${pub.scores[i]}</b></td></tr>`;
  }).join('');
  const head = r.made ? `🎉 Napoleon's team made it! (${r.got}/${r.bid.n})` : r.siberia ? `🥶 Siberia! They took all 20 on a ${r.bid.n} bid` : `💥 Napoleon fell short (${r.got}/${r.bid.n})`;
  const partner = r.alone ? `${esc(names[r.napoleon])} played alone (called ${cardLabel(r.called)}${r.blind.includes(r.called) ? ', which was in the blind' : ''}).` : `${esc(names[r.adjutant])} was the adjutant (held ${cardLabel(r.called)}).`;
  return `<div class="modal"><div class="modal-box wide np-modal ${pop.c}" style="${pop.s}">
    <h3>${over ? `🏆 Game over: ${pub.winners.map((w) => esc(names[w])).join(' & ')} win${pub.winners.length > 1 ? '' : 's'}!` : head}</h3>
    ${over ? `<p>${head}</p>` : ''}
    <p class="muted">${partner} Bid ${bidLabel(r.bid)}.${r.oppDiscard.length ? ` ${r.oppDiscard.length} scoring card${r.oppDiscard.length > 1 ? 's' : ''} from the blind went to the others.` : ''}</p>
    <table class="results"><tr><th></th><th>Player</th><th>Took</th><th>Hand</th><th>Total</th></tr>${rows}</table>
    ${over ? (isHost ? '<button class="btn primary" data-act="restart">Play again</button>' : '<p class="muted">Waiting for the host to start a new game.</p>') : '<button class="btn primary" data-act="next">Deal next hand</button>'}
    <button class="btn ghost" data-peek="1">👀 See the table</button>
  </div></div>`;
}

function sheetHTML(pub) {
  const pop = ui.sheetPop ? 'a-pop' : '';
  ui.sheetPop = false;
  const tabs = `<div class="gz-tabs"><button class="gz-tab ${ui.sheet === 'rules' ? 'on' : ''}" data-act="tabRules">📖 Rules</button><button class="gz-tab ${ui.sheet === 'scores' ? 'on' : ''}" data-act="tabScores">📊 Scores</button></div>`;
  let body;
  if (ui.sheet === 'rules') body = `<div class="rules">${RULES_HTML}</div>`;
  else {
    const rows = pub.history.map((h, i) => `<tr><td>${i + 1}</td>${h.map((p) => `<td class="${p < 0 ? 'neg' : p > 0 ? 'pos' : ''}">${p > 0 ? '+' : ''}${p}</td>`).join('')}</tr>`).join('');
    body = `<div class="np-scroll"><table class="results"><tr><th>#</th>${pub.names.map((n) => `<th>${esc(initials(n))}</th>`).join('')}</tr>${rows || `<tr><td colspan="${pub.n + 1}" class="muted">No hands finished yet</td></tr>`}
      <tr class="total"><td>Total</td>${pub.scores.map((s) => `<td>${s}</td>`).join('')}</tr></table></div>
      <p class="muted sm">${pub.names.map((n) => `${esc(initials(n))} = ${esc(n)}`).join(' · ')}</p>`;
  }
  return `<div class="modal" data-act="closeSheet"><div class="modal-box wide np-modal np-sheet ${pop}">${tabs}${body}<button class="btn" data-act="closeSheet">Close</button></div></div>`;
}

// Overlap the cards just enough that the whole hand fits on screen (12+ cards when picking up the blind).
function fitHand(h) {
  if (!h) return;
  const slots = h.querySelectorAll('.hand-slot');
  if (slots.length < 2) return;
  const cw = slots[0].offsetWidth;
  const avail = h.clientWidth - 16;
  const step = Math.min(cw - 22, (avail - cw) / (slots.length - 1));
  h.style.setProperty('--ml', `${Math.round(step - cw)}px`);
}

export function render(root, ctx) {
  const { pub, priv, mySeat, send, isHost, seats } = ctx;
  const me = mySeat ?? 0;
  const n = pub.n;
  detect(pub, priv, me);
  const myTurn = pub.turn === me;
  const legal = new Set(priv?.legal || []);
  const blind = new Set(priv?.blind || []);

  // status line
  let status = '';
  const who = (s) => (s === me ? 'You' : esc(pub.names[s]));
  if (pub.phase === 'bid') status = myTurn ? '<b class="gold">Your turn to bid!</b>' : `${who(pub.turn)} is deciding…`;
  else if (pub.phase === 'call') status = myTurn ? '<b class="gold">Call your partner</b>' : `${who(pub.napoleon)} is choosing a secret partner…`;
  else if (pub.phase === 'discard') status = myTurn ? '<b class="gold">Pick up the blind and put down cards</b>' : `${who(pub.napoleon)} is looking at the blind…`;
  else if (pub.phase === 'play') {
    const sw = !pub.trick.length && pub.lastTrick && active('sweep', 1500);
    if (sw) status = `<b>${who(pub.lastTrick.winner)}</b> ${pub.lastTrick.winner === me ? 'take' : 'takes'} the trick`;
    else status = myTurn ? `<b class="gold">Your ${pub.trick.length ? 'turn' : 'lead'}!</b>` : `${who(pub.turn)} is thinking…`;
    status += ` <span class="muted sm">· trick ${Math.min(pub.trickNo, 99)}</span>`;
  }
  if (pub.redeals && pub.phase === 'bid' && Date.now() - pub.lastRedeal < 5000) status = '🔄 Everyone passed, so the cards were redealt. ' + status;

  // panel
  let panel = '';
  if (myTurn && pub.phase === 'bid') panel = bidPanel(pub, me);
  else if (myTurn && pub.phase === 'call') panel = callPanel(pub, priv);
  else if (myTurn && pub.phase === 'discard') panel = discardPanel(pub, priv);

  // hand
  const hand = priv?.hand ? sortCards(priv.hand, pub.trump) : [];
  const dealing = fx('deal', 'x', 1400).c;
  const discarding = pub.phase === 'discard' && myTurn;
  const handHTML = hand.map((c, i) => {
    const ok = pub.phase === 'play' && myTurn && legal.has(c);
    const d = dealing ? fx('deal', 'a-deal', 500, i * 40) : ok ? fx('myturn', 'a-hop', 500, i * 35) : (discarding && blind.has(c)) ? fx('blind', 'a-pop', 500, 200) : { c: '', s: '' };
    const special = c === 'AS' ? 'np-mighty' : (c === rightJack(pub.trump) || c === leftJack(pub.trump)) ? 'np-jack' : '';
    const cls = [ok ? 'playable' : pub.phase === 'play' && myTurn ? 'dim' : '', discarding ? 'selectable' : '', discarding && ui.disc.has(c) ? 'sel' : '', special].join(' ');
    const attrs = ok ? `data-play="${c}"` : discarding ? `data-disc="${c}"` : '';
    return `<div class="hand-slot ${d.c} ${discarding && blind.has(c) ? 'np-new' : ''}" style="${d.s}">${cardHTML(c, { cls, attrs })}</div>`;
  }).join('');

  // modals
  let modal = '';
  const endPhase = pub.phase === 'handEnd' || pub.phase === 'gameOver';
  const sweeping = !pub.trick.length && pub.lastTrick && active('sweep', 1500);
  if (endPhase && sweeping) { clearTimeout(ui.waitT); ui.waitT = setTimeout(() => render(root, ui.ctx), 1550); }
  if (endPhase && !sweeping) {
    if (ui.resultsFor !== pub.handNo + pub.phase) { ui.resultsFor = pub.handNo + pub.phase; mark('results'); }
    modal = resultsHTML(pub, isHost);
  }
  if (ui.sheet) modal = sheetHTML(pub);
  ui.ctx = ctx;

  if (!root.querySelector('.np-body')) root.innerHTML = '<div class="np"><div class="np-body"></div><div class="np-modal-host"></div></div>';
  const others = Array.from({ length: n }, (_, i) => i).filter((s) => s !== me);
  root.querySelector('.np-body').innerHTML = `
    <div class="np-bar"><span>Hand ${pub.handNo}/${pub.cfg.hands}</span><span class="gz-bar-btns"><button class="btn sm" data-act="rules">📖 Rules</button><button class="btn sm" data-act="scores">📊 Scores</button></span></div>
    ${contractHTML(pub)}
    ${ladderHTML(pub)}
    <div class="np-table n${n}">
      ${others.map((s) => seatHTML(pub, priv, s, me, seats)).join('')}
      ${centerHTML(pub, me)}
    </div>
    <div class="np-status">${status}</div>
    ${panel}
    ${seatHTML(pub, priv, me, me, seats)}
    <div class="hand np-hand ${myTurn && pub.phase === 'play' ? 'my-turn' : ''}"${skinAttr(pub, me)}>${handHTML}</div>`;
  const host = root.querySelector('.np-modal-host');
  if (host._html !== modal) { host.innerHTML = modal; host._html = modal; }
  fitHand(root.querySelector('.np-hand'));
  runQueue(root, pub);
  applyHandHide(root, 'napoleon', '.np-hand', '.card');

  root.onclick = (e) => {
    const t = e.target.closest('[data-play],[data-disc],[data-act],[data-bidn],[data-bids],[data-callc],[data-calls],[data-callr]');
    if (!t) return;
    const d = t.dataset;
    if (d.play) {
      if (ui.playing) return;
      ui.playing = true;
      t.classList.add('a-lift');
      setTimeout(() => { ui.playing = false; send({ type: 'play', card: d.play }); }, 150);
      return;
    }
    if (d.disc) { ui.disc.has(d.disc) ? ui.disc.delete(d.disc) : ui.disc.add(d.disc); if (ui.disc.size > pub.blindSize) ui.disc.delete([...ui.disc][0]); return render(root, ctx); }
    if (d.bidn) { ui.bidN = +d.bidn; return render(root, ctx); }
    if (d.bids) { ui.bidS = d.bids; return render(root, ctx); }
    if (d.callc) { const c = d.callc; if (c === 'XR') ui.callS = 'X'; else { ui.callS = c[1]; ui.callR = c[0]; } return render(root, ctx); }
    if (d.calls) { ui.callS = d.calls; return render(root, ctx); }
    if (d.callr) { ui.callR = d.callr; return render(root, ctx); }
    const a = d.act;
    if (a === 'bid' && ui.bidS) { send({ type: 'bid', n: ui.bidN, s: ui.bidS }); ui.bidS = null; }
    else if (a === 'pass') send({ type: 'pass' });
    else if (a === 'call') send({ type: 'call', card: ui.callS === 'X' ? 'XR' : ui.callR + ui.callS });
    else if (a === 'discard' && ui.disc.size === pub.blindSize) { send({ type: 'discard', cards: [...ui.disc] }); ui.disc = new Set(); }
    else if (a === 'clearDisc') { ui.disc = new Set(); render(root, ctx); }
    else if (a === 'next') send({ type: 'next' });
    else if (a === 'restart') send({ type: 'restart' });
    else if (a === 'rules' || a === 'scores') { ui.sheet = a; ui.sheetPop = true; render(root, ctx); }
    else if (a === 'tabRules') { ui.sheet = 'rules'; render(root, ctx); }
    else if (a === 'tabScores') { ui.sheet = 'scores'; render(root, ctx); }
    else if (a === 'closeSheet' && (t.tagName === 'BUTTON' || e.target === t)) { ui.sheet = null; render(root, ctx); }
  };
}
