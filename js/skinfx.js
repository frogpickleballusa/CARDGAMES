// Legendary deck signature effects. They only decorate: nothing here changes or blocks the game.
//   Event Horizon  — cards emerge from a cosmic portal when dealt
//   Absolute Zero  — cards form out of ice crystals when dealt
//   Phoenix Reborn — played cards burst into embers
//   Atlantis       — a ripple of water follows each played card
//   Dreamscape     — played cards leave a trail of stardust
//   Eternal Eclipse— a total eclipse when you win
//   World Tree     — vines grow when you win
import { SKINS } from './skins.js';
import { playFx, winScene, hasPlay, hasWin, preloadScene } from './skinanim.js';
export { preloadScene };

const EFFECT = Object.fromEntries(SKINS.filter((s) => s.effect).map((s) => [s.id, s.effect]));
const HANDS = '.hand, .gd-hand, .np-hand, .lit-hand, .tk-hand';
const CARD = '.card:not(.back), .gcard';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const idOf = (el) => el.dataset.c || el.dataset.id;

let layer = null;
function fxLayer() {
  if (!layer || !layer.isConnected) {
    layer = document.createElement('div');
    layer.className = 'skfx-layer';
    document.body.appendChild(layer);
  }
  return layer;
}
let mine = null; // this player's own deck (for the win effect)
const effectNow = () => EFFECT[mine || document.body.dataset.skin] || null;
const effectOf = (el) => EFFECT[el?.closest('[data-skin]')?.dataset.skin] || null;
const rectC = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
function spawn(cls, x, y, html = '') {
  const d = document.createElement('div');
  d.className = cls;
  d.style.left = x + 'px'; d.style.top = y + 'px';
  if (html) d.innerHTML = html;
  fxLayer().appendChild(d);
  return d;
}
const done = (a, el) => { a.onfinish = () => el.remove(); };

