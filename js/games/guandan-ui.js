// Guandan UI — 掼蛋 means "throw eggs", so: egg players, a nest for a table,
// bombs that crack eggs, and players who hatch into chicks when they go out.
import { esc, skinAttr } from '../cards.js';
import { fx, mark, active, flyBetween, popAt } from '../fx.js';
import { applyHandHide } from '../handhide.js';

const GD = () => globalThis.GD;
const RK = (r) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r] || String(r));
const SY = { S: '♠', H: '♥', C: '♣', D: '♦' };
const NAMES = { 1: 'Single', 2: 'Pair', 3: 'Triple', fh: 'Full house', st: 'Straight', tube: 'Tube', plate: 'Plate', bomb: 'Bomb', sf: 'Straight flush', kb: 'Joker bomb' };
const PLACE = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const MEDAL = ['🥇', '🥈', '🥉'];
const TEAM = ['Team Yolk', 'Team Robin', 'Team Mint', 'Team Plum'];
const TEAM_EMOJI = ['🟡', '🔵', '🟢', '🟣'];
const EGG = [ // fill, speckle, outline per team
  ['#fff3c4', '#f4b942', '#e9b949'],
  ['#c9f0f7', '#5fb7cc', '#7fc8d8'],
  ['#d3f5d8', '#5cbf73', '#7fcf8f'],
  ['#ead8f7', '#a66fd0', '#b98ad9'],
];

let ui = { sel: new Set(), groups: {}, bySuit: false, prePass: false, prePlay: null, msg: '', queue: [], rects: {}, prev: null, autoSent: null, cdKey: null, cdStart: 0 };

// ---------- art (all original) ----------
function eggSVG(team, face = 'happy', cls = '') {
  const [fill, spk, line] = EGG[team];
  const eyes = face === 'sleepy'
    ? '<path d="M22 40q4 3 8 0M38 40q4 3 8 0" stroke="#4a3426" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
    : '<ellipse cx="26" cy="40" rx="3.2" ry="4" fill="#3b2a22"/><ellipse cx="42" cy="40" rx="3.2" ry="4" fill="#3b2a22"/><circle cx="27.2" cy="38.6" r="1.2" fill="#fff"/><circle cx="43.2" cy="38.6" r="1.2" fill="#fff"/>';
  const mouth = face === 'oh' ? '<ellipse cx="34" cy="49" rx="3" ry="3.6" fill="#c05a4a"/>' : '<path d="M29 47q5 5 10 0" stroke="#3b2a22" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  return `<svg class="egg-svg ${cls}" viewBox="0 0 68 80"><path d="M34 3C17 3 5 29 5 48c0 17 13 29 29 29s29-12 29-29C63 29 51 3 34 3z" fill="${fill}" stroke="${line}" stroke-width="2.5"/>
    <g fill="${spk}" opacity=".55"><circle cx="20" cy="22" r="2.6"/><circle cx="47" cy="18" r="2"/><circle cx="52" cy="58" r="2.8"/><circle cx="14" cy="58" r="2"/><circle cx="31" cy="13" r="1.6"/></g>
    <ellipse cx="22" cy="20" rx="5" ry="8" fill="#fff" opacity=".55" transform="rotate(-20 22 20)"/>
    ${eyes}<circle cx="18" cy="48" r="4" fill="#ff9fb0" opacity=".55"/><circle cx="50" cy="48" r="4" fill="#ff9fb0" opacity=".55"/>${mouth}</svg>`;
}
function chickSVG(team, cls = '') {
  const shell = EGG[team];
  return `<svg class="egg-svg ${cls}" viewBox="0 0 68 80">
    <circle cx="34" cy="38" r="22" fill="#ffd93d"/><path d="M26 14q4-9 8-2q3-8 7 1" stroke="#f4b400" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="26" cy="36" rx="3" ry="3.6" fill="#3b2a22"/><ellipse cx="42" cy="36" rx="3" ry="3.6" fill="#3b2a22"/><circle cx="27" cy="34.8" r="1.1" fill="#fff"/><circle cx="43" cy="34.8" r="1.1" fill="#fff"/>
    <path d="M30 42l4 5 4-5z" fill="#ff8c42"/><circle cx="19" cy="44" r="3.6" fill="#ff9fb0" opacity=".6"/><circle cx="49" cy="44" r="3.6" fill="#ff9fb0" opacity=".6"/>
    <path d="M7 54l7-6 7 7 7-7 6 6 6-6 7 7 7-7 7 6v6c0 13-12 20-27 20S7 73 7 60z" fill="${shell[0]}" stroke="${shell[2]}" stroke-width="2.5"/>
    <g fill="${shell[1]}" opacity=".55"><circle cx="18" cy="66" r="2.4"/><circle cx="48" cy="68" r="2.6"/></g></svg>`;
}
const CRACKED = `<svg viewBox="0 0 120 90" class="crack-svg"><ellipse cx="60" cy="62" rx="44" ry="22" fill="#fff6d8"/><circle cx="60" cy="60" r="17" fill="#ffc93c"/><circle cx="54" cy="55" r="5" fill="#ffe28a"/>
  <path d="M18 52l10-14 10 10 10-16 12 14 12-14 10 16 10-10 10 14" fill="none" stroke="#e9b949" stroke-width="3"/>
  <path d="M10 40l-8-6M110 40l8-6M20 22l-4-10M100 22l4-10M60 14V2" stroke="#ffc93c" stroke-width="4" stroke-linecap="round"/></svg>`;

function card(id, L, { cls = '', attrs = '' } = {}) {
  const c = GD().P(id);
  if (c.s === 'J') {
    const big = c.r === 17;
    return `<div class="gcard jk ${big ? 'big' : ''} ${cls}" data-id="${esc(id)}" ${attrs}><span class="jr">${big ? 'BIG' : 'SML'}<br>JKR</span><span class="js">${big ? '🌟' : '⭐'}</span></div>`;
  }
  const red = c.s === 'H' || c.s === 'D';
  const wild = GD().isWild(c, L);
  return `<div class="gcard ${red ? 'red' : ''} ${wild ? 'wild' : ''} ${c.r === L ? 'lvl' : ''} ${cls}" data-id="${esc(id)}" ${attrs}><span class="cr">${RK(c.r)}<i>${SY[c.s]}</i></span><span class="cs">${SY[c.s]}</span>${wild ? '<span class="wild-tag">wild</span>' : ''}</div>`;
}
const comboText = (c) => (c ? `${NAMES[c.t]}${c.t === 'bomb' ? ' ×' + c.n : ''}` : '');
const shortCard = (id, L) => { const c = GD().P(id); return c.s === 'J' ? (c.r === 17 ? 'big joker' : 'small joker') : SY[c.s] + RK(c.r); };

// seat positions around the nest; me at the bottom, next player to my left (clockwise)
function seatPos(k, n) {
  const a = Math.PI / 2 + (k * 2 * Math.PI) / n;
  return [50 + 41 * Math.cos(a), 50 + 38 * Math.sin(a)];
}

function detect(pub, priv, me) {
  const P = ui.prev;
  const ev = pub.lastEvent;
  if (P && ev && ev.k !== P.evK) {
    if (ev.t === 'play') {
      ui.queue.push({ t: 'play', seat: ev.seat, ids: ev.ids, ct: ev.c?.t, n: ev.c?.n || 0 });
      if (ev.c && ev.c.p) ui.queue.push({ t: 'bomb', kb: ev.c.t === 'kb' });
    }
    if (ev.t === 'pass') ui.queue.push({ t: 'pass', seat: ev.seat });
    if (ev.t === 'timeout') ui.queue.push({ t: 'say', seat: ev.seat, text: '⏰ time’s up!' });
    if (ev.t === 'undo') ui.queue.push({ t: 'say', seat: ev.seat, text: '↩ take-back!' });
    if (ev.t === 'askUndo') ui.queue.push({ t: 'say', seat: ev.seat, text: '↩ asks to take back' });
    if (ev.t === 'deal') ui.dealPending = true;
  }
  if (P) {
    // players hatch when they go out; no pop-ups for the leftover places filled in at the end of the hand
    (pub.out || []).forEach((s, i) => { if (!(P.out || []).includes(s)) { mark('hatch' + s); if (pub.phase === 'play') ui.queue.push({ t: 'hatch', seat: s, place: i }); } });
    // hand just ended: keep the final play on the table for a moment before the results appear
    if ((pub.phase === 'done' && P.phase !== 'done') || (pub.phase === 'over' && P.phase !== 'over')) { mark('handOver'); ui.resultsShownFor = null; }
    pub.levels.forEach((lv, t) => { if (P.levels[t] != null && lv !== P.levels[t]) { ui['lvFrom' + t] = P.levels[t]; mark('lv' + t); } });
    if (pub.phase === 'play' && pub.turn === me && (P.turn !== me || P.phase !== 'play')) mark('myturn');
  } else if (priv?.hand?.length && !pub.log?.length && !pub.last && !(pub.out || []).length) ui.dealPending = true;
  if (ui.handNo !== pub.hand) { ui.handNo = pub.hand; ui.sel = new Set(); ui.prePass = false; ui.prePlay = null; ui.msg = ''; }
  ui.prev = { evK: ev?.k, out: (pub.out || []).slice(), phase: pub.phase, levels: pub.levels.slice(), turn: pub.turn };
}

function runQueue(root, me) {
  const q = ui.queue;
  ui.queue = [];
  const seatEl = (s) => root.querySelector(`[data-seat="${s}"]`);
  const nest = root.querySelector('.nest');
  q.forEach((e, i) => {
    const later = (fn, ms = 0) => setTimeout(fn, ms + i * 60);
    if (e.t === 'play') {
      animatePlay(root, e, me, seatEl(e.seat));
    } else if (e.t === 'bomb') {
      later(() => popAt(nest, `<div class="crack ${e.kb ? 'kb' : ''}">${CRACKED}<b>${e.kb ? 'KABOOM!' : 'CRACK!'}</b></div>`, {
        duration: 1500,
        keyframes: (x, y) => [
          { transform: `translate(${x}px, ${y}px) scale(.3) rotate(-15deg)`, opacity: 0 },
          { transform: `translate(${x}px, ${y}px) scale(1.25) rotate(6deg)`, opacity: 1, offset: 0.2 },
          { transform: `translate(${x}px, ${y}px) scale(1) rotate(-3deg)`, opacity: 1, offset: 0.4 },
          { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1, offset: 0.8 },
          { transform: `translate(${x}px, ${y + 10}px) scale(.9)`, opacity: 0 },
        ],
      }), 450);
    } else if (e.t === 'pass') {
      later(() => popAt(seatEl(e.seat), '<span class="pass-bubble">pass~</span>', { duration: 1100, offsetY: -30 }));
    } else if (e.t === 'say') {
      later(() => popAt(seatEl(e.seat), `<span class="pass-bubble">${e.text}</span>`, { duration: 1500, offsetY: -30 }));
    } else if (e.t === 'hatch') {
      later(() => popAt(seatEl(e.seat), `<span class="hatch-pop">🐣 ${PLACE[e.place]}!</span>`, { duration: 1800, offsetY: -36 }), 500);
    }
  });
}

// ---- Card animations, ported from the original Guandan Table site ----
// The cards that land in the nest fly there from where they were: your own cards from their exact
// spot in your hand, everyone else's from their seat. Each kind of play moves differently.
function animatePlay(root, e, me, seatEl) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const want = new Set(e.ids);
  const cards = [...root.querySelectorAll('.nest-cards .gcard')].filter((el) => want.has(el.dataset.id));
  if (!cards.length) return;
  const center = (r) => [r.left + r.width / 2, r.top + Math.min(r.height / 2, 60)];
  const fallback = seatEl ? center(seatEl.getBoundingClientRect()) : null;
  const mineNow = e.seat === me && cards.some((el) => ui.rects?.[el.dataset.id]);
  const originOf = (el) => (mineNow && ui.rects[el.dataset.id] ? center(ui.rects[el.dataset.id]) : fallback);
  const o0 = mineNow ? 1 : 0.5; // your own cards stay solid as they leave your hand
  const t = e.ct, k = cards.length, midI = (k - 1) / 2;
  const isBomb = t === 'bomb' || t === 'sf' || t === 'kb';
  cards.forEach((el, i) => {
    const o = originOf(el);
    if (!o) return;
    const r = el.getBoundingClientRect();
    const dx = o[0] - (r.left + r.width / 2), dy = o[1] - (r.top + r.height / 2);
    let frames, opt;
    if (isBomb) { // slam down: lift out of the hand, rise, then smash onto the table
      frames = [
        { transform: `translate(${dx}px,${dy}px) scale(1)`, opacity: 1, easing: 'cubic-bezier(.2,.7,.3,1)' },
        { transform: `translate(${dx * 0.25}px,${dy * 0.25 - 120}px) scale(1.8)`, opacity: 1, offset: 0.5, easing: 'cubic-bezier(.6,0,.9,.4)' },
        { transform: 'translate(0,0) scale(.9)', opacity: 1, offset: 0.82 },
        { transform: 'translate(0,0) scale(1.04)', offset: 0.91 },
        { transform: 'translate(0,0) scale(1)', opacity: 1 }];
      opt = { duration: 560, delay: i * 30 };
    } else if (t === 'tube' || t === 'plate') { // ribbon: cards follow one another along an arc
      const lift = -70 - Math.abs(dx) * 0.15;
      frames = [
        { transform: `translate(${dx}px,${dy}px) rotate(0) scale(${mineNow ? 1 : 0.8})`, opacity: o0 },
        { transform: `translate(${dx * 0.55}px,${dy * 0.55 + lift}px) rotate(${(i - midI) * -6}deg) scale(1.08)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx * 0.12}px,${lift * 0.35}px) rotate(${(i - midI) * 3}deg) scale(1.04)`, offset: 0.78 },
        { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 }];
      opt = { duration: 720, delay: i * 55, easing: 'cubic-bezier(.45,.05,.25,1)' };
    } else if (t === 'fh' || t === 'st') { // toss and spin
      const spin = (i % 2 ? 1 : -1) * (220 + i * 25);
      frames = [
        { transform: `translate(${dx}px,${dy}px) rotate(${mineNow ? 0 : spin}deg) scale(${mineNow ? 1 : 0.7})`, opacity: o0 },
        { transform: `translate(${dx * 0.45}px,${dy * 0.45 - 24}px) rotate(${mineNow ? -spin * 0.7 : spin * 0.4}deg) scale(1)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${(i - midI) * 4}px,4px) rotate(${i % 2 ? 7 : -7}deg) scale(1.02)`, opacity: 1, offset: 0.8 },
        { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 }];
      opt = { duration: 520, delay: i * 45, easing: 'cubic-bezier(.15,.7,.3,1)' };
    } else { // fly to the middle
      frames = [
        { transform: `translate(${dx}px,${dy}px) scale(${mineNow ? 1 : 0.8})`, opacity: o0 },
        { transform: 'translate(0,-8px) scale(1.06)', opacity: 1, offset: 0.75 },
        { transform: 'translate(0,0) scale(1)', opacity: 1 }];
      opt = { duration: 320, delay: i * 30, easing: 'cubic-bezier(.2,.8,.3,1)' };
    }
    el.animate(frames, { ...opt, fill: 'backwards' });
  });
  ui.rects = {};
  if (isBomb) { // bombs: the table shakes and flashes gold, harder for bigger bombs
    const hit = t === 'kb' ? 2.2 : Math.min(2, 0.8 + ((e.n || 4) - 4) * 0.15);
    const land = 460 + (k - 1) * 30;
    const table = root.querySelector('.gd-table');
    const nest = root.querySelector('.nest');
    if (nest) {
      const f = document.createElement('div');
      f.className = 'gd-flash';
      nest.appendChild(f);
      f.animate([{ opacity: 0 }, { opacity: Math.min(1, 0.5 + hit * 0.2) }, { opacity: 0 }], { duration: 500, delay: land, easing: 'ease-out' }).onfinish = () => f.remove();
    }
    const a = 5 * hit;
    table?.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-a}px,${a * 0.4}px)` }, { transform: `translate(${a}px,${-a * 0.4}px)` },
      { transform: `translate(${-a * 0.6}px,0)` }, { transform: `translate(${a * 0.3}px,0)` }, { transform: 'translate(0,0)' }], { duration: 360, delay: land });
  }
}