// ---------------- deal effects ----------------
function portal(hand, cards) {
  const c = rectC(hand);
  const p = spawn('skfx-portal', c.x, c.y);
  p.animate([{ transform: 'translate(-50%,-50%) scale(0) rotate(0)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(200deg)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%,-50%) scale(1.1) rotate(520deg)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%,-50%) scale(0) rotate(720deg)', opacity: 0 }],
  { duration: 1300 + cards.length * 30, easing: 'ease-in-out' }).onfinish = () => p.remove();
  cards.forEach((el, i) => {
    const r = rectC(el);
    el.animate([{ transform: `translate(${c.x - r.x}px,${c.y - r.y}px) scale(.05) rotate(-240deg)`, opacity: 0 },
      { transform: 'translate(0,0) scale(1.08) rotate(6deg)', opacity: 1, offset: 0.8 }, { transform: 'none', opacity: 1 }],
    { duration: 620, delay: 220 + i * 32, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
  });
}
function ice(hand, cards) {
  cards.forEach((el, i) => {
    el.animate([{ filter: 'brightness(2.4) saturate(0) blur(3px)', opacity: 0, transform: 'scale(.82)' },
      { filter: 'brightness(1.6) saturate(.4) blur(0)', opacity: 1, transform: 'scale(1.04)', offset: 0.55 }, { filter: 'none', transform: 'none', opacity: 1 }],
    { duration: 700, delay: i * 38, easing: 'ease-out', fill: 'backwards' });
    if (i % 2) return;
    const r = rectC(el);
    for (let k = 0; k < 3; k++) {
      const s = spawn('skfx-shard', r.x, r.y);
      const a = Math.random() * Math.PI * 2, d = 22 + Math.random() * 26;
      done(s.animate([{ transform: 'translate(-50%,-50%) scale(1) rotate(45deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.2) rotate(${180 + k * 40}deg)`, opacity: 0 }],
      { duration: 650, delay: i * 38 + 120, easing: 'ease-out', fill: 'backwards' }), s);
    }
  });
}

// ---------------- play effects ----------------
function embers(el) {
  const r = rectC(el);
  for (let k = 0; k < 16; k++) {
    const s = spawn('skfx-ember', r.x + (Math.random() - 0.5) * r.w * 0.8, r.y + r.h * 0.2);
    const dx = (Math.random() - 0.5) * 60, dy = -40 - Math.random() * 70;
    done(s.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.2)`, opacity: 0 }],
      { duration: 700 + Math.random() * 500, delay: k * 18, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'backwards' }), s);
  }
  el.animate([{ filter: 'brightness(1.5) sepia(.6) saturate(2)' }, { filter: 'none' }], { duration: 600 });
}
function ripple(el) {
  const r = rectC(el);
  for (let k = 0; k < 3; k++) {
    const s = spawn('skfx-ring', r.x, r.y);
    done(s.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0.9 }, { transform: `translate(-50%,-50%) scale(${2.4 + k * 0.5})`, opacity: 0 }],
      { duration: 900, delay: k * 140, easing: 'ease-out', fill: 'backwards' }), s);
  }
  for (let k = 0; k < 5; k++) {
    const s = spawn('skfx-bubble', r.x + (Math.random() - 0.5) * r.w, r.y + r.h * 0.3);
    done(s.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0.9, offset: 0.2 },
      { transform: `translate(calc(-50% + ${(Math.random() - 0.5) * 16}px), calc(-50% - ${50 + Math.random() * 40}px)) scale(1.1)`, opacity: 0 }],
    { duration: 1100, delay: 100 + k * 60, easing: 'ease-out', fill: 'backwards' }), s);
  }
}
function stardust(el) {
  const r = rectC(el);
  for (let k = 0; k < 18; k++) {
    const t = k / 18;
    const s = spawn('skfx-star', r.x + (Math.random() - 0.5) * r.w * 0.6, r.y + r.h * 0.3 + t * 70, '✦');
    done(s.animate([{ transform: 'translate(-50%,-50%) scale(0) rotate(0)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.1) rotate(90deg)', opacity: 1, offset: 0.3 },
      { transform: `translate(calc(-50% + ${(Math.random() - 0.5) * 20}px), calc(-50% - 14px)) scale(0) rotate(200deg)`, opacity: 0 }],
    { duration: 900, delay: t * 260, easing: 'ease-out', fill: 'backwards' }), s);
  }
}

// ---------------- win effects ----------------
function eclipse() {
  const o = spawn('skfx-eclipse', 0, 0, `<div class="skfx-sun"></div><div class="skfx-corona"></div><div class="skfx-moon"></div><div class="skfx-wintxt">Total eclipse! You win!</div>`);
  o.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 3800 }).onfinish = () => o.remove();
  o.querySelector('.skfx-moon').animate([{ transform: 'translate(-50%,-50%) translateX(-140px)' }, { transform: 'translate(-50%,-50%) translateX(0)', offset: 0.55 }, { transform: 'translate(-50%,-50%) translateX(0)' }],
    { duration: 3800, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' });
  o.querySelector('.skfx-corona').animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6) rotate(0)' }, { opacity: 0, offset: 0.48 },
    { opacity: 1, transform: 'translate(-50%,-50%) scale(1.15) rotate(40deg)', offset: 0.62 }, { opacity: 0.8, transform: 'translate(-50%,-50%) scale(1.05) rotate(90deg)' }], { duration: 3800, fill: 'forwards' });
  o.querySelector('.skfx-wintxt').animate([{ opacity: 0, transform: 'translate(-50%,0) translateY(10px)' }, { opacity: 0, offset: 0.55 }, { opacity: 1, transform: 'translate(-50%,0)', offset: 0.68 }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 3800, fill: 'forwards' });
}
function vines() {
  const W = innerWidth, H = innerHeight;
  const leaf = (x, y, a) => `<ellipse class="lf" cx="${x}" cy="${y}" rx="7" ry="3.4" transform="rotate(${a} ${x} ${y})"/>`;
  const paths = [
    `M0 ${H} C ${W * 0.1} ${H * 0.7}, 0 ${H * 0.45}, ${W * 0.08} ${H * 0.25} S ${W * 0.05} 0, ${W * 0.2} 0`,
    `M${W} ${H} C ${W * 0.9} ${H * 0.7}, ${W} ${H * 0.45}, ${W * 0.92} ${H * 0.25} S ${W * 0.95} 0, ${W * 0.8} 0`,
    `M0 ${H} C ${W * 0.2} ${H * 0.95}, ${W * 0.35} ${H}, ${W * 0.5} ${H * 0.96} S ${W * 0.8} ${H * 0.94}, ${W} ${H}`,
  ];
  const leaves = [];
  for (let i = 1; i < 10; i++) {
    leaves.push(leaf(W * 0.06 + Math.sin(i) * 10, H - i * H / 10, i % 2 ? 30 : -30));
    leaves.push(leaf(W * 0.94 + Math.sin(i) * 10, H - i * H / 10, i % 2 ? 150 : -150));
  }
  const o = spawn('skfx-vines', 0, 0, `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${paths.map((d) => `<path class="vn" d="${d}"/>`).join('')}<g>${leaves.join('')}</g></svg><div class="skfx-wintxt green">The World Tree blooms! You win!</div>`);
  o.querySelectorAll('.vn').forEach((p) => {
    const L = p.getTotalLength();
    p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
    p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 1600, easing: 'ease-out', fill: 'forwards' });
  });
  o.querySelectorAll('.lf').forEach((l, i) => l.animate([{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 400, delay: 500 + i * 60, fill: 'backwards' }));
  for (let k = 0; k < 14; k++) {
    const s = spawn('skfx-firefly', Math.random() * W, H * (0.3 + Math.random() * 0.6));
    done(s.animate([{ opacity: 0, transform: 'translate(0,0)' }, { opacity: 1, offset: 0.3 }, { opacity: 0, transform: `translate(${(Math.random() - 0.5) * 60}px, -${40 + Math.random() * 60}px)` }],
      { duration: 2400, delay: 400 + k * 90 }), s);
  }
  o.querySelector('.skfx-wintxt').animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.45 }, { opacity: 1 }], { duration: 3600, fill: 'forwards' });
  o.animate([{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 3800 }).onfinish = () => o.remove();
}

// ---------------- watching the table ----------------
let prevHand = new Set(), prevTable = new Set(), primed = false, queued = false, lastRoot = null;

function scan() {
  queued = false;
  const root = document.getElementById('game-root');
  if (root !== lastRoot) { lastRoot = root; prevHand = new Set(); prevTable = new Set(); primed = false; }
  if (!root) return;
  const tablePrimed = primed; // cards already on the table when a game opens don't count as plays
  const handEls = [...root.querySelectorAll(HANDS)];
  const inHand = new Set(), handCards = [];
  handEls.forEach((h) => h.querySelectorAll(CARD).forEach((el) => { const id = idOf(el); if (id) { inHand.add(id); handCards.push(el); } }));
  const tableCards = [...root.querySelectorAll(CARD)].filter((el) => !el.closest(HANDS) && !el.closest('.modal') && idOf(el));
  const onTable = new Set(tableCards.map(idOf));
  if (!reduce()) {
    // a new hand: most of the cards in your hand are new (the effect of the deck the hand is shown in)
    const fresh = handCards.filter((el) => !prevHand.has(idOf(el)));
    const hand = fresh.length ? (handEls.find((h) => h.contains(fresh[0])) || handEls[0]) : null;
    const dealEff = hand ? effectOf(hand) : null;
    if ((dealEff === 'portal' || dealEff === 'ice') && fresh.length >= 5 && fresh.length >= handCards.length * 0.6) {
      const run = () => (dealEff === 'portal' ? portal : ice)(hand, fresh.filter((el) => el.isConnected));
      if (hand.classList.contains('gd-dealing')) setTimeout(run, 1500); else run();
    }
    // cards that just landed on the table, in the deck of whoever played them
    if (tablePrimed) {
      tableCards.filter((el) => !prevTable.has(idOf(el))).slice(0, 4).forEach((el, i) => {
        const id = el.closest('[data-skin]')?.dataset.skin;
        if (hasPlay(id)) setTimeout(() => el.isConnected && playFx(id, el, { embers, ripple, stardust }), 260 + i * 70);
      });
    }
  }
  prevHand = inHand; prevTable = onTable; primed = true;
}

export function initSkinFx() {
  const mo = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(scan); } });
  mo.observe(document.getElementById('app') || document.body, { childList: true, subtree: true });
}

// Called by the app when you win a game.
export function victoryFx(skin) {
  if (skin) mine = skin;
  if (reduce()) return;
  const id = mine || document.body.dataset.skin;
  if (hasWin(id)) winScene(id); else winFx(effectNow());
}
function winFx(eff) {
  if (eff === 'eclipse') eclipse();
  else if (eff === 'vines') vines();
}

// For the prize screen: preview a deck's effect.
export function previewWin(skinId) { if (!reduce()) winScene(skinId); }
export { hasPlay, hasWin };

export function previewFx(skinId, target) {
  if (reduce()) return;
  const eff = EFFECT[skinId];
  const cards = [...target.querySelectorAll(CARD)];
  if (eff === 'portal') portal(target, cards);
  else if (eff === 'ice') ice(target, cards);
  if (hasPlay(skinId)) setTimeout(() => cards.slice(-1).forEach((el) => playFx(skinId, el, { embers, ripple, stardust })), eff === 'portal' || eff === 'ice' ? 900 : 0);
}