// The deal: card backs fly from the nest to every seat, round by round, and your cards appear
// in your hand one by one as their back lands on them.
function playDeal(root, pub, me) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const nest = root.querySelector('.nest'), hand = root.querySelector('.gd-hand');
  if (!nest || !hand) return;
  const nr = nest.getBoundingClientRect();
  const cx = nr.left + nr.width / 2, cy = nr.top + nr.height / 2;
  const n = pub.n, per = Math.max(...(pub.counts || [27]));
  const centerOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const mine = [...hand.querySelectorAll('.gcard')];
  const handSpots = mine.map((el) => ({ id: el.dataset.id, at: centerOf(el) }));
  const seatSpots = Array.from({ length: n }, (_, s) => { const el = root.querySelector(`[data-seat="${s}"]`); return el ? centerOf(el) : null; });
  hand.classList.add('gd-dealing');
  const fxl = document.createElement('div');
  fxl.className = 'gd-dealfx';
  document.body.appendChild(fxl);
  const deck = [];
  for (let k = 0; k < 5; k++) { const d = document.createElement('div'); d.className = 'gd-bk'; d.style.transform = `translate(${cx - 16 - k}px,${cy - 23 - k * 1.5}px)`; fxl.appendChild(d); deck.push(d); }
  const total = n * per, step = Math.min(9, 900 / total), fly = 260;
  let k = 0;
  for (let round = 0; round < per; round++) {
    for (let j = 1; j <= n; j++) {
      const seat = ((pub.turn ?? 0) + j) % n;
      const delay = 120 + k * step;
      k++;
      let target, spot = null;
      if (seat === me) { spot = handSpots[round]; if (!spot) continue; target = spot.at; }
      else { target = seatSpots[seat]; if (!target) continue; }
      const b = document.createElement('div');
      b.className = 'gd-bk';
      if (pub._skins?.[seat] && pub._skins[seat] !== 'classic') b.dataset.skin = pub._skins[seat]; // dealt in that player's own deck
      b.style.opacity = '0';
      fxl.appendChild(b);
      const an = b.animate([
        { transform: `translate(${cx - 16}px,${cy - 23}px) rotate(0deg) scale(1)`, opacity: 1 },
        { transform: `translate(${target[0] - 16}px,${target[1] - 23}px) rotate(${seat === me ? 0 : 200}deg) scale(${seat === me ? 1.2 : 0.6})`, opacity: seat === me ? 1 : 0.2 },
      ], { duration: fly, delay, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
      an.onfinish = () => {
        b.remove();
        if (spot) root.querySelector(`.gd-hand .gcard[data-id="${spot.id}"]`)?.classList.add('landed');
      };
    }
  }
  setTimeout(() => deck.forEach((d) => d.animate([{ opacity: 1 }, { opacity: 0, transform: d.style.transform + ' scale(.6)' }], { duration: 200, fill: 'forwards' })), 120 + k * step);
  setTimeout(() => {
    fxl.remove();
    root.querySelector('.gd-hand')?.classList.remove('gd-dealing');
    root.querySelectorAll('.gd-hand .gcard.landed').forEach((el) => el.classList.remove('landed'));
  }, 120 + k * step + fly + 250);
}

function levelTrack(pub, t) {
  const lv = pub.levels[t];
  const ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  const from = ui['lvFrom' + t];
  const a = fx('lv' + t, 'a-hopto', 900);
  const pct = (r) => ((ranks.indexOf(r) + 0.5) / ranks.length) * 100;
  return `<div class="lv-row ${pub.decl === t ? 'playing' : ''}">
    <span class="lv-name"><span class="lv-egg">${eggSVG(t)}</span>${TEAM[t].replace('Team ', '')}</span>
    <div class="lv-track">${ranks.map((r) => `<span class="lv-slot ${r <= lv ? 'done' : ''} ${r === 14 ? 'goal' : ''}">${RK(r)}</span>`).join('')}
      <span class="lv-marker ${a.c}" style="${a.s}--from:${from != null ? pct(from) : pct(lv)}%;left:${pct(lv)}%">${eggSVG(t)}</span></div>
    ${pub.decl === t ? '<span class="lv-tag">playing</span>' : ''}
  </div>`;
}

// Only touch a part of the screen when its HTML actually changed (keeps big hands smooth on phones).
function setPart(el, html) { if (el && el._html !== html) { el.innerHTML = html; el._html = html; } }

// countdown shown on the current player's seat (and in your status line); updated without redrawing
let cdTimer = null;
function tickCountdown(root) {
  const pub = ui.pub;
  const els = root.querySelectorAll('[data-cd]');
  const d = pub && typeof pub.timer === 'number' && pub.timer > 0 && pub.phase === 'play' && !pub.undoReq && !(!pub.log?.length && !pub.last);
  if (!d) { els.forEach((e) => { e.textContent = ''; }); return; }
  const key = `${pub.hand}:${pub.turn}:${pub.lastEvent?.k}`;
  if (key !== ui.cdKey) { ui.cdKey = key; ui.cdStart = Date.now(); }
  const left = Math.max(0, Math.ceil(pub.timer - (Date.now() - ui.cdStart) / 1000));
  els.forEach((e) => { e.textContent = `⏱ ${left}s`; e.classList.toggle('low', left <= 5); });
}

export function render(root, ctx) {
  const { pub, priv, mySeat, send, isHost, seats } = ctx;
  const me = mySeat ?? 0;
  const n = pub.n;
  const L = pub.L;
  ui.L = L;
  ui.pub = pub;
  ui.ctx = ctx;
  const names = pub.names;
  const hand = priv?.hand || [];
  if (root.querySelector('.gd-hand')) {
    ui.rects = {};
    root.querySelectorAll('.gd-hand [data-id]').forEach((el) => { ui.rects[el.dataset.id] = el.getBoundingClientRect(); });
  }
  detect(pub, priv, me);
  for (const id of [...ui.sel]) if (!hand.includes(id)) ui.sel.delete(id);
  const team = (s) => s % (pub.teams || 2);
  const playing = pub.phase === 'play';
  const paused = !!pub.undoReq;
  const away = !!pub.away?.[me];   // I handed my seat to a bot for now
  const myTurn = playing && pub.turn === me && !paused && !away;
  const hostSeat = pub.hostSeat ?? 0;
  const ended = pub.phase === 'done' || pub.phase === 'over';
  const holding = ended && active('handOver', 2600);
  if (holding) { clearTimeout(ui.holdT); ui.holdT = setTimeout(() => render(root, ui.ctx), 2650); }

  // pre-play: play the queued cards the moment my turn comes, if they still beat the table
  if (ui.prePlay && myTurn && ui.autoSent !== pub.lastEvent?.k) {
    ui.autoSent = pub.lastEvent?.k;
    const ids = ui.prePlay;
    ui.prePlay = null;
    if (!ids.every((id) => hand.includes(id))) ui.msg = 'Pre-play cancelled: those cards are no longer in your hand.';
    else if (!GD().choose(ids, L, pub.last ? pub.last.c : null, n)) {
      ui.sel = new Set(ids);
      ui.msg = pub.last ? 'Pre-play cancelled: those cards don’t beat the table. They’re still selected.' : 'Pre-play cancelled: that isn’t a legal play. The cards are still selected.';
    } else { ui.msg = ''; setTimeout(() => send({ type: 'play', ids }), 350); }
  }
  // pre-pass: pass automatically when my turn comes and there's something to beat
  if (ui.prePass && myTurn && pub.last && ui.autoSent !== pub.lastEvent?.k) {
    ui.autoSent = pub.lastEvent?.k;
    ui.prePass = false;
    setTimeout(() => send({ type: 'pass' }), 350);
  }

  // ---------- build the shell once ----------
  if (!root.querySelector('.gd-shell')) {
    root.innerHTML = `<div class="gd gd-shell">
      <div class="gd-top"></div><div class="levels"></div>
      <div class="gd-table"><div class="nest"><div class="nest-inner"></div></div><div class="gd-seats"></div></div>
      <div class="gd-pause"></div><div class="gd-status"></div><div class="gd-preview"></div><div class="gd-controls-wrap"></div>
      <div class="gd-hand"></div><div class="gd-hist-wrap"></div><div class="gd-modal-host"></div></div>`;
    clearInterval(cdTimer);
    cdTimer = setInterval(() => { if (document.body.contains(root)) tickCountdown(root); else clearInterval(cdTimer); }, 250);
  }
  const $ = (sel) => root.querySelector(sel);

  // ---------- top + levels ----------
  setPart($('.gd-top'), `<span>Hand ${pub.hand} · playing <b>${RK(L)}s</b> · wild <b class="wildtxt">♥${RK(L)}</b></span><span class="muted">${n} players · ${n / 2} decks${pub.timer ? ` · ⏱ ${pub.timer}s` : ''}</span>`);
  setPart($('.levels'), pub.levels.map((_, t) => levelTrack(pub, t)).join(''));

  // ---------- seats ----------
  const seatHTML = [...Array(n).keys()].map((s) => {
    const k = (s - me + n) % n;
    const [x, y] = seatPos(k, n);
    const out = pub.out.indexOf(s);
    const cnt = pub.counts[s];
    const isTurn = playing && pub.turn === s;
    const passed = playing && pub.passed.includes(s);
    const auto = passed && (pub.autoPassed || []).includes(s);
    const pay = pub.phase === 'return' && pub.tribute.some((t) => typeof t === 'object' && t.from === s && !t.gave);
    const back = pub.phase === 'return' && pub.tribute.some((t) => typeof t === 'object' && t.to === s && t.gave && !t.back);
    const h = fx('hatch' + s, 'a-hatch', 900, 500);
    const avatar = out >= 0 ? chickSVG(team(s), h.c) : eggSVG(team(s), passed ? 'sleepy' : isTurn ? 'oh' : 'happy', isTurn ? 'wobble' : '');
    const countTxt = out >= 0 ? `${MEDAL[out] || ''}${PLACE[out]}` : `${cnt > 10 && s !== me ? '10+' : cnt}`;
    return `<div class="gseat team${team(s)} ${isTurn ? 'turn' : ''} ${s === me ? 'me' : ''} ${out >= 0 ? 'out' : ''}" data-seat="${s}" style="left:${x}%;top:${y}%;${h.s}">
      <div class="gs-egg">${avatar}${out < 0 ? `<span class="gs-count">${countTxt}</span>` : `<span class="gs-place">${countTxt}</span>`}</div>
      <div class="gs-name">${esc(names[s])}${s === me ? ' <small>(you)</small>' : ''}${seats?.[s]?.bot ? ' 🤖' : ''}${s === hostSeat ? ' <span class="gs-host" title="host">👑</span>' : ''}</div>
      ${isTurn ? '<div class="gs-cd" data-cd></div>' : ''}
      ${passed ? `<div class="gs-note">${pub.timedOut === s ? 'out of time' : auto ? 'auto-pass' : 'pass'}</div>` : ''}${pay ? '<div class="gs-note">picking tribute…</div>' : ''}${back ? '<div class="gs-note">giving back…</div>' : ''}
    </div>`;
  }).join('');
  setPart($('.gd-seats'), seatHTML);
  $('.gd-table').className = `gd-table n${n}`;

  // ---------- nest ----------
  let nestIn = '';
  const shake = { c: '', s: '' };
  const lastPlay = pub.log && pub.log.length ? pub.log[pub.log.length - 1] : null;
  if (pub.phase === 'return') nestIn = '<div class="nest-who">🎁 Tribute time</div><div class="nest-sub">best card to the winners,<br>one card back</div>';
  else if (playing && pub.last) {
    const ids = pub.last.ids;
    nestIn = `<div class="nest-cards"${skinAttr(pub, pub.last.seat)} style="--k:${ids.length}">${ids.map((id) => card(id, L, { cls: 'md' })).join('')}</div>
      <div class="nest-who"><b>${pub.last.seat === me ? 'You' : esc(names[pub.last.seat])}</b> · ${comboText(pub.last.c)}</div>`;
  } else if (playing) nestIn = `<div class="nest-who">${pub.turn === me ? '<b>You</b> lead' : `<b>${esc(names[pub.turn])}</b> leads`}</div><div class="nest-sub">play anything!</div>`;
  else if (ended && lastPlay) {
    // the final play of the hand stays visible
    nestIn = `<div class="nest-cards"${skinAttr(pub, lastPlay.seat)} style="--k:${lastPlay.ids.length}">${lastPlay.ids.map((id) => card(id, L, { cls: 'md' })).join('')}</div>
      <div class="nest-who"><b>${lastPlay.seat === me ? 'You' : esc(names[lastPlay.seat])}</b> · ${comboText(lastPlay.c)}</div><div class="nest-sub">last play · hand over!</div>`;
  } else if (ended) nestIn = '<div class="nest-who">Hand over!</div>';
  setPart($('.nest-inner'), nestIn);
  const nest = $('.nest');
  nest.className = `nest ${shake.c}`;
  nest.style.cssText = shake.s;

  // ---------- take-back pause ----------
  let pause = '';
  if (paused) {
    const who = pub.undoReq.seat;
    if (me === hostSeat) pause = `<div class="gd-pausebox">↩ <b>${esc(names[who])}</b> wants to take back their last move.<div class="row center-row"><button class="btn primary" data-act="approveUndo">Allow</button><button class="btn" data-act="denyUndo">Deny</button></div></div>`;
    else if (who === me) pause = '<div class="gd-pausebox">↩ Waiting for the host to allow your take-back…</div>';
    else pause = `<div class="gd-pausebox">⏸ Paused: <b>${esc(names[who])}</b> asked to take back a move.</div>`;
  }
  setPart($('.gd-pause'), pause);

  // ---------- status ----------
  let status = '';
  if (pub.phase === 'return') {
    if (priv?.payOpts) status = '🎁 <b>Pay tribute:</b> pick one of your highest cards (outlined), then tap Confirm.';
    else if (priv?.returnable) status = '🎁 <b>Give a card back:</b> pick a card of 10 or lower (no jokers, and none of the level cards being played), then tap Confirm.';
    else status = 'Waiting for the tribute to finish…';
  } else if (playing && !paused) {
    if (myTurn) status = (pub.last ? `<b class="gold">Your turn!</b> Beat the ${comboText(pub.last.c).toLowerCase()} or pass.` : '<b class="gold">Your lead!</b> Play any combination.') + ' <span class="gd-cdme" data-cd></span>';
    else if (pub.out.includes(me)) status = `You’re out (${PLACE[pub.out.indexOf(me)]})! Cheer on your team 🐣`;
    else status = `Waiting for <b>${esc(names[pub.turn])}</b>…`;
  }
  setPart($('.gd-status'), status);

  // ---------- controls ----------
  let controls = '';
  if (playing) {
    const canPass = myTurn && !!pub.last;
    const canUndo = pub.canUndo === me && !paused;
    controls = `<div class="gd-controls">
      <button class="btn primary ${ui.prePlay && !myTurn ? 'on' : ''}" data-act="play">Play</button>
      ${myTurn
        ? `<button class="btn" data-act="pass" ${canPass ? '' : 'disabled'}>Pass</button>`
        : `<button class="btn ${ui.prePass ? 'on' : ''}" data-act="pass" ${!pub.out.includes(me) && !paused ? '' : 'disabled'} title="Pass automatically when your turn comes">${ui.prePass ? '✓ Pre-pass on' : 'Pre-pass'}</button>`}
      ${canUndo ? '<button class="btn undo" data-act="askUndo">↩ Take back</button>' : ''}
      <button class="btn ghost" data-act="clear">Clear</button>
      <button class="btn ghost" data-act="group">Group</button>
      <button class="btn ghost" data-act="ungroup">Ungroup</button>
      <button class="btn ghost" data-act="sort">${ui.bySuit ? 'Sort: suit' : 'Sort: rank'}</button>
      ${pub.recapHands?.length ? '<button class="btn ghost" data-act="recap">🎞 Past hands</button>' : ''}
    </div>`;
  }
  // tribute: pick a card, then confirm (nothing is sent on the first tap)
  const tributeTurn = pub.phase === 'return' && (priv?.payOpts || priv?.returnable);
  if (!tributeTurn) ui.tribSel = null;
  if (tributeTurn) {
    controls = `<div class="gd-controls"><button class="btn primary" data-act="tribConfirm" disabled>${priv.payOpts ? 'Confirm tribute' : 'Confirm give-back'}</button><button class="btn ghost" data-act="tribClear">Clear</button></div>`;
  }
  // sub out: hand my seat to an expert bot while I'm away, or take it back
  if (away && !ended) {
    status = '🤖 <b>An expert bot is playing your seat</b> (your cards are below). Tap “Take my seat back” whenever you return.';
    setPart($('.gd-status'), status);
    controls = '<div class="gd-controls"><button class="btn primary" data-act="subIn">↩ Take my seat back</button>' + (pub.recapHands?.length ? '<button class="btn ghost" data-act="recap">🎞 Past hands</button>' : '') + '</div>';
  } else if (!ended && (playing || pub.phase === 'return') && !pub.out.includes(me) && !(pub.phase === 'return' && tributeTurn)) {
    controls = controls.replace(/<\/div>$/, '<button class="btn ghost" data-act="subOut">🤖 Sub me out</button></div>');
  }
  setPart($('.gd-controls-wrap'), controls);

  // ---------- my hand (selection is applied as classes afterwards, so tapping never rebuilds it) ----------
  const sortIds = (ids) => {
    const s2 = GD().sortHand(ids, L);
    if (!ui.bySuit) return s2;
    const O = 'JHSDC';
    return s2.sort((a, b) => {
      const A = GD().P(a), B = GD().P(b);
      const ka = A.s === 'J' || GD().isWild(A, L) ? -1 : O.indexOf(A.s), kb = B.s === 'J' || GD().isWild(B, L) ? -1 : O.indexOf(B.s);
      return ka - kb || (ka === -1 ? 0 : B.r - A.r);
    });
  };
  const gkey = pub.dealId || `h${pub.hand}`;   // groups belong to one deal (a new game restarts the hand count)
  const groups = (ui.groups[gkey] || []).map((g) => g.filter((id) => hand.includes(id))).filter((g) => g.length);
  ui.groups[gkey] = groups;
  ui.curGroups = groups;
  const grouped = new Set(groups.flat());
  const loose = sortIds(hand.filter((id) => !grouped.has(id)));
  const payOpts = priv?.payOpts || null;
  const retOK = priv?.returnable ? new Set(priv.returnable) : null;
  const optMatch = (id) => payOpts && payOpts.some((o) => { const a = GD().P(o), b = GD().P(id); return a.s === b.s && a.r === b.r; });
  ui.optMatch = optMatch; ui.retOK = retOK;
  const dealing = fx('deal', 'x', 1600).c;
  let idx = 0;
  const cardIn = (id, extra = '') => {
    const i = idx++;
    const d = { c: '', s: '' };
    let cls = '';
    if (pub.phase === 'return') cls = optMatch(id) || (retOK && retOK.has(id)) ? 'opt' : 'dim';
    return `<div class="gh-slot ${extra} ${d.c}" style="${d.s}">${card(id, L, { cls })}</div>`;
  };
  setPart($('.gd-hand'), groups.map((g) => `<div class="grp">${sortIds(g).map(cardIn).join('')}</div>`).join('') + loose.map((id, k) => cardIn(id, k === 0 && groups.length ? 'after-grp' : '')).join(''));
  $('.gd-hand').classList.toggle('my-turn', myTurn);
  { const k = pub._skins?.[me] ?? pub._skin; if (k && k !== 'classic') $('.gd-hand').dataset.skin = k; else delete $('.gd-hand').dataset.skin; }
  applySelection(root);

  // ---------- history ----------
  const hist = (pub.log || []).slice().reverse().map((e) => `<li><b>${e.seat === me ? 'You' : esc(names[e.seat])}</b>: ${comboText(e.c)} <span class="hist-cards">${e.ids.map((id) => shortCard(id, L)).join(' ')}</span></li>`).join('');
  const histEl = $('.gd-hist-wrap');
  const wasOpen = histEl.querySelector('details')?.open;
  setPart(histEl, hist ? `<details class="gd-hist" ${wasOpen ? 'open' : ''}><summary>Recent plays</summary><ul>${hist}</ul></details>` : '');

  // ---------- results (after the final play has had a moment on the table) ----------
  let modal = '';
  if (ended && !holding && pub.result) {
    if (ui.resultsShownFor !== pub.hand + pub.phase) { ui.resultsShownFor = pub.hand + pub.phase; mark('results'); }
    const r = pub.result;
    const m = fx('results', 'a-pop', 500);
    const rows = r.out.map((s, i) => { const a = fx('results', 'a-slide', 450, 250 + i * 110); return `<li class="${a.c} team${team(s)}" style="${a.s}"><span class="rp">${MEDAL[i] || PLACE[i]}</span><span class="r-egg">${chickSVG(team(s))}</span><b>${esc(names[s])}</b><span class="muted">${TEAM[team(s)]}</span></li>`; }).join('');
    const over = pub.phase === 'over';
    const winTeam = over ? pub.winner : r.T;
    const hostName = esc(names[hostSeat] || 'the host');
    // everyone who still held cards when the hand ended, cards face up
    const left = r.left ? Object.keys(r.left).map(Number).filter((s) => r.left[s].length).map((s) => `<div class="gd-left team${team(s)}"><div><b>${esc(names[s])}</b> <span class="muted">${r.left[s].length} card${r.left[s].length > 1 ? 's' : ''} left</span></div>
      <div class="gd-left-cards">${GD().sortHand(r.left[s], L).map((id) => card(id, L, { cls: 'sm' })).join('')}</div></div>`).join('') : '';
    modal = `<div class="modal"><div class="modal-box gd-modal ${m.c}" style="${m.s}">
      <div class="gd-win-eggs">${[0, 1, 2].map((i) => `<span style="--d:${i * 0.15}s">${over ? chickSVG(winTeam) : eggSVG(winTeam)}</span>`).join('')}</div>
      <h3>${over ? `🏆 ${TEAM[winTeam]} wins the game!` : `${TEAM[r.T]} wins hand ${pub.hand}!`}</h3>
      <p class="center">${over ? 'They won a hand at level A. Egg-cellent!' : `Level ${RK(r.before)} → <b>${RK(r.after)}</b> (+${r.up}) ${TEAM_EMOJI[r.T]}`}</p>
      <ol class="finish">${rows}</ol>
      ${left ? `<div class="gd-lefts"><h4>Cards left</h4>${left}</div>` : ''}
      ${over ? (isHost ? '<button class="btn primary" data-act="restart">Play again</button>' : `<p class="muted center">Waiting for ${hostName} (host) to start a new game.</p>`)
        : (me === hostSeat ? `<button class="btn primary" data-act="next">Deal next hand</button><div class="row center-row"><button class="btn ghost" data-act="trib">Tribute next hand: ${pub.trib === 'place' ? 'By placement' : pub.trib === 'off' ? 'Off' : 'On'}</button></div>` : `<p class="muted center">Waiting for ${hostName} (host) to deal the next hand.</p>`)}
      <div class="row center-row"><button class="btn" data-act="recap">🎞 Recap</button><button class="btn ghost" data-peek="1">👀 See the table</button></div>
    </div></div>`;
  }
  setPart($('.gd-modal-host'), modal);
  runQueue(root, me);
  if (ui.dealPending && priv?.hand?.length && (pub.phase === 'play' || pub.phase === 'return')) {
    ui.dealPending = false;
    if (!pub.log?.length && !pub.last) requestAnimationFrame(() => playDeal(root, pub, me));
  }
  applyHandHide(root, 'guandan', '.gd-hand', '.gcard');
  tickCountdown(root);

  root.onclick = (e) => {
    const cardEl = e.target.closest('.gd-hand [data-id]');
    const P = ui.pub;
    if (cardEl) {
      const id = cardEl.dataset.id;
      if (P.phase === 'return') {
        const ok = (ui.optMatch && ui.optMatch(id)) || (ui.retOK && ui.retOK.has(id));
        if (ok) { ui.tribSel = ui.tribSel === id ? null : id; applySelection(root); }
        return;
      }
      const g = (ui.curGroups || []).find((x) => x.includes(id));
      const ids = g || [id];
      const on = !ui.sel.has(id);
      ids.forEach((x) => (on ? ui.sel.add(x) : ui.sel.delete(x)));
      applySelection(root);
      return;
    }
    const t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    const a = t.dataset.act;
    if (a === 'play') {
      const meNow = ui.ctx?.mySeat ?? 0;
      const mine = P.phase === 'play' && P.turn === meNow && !P.undoReq;
      if (mine) { const ids = [...ui.sel]; if (!ids.length) return; ui.sel = new Set(); ui.msg = ''; send({ type: 'play', ids }); return; }
      // not my turn: set or cancel a pre-play
      if (ui.prePlay) { ui.prePlay = null; ui.msg = 'Pre-play cancelled.'; render(root, ui.ctx); return; }
      const ids = [...ui.sel];
      if (!ids.length) return;
      if (!GD().analyze(ids, P.L, P.n).length) { ui.msg = 'Those cards aren’t a legal combination.'; applySelection(root); return; }
      ui.prePlay = ids; ui.prePass = false; ui.sel = new Set();
      ui.msg = `Pre-play set: ${ids.length} card${ids.length > 1 ? 's' : ''} will play the moment your turn comes, if they beat the table. Tap again to cancel.`;
      render(root, ui.ctx);
    }
    else if (a === 'pass') {
      const meNow = ui.ctx?.mySeat ?? 0;
      if (P.phase === 'play' && P.turn === meNow && !P.undoReq) { ui.sel = new Set(); ui.prePass = false; send({ type: 'pass' }); return; }
      // not my turn: Pass doubles as pre-pass
      ui.prePass = !ui.prePass;
      if (ui.prePass) { ui.prePlay = null; ui.msg = 'Pre-pass set: you’ll pass automatically when your turn comes. Tap again to cancel.'; } else ui.msg = '';
      render(root, ui.ctx);
    }
    else if (a === 'recap') openRecap(P.phase === 'done' || P.phase === 'over' ? P.hand : null);
    else if (a === 'tribConfirm') {
      const id = ui.tribSel;
      if (!id) return;
      ui.tribSel = null;
      if (ui.optMatch && ui.optMatch(id)) send({ type: 'pay', id });
      else if (ui.retOK && ui.retOK.has(id)) send({ type: 'giveBack', id });
      applySelection(root);
    }
    else if (a === 'tribClear') { ui.tribSel = null; applySelection(root); }
    else if (a === 'askUndo' || a === 'approveUndo' || a === 'denyUndo') send({ type: a });
    else if (a === 'subOut') {
      if (confirm('Hand your seat to an expert bot? It plays your cards until you tap “Take my seat back”.')) { ui.sel = new Set(); ui.prePlay = null; ui.prePass = false; send({ type: '_subOut' }); }
    }
    else if (a === 'subIn') send({ type: '_subIn' });
    else if (a === 'clear') { ui.sel = new Set(); applySelection(root); }
    else if (a === 'group') { if (ui.sel.size < 2) return; const ids = [...ui.sel]; const gk = P.dealId || `h${P.hand}`; ui.groups[gk] = [...(ui.groups[gk] || []).map((g) => g.filter((x) => !ui.sel.has(x))).filter((g) => g.length), ids]; ui.sel = new Set(); render(root, ui.ctx); }
    else if (a === 'ungroup') {
      // ungroup the groups touched by the selection (all groups if nothing is selected); only their cards are deselected
      const gk = P.dealId || `h${P.hand}`, gs = ui.groups[gk] || [];
      const hit = ui.sel.size ? gs.filter((g) => g.some((x) => ui.sel.has(x))) : gs;
      ui.groups[gk] = gs.filter((g) => !hit.includes(g));
      hit.flat().forEach((x) => ui.sel.delete(x));
      render(root, ui.ctx);
    }
    else if (a === 'sort') { ui.bySuit = !ui.bySuit; render(root, ui.ctx); }
    else if (a === 'next') send({ type: 'next' });
    else if (a === 'trib') send({ type: 'setTrib', trib: ({ on: 'place', place: 'off', off: 'on' })[P.trib || 'on'] });
    else if (a === 'restart') send({ type: 'restart' });
  };
}

// ---------- recap: replay any finished hand with every hand face up ----------
let recapLayer = null;
async function openRecap(hand) {
  if (!recapLayer) { recapLayer = document.createElement('div'); recapLayer.className = 'gd-recap-layer'; document.body.appendChild(recapLayer); }
  recapLayer.hidden = false;
  recapLayer.innerHTML = '<div class="rc"><p>Loading the recap…</p></div>';
  let list = [];
  try { list = (await ui.ctx?.recaps?.()) || []; } catch (e) { recapLayer.innerHTML = `<div class="rc"><p>Couldn’t load the recap: ${esc(e.message)}</p><button class="rc-btn" data-x>Close</button></div>`; recapLayer.querySelector('[data-x]').onclick = () => { recapLayer.hidden = true; }; return; }
  globalThis.GDRecap.mount(recapLayer, list, {
    card: (id, L) => card(id, L, { cls: 'sm' }),
    me: ui.ctx?.mySeat ?? 0,
    team: (s) => s % (ui.pub?.teams || 2),
    teamName: (t) => TEAM[t],
    hand,
    onClose: () => { recapLayer.hidden = true; },
  });
}

// Selected cards lift up; the preview line and the Play button follow the selection. No full redraw.
function applySelection(root) {
  const pub = ui.pub;
  if (!pub) return;
  const queued = new Set(ui.prePlay || []);
  root.querySelectorAll('.gd-hand [data-id]').forEach((el) => { el.classList.toggle('sel', ui.sel.has(el.dataset.id) || ui.tribSel === el.dataset.id); el.classList.toggle('pre', queued.has(el.dataset.id)); });
  const tc = root.querySelector('[data-act=tribConfirm]');
  if (tc) tc.disabled = !ui.tribSel;
  const sel = [...ui.sel];
  const playing = pub.phase === 'play';
  const myTurn = playing && pub.turn === (ui.ctx?.mySeat ?? 0) && !pub.undoReq;
  let preview = '';
  if (sel.length && playing) {
    const all = GD().analyze(sel, pub.L, pub.n);
    const ok = GD().choose(sel, pub.L, myTurn && pub.last ? pub.last.c : null, pub.n);
    if (!all.length) preview = '<span class="pv bad">Not a valid combination</span>';
    else if (myTurn && !ok) preview = `<span class="pv bad">${comboText(all[0])} doesn’t beat the table</span>`;
    else preview = `<span class="pv ok">✓ ${comboText(ok || all[0])}</span>`;
  }
  if (ui.msg) preview += `<div class="gd-msg">${ui.msg}</div>`;
  setPart(root.querySelector('.gd-preview'), preview);
  const playBtn = root.querySelector('[data-act=play]');
  if (playBtn) {
    const me = ui.ctx?.mySeat ?? 0;
    const canPre = playing && !myTurn && !pub.undoReq && !pub.out.includes(me);
    playBtn.textContent = myTurn ? 'Play' : ui.prePlay ? '✓ Pre-play on' : 'Pre-play';
    playBtn.classList.toggle('on', !myTurn && !!ui.prePlay);
    playBtn.disabled = myTurn ? !sel.length : !(canPre && (ui.prePlay || sel.length));
    playBtn.title = myTurn ? '' : 'Play these cards automatically when your turn comes';
  }
  root.querySelectorAll('[data-act=clear]').forEach((b) => { b.disabled = !sel.length; });
  root.querySelectorAll('[data-act=group]').forEach((b) => { b.disabled = sel.length < 2; });
}
