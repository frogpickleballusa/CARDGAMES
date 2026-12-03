// Themed play animations (Epic + Legendary decks) and cut-scene win animations (Legendary decks).
// They only decorate: nothing here changes or blocks the game.

const SH = {
  spark: (c) => `<svg viewBox="-10 -10 20 20"><path d="M0-10L2 -2 10 0 2 2 0 10-2 2-10 0-2-2Z" fill="${c}"/></svg>`,
  dot: (c) => `<svg viewBox="-10 -10 20 20"><circle r="6" fill="${c}"/><circle r="9" fill="${c}" opacity=".3"/></svg>`,
  shard: (c) => `<svg viewBox="-10 -10 20 20"><path d="M0-10L6 0 0 10-6 0Z" fill="${c}" stroke="#fff" stroke-width=".8" stroke-opacity=".7"/><path d="M0-10L0 10" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/></svg>`,
  leaf: (c) => `<svg viewBox="-10 -10 20 20"><path d="M0-10C7-5 7 5 0 10C-7 5-7-5 0-10Z" fill="${c}"/><path d="M0-9V9" stroke="rgba(0,0,0,.25)" stroke-width="1"/></svg>`,
  gear: (c) => `<svg viewBox="-10 -10 20 20"><circle r="6.4" fill="none" stroke="${c}" stroke-width="3.2" stroke-dasharray="2.4 1.6"/><circle r="3.4" fill="none" stroke="${c}" stroke-width="1.6"/></svg>`,
  heart: (c) => `<svg viewBox="-10 -10 20 20"><path d="M0 8C-6 4-9 0-9-3.4-9-6.2-6.8-8-4.6-8-2.6-8-1-6.8 0-5.2 1-6.8 2.6-8 4.6-8 6.8-8 9-6.2 9-3.4 9 0 6 4 0 8Z" fill="${c}"/></svg>`,
  flake: (c) => `<svg viewBox="-10 -10 20 20"><g stroke="${c}" stroke-width="1.6" stroke-linecap="round">${[0, 60, 120].map((a) => `<path d="M0-9V9M-2.4-6.4L0-4 2.4-6.4M-2.4 6.4L0 4 2.4 6.4" transform="rotate(${a})"/>`).join('')}</g></svg>`,
  coin: (c) => `<svg viewBox="-10 -10 20 20"><circle r="8.4" fill="${c}" stroke="#a8741a" stroke-width="1.2"/><circle r="5.4" fill="none" stroke="#fff3c4" stroke-width="1"/><path d="M-1.4-3h2.8v6h-2.8z" fill="#a8741a"/></svg>`,
  square: (c) => `<svg viewBox="-10 -10 20 20"><rect x="-7" y="-7" width="14" height="14" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="-2" y="-2" width="4" height="4" fill="${c}"/></svg>`,
  bubble: (c) => `<svg viewBox="-10 -10 20 20"><circle r="7.5" fill="${c}" fill-opacity=".25" stroke="${c}" stroke-width="1.2"/><circle cx="-2.6" cy="-2.6" r="1.8" fill="#fff" opacity=".9"/></svg>`,
  flame: (c) => `<svg viewBox="-10 -10 20 20"><path d="M0-10C4-4 7-1 6 4 5 8 2 10 0 10-2 10-5 8-6 4-7-1-4-4 0-10Z" fill="${c}"/><path d="M0-3C2 0 3 2 2.4 4.4 2 6 1 7 0 7-1 7-2 6-2.4 4.4-3 2-2 0 0-3Z" fill="#fff2b0"/></svg>`,
  ribbon: (c) => `<svg viewBox="-10 -10 20 20"><path d="M-9 4C-5-6 -1 6 3-3S8-6 9-8" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/></svg>`,
  crack: (c) => `<svg viewBox="-10 -10 20 20"><path d="M-9 0L-5-2-2 1 2-1 5 2 9 0" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  koi: (c) => `<svg viewBox="-12 -6 24 12"><path d="M-6 0L-11-4Q-9.6 0-11 4Z" fill="#fff2e6"/><path d="M9 0C8-3 3-4-2-3.4-6-2.6-7.6-1-8 0-7.6 1-6 2.6-2 3.4 3 4 8 3 9 0Z" fill="#fffaf2"/><path d="M6-2C4-3 2-2 1.4 0 2 2 4.4 2.4 6 1Z" fill="${c}"/><circle cx="6.6" cy="-1" r=".5" fill="#111"/></svg>`,
  ring: (c) => `<svg viewBox="-10 -10 20 20"><circle r="8" fill="none" stroke="${c}" stroke-width="1.4"/></svg>`,
  crown: (c) => `<svg viewBox="-10 -10 20 20"><path d="M-8 5L-8-4-4 0 0-7 4 0 8-4 8 5Z" fill="${c}" stroke="#8a5a10" stroke-width=".8"/><circle cy="1.6" r="1.4" fill="#d62a4a"/></svg>`,
  candy: (c) => `<svg viewBox="-10 -10 20 20"><circle r="5" fill="${c}"/><path d="M-5 0L-9-3V3ZM5 0L9-3V3Z" fill="${c}" opacity=".8"/><path d="M-3-3L3 3" stroke="#fff" stroke-width="1.2"/></svg>`,
};

// kind of motion: burst (out from the card), rise (float up), fall (rain onto the card), swirl (spiral in), spiralOut, ring
const PLAY = {
  'e-prismatic': { shapes: ['spark', 'shard'], colors: ['#ff9ad5', '#b59bff', '#8fd3ff', '#8affc1', '#fff08a'], motion: 'burst', n: 16, size: 14, flash: 'hue-rotate(90deg) saturate(1.6) brightness(1.15)' },
  'e-stained': { shapes: ['shard'], colors: ['#c0392b', '#2e86de', '#e1b12c', '#16a085', '#8e44ad'], motion: 'burst', n: 14, size: 15, flash: 'brightness(1.25) saturate(1.5)' },
  'e-kintsugi': { shapes: ['crack', 'dot'], colors: ['#e2b64a', '#f7d77a'], motion: 'burst', n: 12, size: 18, flash: 'sepia(.5) brightness(1.2)', glow: '#e2b64a' },
  'e-aurora': { shapes: ['ribbon'], colors: ['#2bd9a0', '#7b6cff', '#5ad1ff'], motion: 'rise', n: 10, size: 24, flash: 'brightness(1.15) hue-rotate(-20deg)' },
  'e-cyber': { shapes: ['square', 'dot'], colors: ['#19c3e6', '#7ff3ff', '#ff4fd8'], motion: 'burst', n: 14, size: 12, ring: '#19c3e6', flash: 'brightness(1.3) contrast(1.1)' },
  'e-pearl': { shapes: ['bubble'], colors: ['#ffd6e8', '#c8e8ff', '#d6ffec', '#ffffff'], motion: 'rise', n: 12, size: 14, flash: 'brightness(1.12)' },
  'e-clockwork': { shapes: ['gear'], colors: ['#c8873a', '#e2b46a', '#7a4f1e'], motion: 'burst', n: 10, size: 24, spin: 540, flash: 'sepia(.6) brightness(1.1)' },
  'e-amber': { shapes: ['leaf'], colors: ['#e0952a', '#c8761c', '#f2c14e', '#a0521a'], motion: 'fall', n: 12, size: 16, flash: 'sepia(.5) saturate(1.6) brightness(1.1)' },
  'e-jewels': { shapes: ['shard', 'spark'], colors: ['#d62a4a', '#2e5fd6', '#2a9d5c', '#f2d27a'], motion: 'burst', n: 16, size: 13, flash: 'brightness(1.2) saturate(1.4)' },
  'e-frozen': { shapes: ['flake', 'shard'], colors: ['#cfdcff', '#9fb4f5', '#ffffff', '#e0d0ff'], motion: 'burst', n: 14, size: 14, flash: 'brightness(1.3) saturate(.6) hue-rotate(180deg)' },
  'e-sugar': { shapes: ['heart', 'candy', 'spark'], colors: ['#ff9ad5', '#ffc8e8', '#c9b6ff', '#a6e7ff'], motion: 'rise', n: 14, size: 13, flash: 'brightness(1.12) saturate(1.3)' },
  'l-horizon': { shapes: ['dot', 'spark'], colors: ['#f2d27a', '#d4a640', '#ffffff'], motion: 'swirl', n: 22, size: 9, ring: '#d4a640', flash: 'brightness(.6) contrast(1.4)' },
  'l-phoenix': { shapes: ['flame'], colors: ['#ff6a1a', '#ffb347', '#e0391a'], motion: 'rise', n: 14, size: 16, extra: 'embers', flash: 'brightness(1.5) sepia(.6) saturate(2)' },
  'l-eclipse': { shapes: ['spark'], colors: ['#f3d78a', '#ffcf5a', '#ffffff'], motion: 'burst', n: 18, size: 12, ring: '#e8c15a', flash: 'brightness(.5)' },
  'l-atlantis': { shapes: ['bubble'], colors: ['#bff7ff', '#7ff5ff'], motion: 'rise', n: 8, size: 12, extra: 'ripple' },
  'l-worldtree': { shapes: ['leaf', 'dot'], colors: ['#6fd18a', '#3f8f4a', '#f6e58d'], motion: 'rise', n: 16, size: 14, flash: 'brightness(1.15) saturate(1.3)' },
  'l-zero': { shapes: ['flake', 'shard'], colors: ['#ffffff', '#bfe9ff', '#8fd3ff'], motion: 'burst', n: 18, size: 15, ring: '#bfe9ff', flash: 'brightness(1.4) saturate(.4)' },
  'l-dream': { shapes: ['spark', 'heart'], colors: ['#fff6c9', '#ffc8e3', '#d6c4ff'], motion: 'rise', n: 10, size: 12, extra: 'stardust' },
  'l-monarch': { shapes: ['coin', 'crown', 'spark'], colors: ['#f2c94c', '#ffe08a'], motion: 'fall', n: 14, size: 15, ring: '#f2c94c', flash: 'brightness(1.3) sepia(.3)' },
  'l-singularity': { shapes: ['dot', 'spark'], colors: ['#e04fd8', '#7ff3ff', '#ff9ae8'], motion: 'swirl', n: 24, size: 9, ring: '#e04fd8', flash: 'brightness(1.3) hue-rotate(30deg)' },
  'l-koi': { shapes: ['koi'], colors: ['#e8482a', '#f2a91a', '#1b1b22'], motion: 'spiralOut', n: 3, size: 26, extra: 'ripple' },
};

const WIN = {
  'l-horizon': { line: 'You crossed the event horizon!', bg: 'radial-gradient(circle at 50% 42%, #2a1f0a, #000 70%)', rays: '#d4a640', storm: 'swirl' },
  'l-phoenix': { line: 'The phoenix rises again!', bg: 'radial-gradient(circle at 50% 60%, #7a1a07, #1a0402 75%)', rays: '#ff8a2a', storm: 'rise' },
  'l-eclipse': { line: 'A total eclipse!', bg: 'radial-gradient(circle at 50% 42%, #1b2346, #000 72%)', rays: '#e8c15a', storm: 'burst' },
  'l-atlantis': { line: 'Atlantis rises from the deep!', bg: 'radial-gradient(circle at 50% 30%, #1f8aa0, #041a2a 75%)', rays: '#7ff5ff', storm: 'rise' },
  'l-worldtree': { line: 'The World Tree blooms!', bg: 'radial-gradient(circle at 50% 55%, #1f5a32, #041409 75%)', rays: '#e8c15a', storm: 'rise' },
  'l-zero': { line: 'Frozen solid. Absolute victory!', bg: 'radial-gradient(circle at 50% 42%, #3f7fb0, #06121f 75%)', rays: '#dff2ff', storm: 'fall' },
  'l-dream': { line: 'Sweet dreams of victory!', bg: 'radial-gradient(circle at 50% 42%, #8c74c8, #2a1d44 75%)', rays: '#ffe3f4', storm: 'rise' },
  'l-monarch': { line: 'All hail the Monarch!', bg: 'radial-gradient(circle at 50% 40%, #5a2a6a, #12071c 75%)', rays: '#f2c94c', storm: 'fall' },
  'l-singularity': { line: 'Everything falls into you!', bg: 'radial-gradient(circle at 50% 42%, #3a0f4a, #05020a 72%)', rays: '#e04fd8', storm: 'swirl' },
  'l-koi': { line: 'The koi leap for joy!', bg: 'radial-gradient(circle at 50% 45%, #1f5f80, #061626 75%)', rays: '#ffc0cf', storm: 'spiralOut' },
};

export const hasPlay = (id) => !!PLAY[id];
export const hasWin = (id) => !!WIN[id];

let layer = null;
function fxLayer() {
  if (!layer || !layer.isConnected) { layer = document.createElement('div'); layer.className = 'skfx-layer'; document.body.appendChild(layer); }
  return layer;
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.random() * (b - a);

function particle(parent, x, y, cfg, size) {
  const d = document.createElement('div');
  d.className = 'ska-p';
  d.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
  const c = pick(cfg.colors);
  d.innerHTML = SH[pick(cfg.shapes)](c);
  if (cfg.glow) d.style.filter = `drop-shadow(0 0 4px ${cfg.glow})`;
  parent.appendChild(d);
  return d;
}

// one particle's path for a motion, from a center point; returns WAAPI keyframes and duration
function path(motion, spread, spin) {
  const a = Math.random() * Math.PI * 2;
  const T = (dx, dy, s, r, o) => ({ transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${s}) rotate(${r}deg)`, opacity: o });
  if (motion === 'rise') { const x = rnd(-.5, .5) * spread * .8; return [[T(x, spread * .2, .4, 0, 0), T(x * 1.2, -spread * .2, 1, spin * .3, 1), T(x * 1.5 + rnd(-12, 12), -spread * rnd(.9, 1.4), .7, spin, 0)], rnd(900, 1400)]; }
  if (motion === 'fall') { const x = rnd(-.6, .6) * spread; return [[T(x, -spread * 1.2, .8, 0, 0), T(x * .9, -spread * .7, 1, spin * .3, 1), T(x * .7 + rnd(-10, 10), spread * .3, .9, spin, 0)], rnd(1000, 1500)]; }
  if (motion === 'swirl') { const r0 = spread * rnd(1, 1.5); const k = []; for (let i = 0; i <= 6; i++) { const t = i / 6, ang = a + t * 4, r = r0 * (1 - t); k.push(T(Math.cos(ang) * r, Math.sin(ang) * r, 1 - t * .7, spin * t, t === 0 ? 0 : t === 1 ? 0 : 1)); } return [k, rnd(900, 1300)]; }
  if (motion === 'spiralOut') { const k = []; const r1 = spread * 1.1; for (let i = 0; i <= 8; i++) { const t = i / 8, ang = a + t * 3.2, r = r1 * (.3 + t * .7); k.push({ transform: `translate(calc(-50% + ${Math.cos(ang) * r}px), calc(-50% + ${Math.sin(ang) * r}px)) rotate(${(ang * 180 / Math.PI) + 90}deg)`, opacity: t === 0 || t === 1 ? 0 : 1 }); } return [k, 1800]; }
  const d = spread * rnd(.7, 1.3); // burst
  return [[T(0, 0, .3, 0, 0), T(Math.cos(a) * d * .5, Math.sin(a) * d * .5, 1, spin * .4, 1), T(Math.cos(a) * d, Math.sin(a) * d, .4, spin, 0)], rnd(700, 1100)];
}

function rect(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }

// A themed play animation on a card that just landed on the table.
export function playFx(id, el, extras = {}) {
  const cfg = PLAY[id];
  if (!cfg || !el?.isConnected) return;
  const r = rect(el), L = fxLayer(), spread = Math.max(50, r.w * 1.3), spin = cfg.spin ?? 220;
  for (let k = 0; k < cfg.n; k++) {
    const p = particle(L, r.x, r.y, cfg, cfg.size * rnd(.7, 1.2));
    const [kf, dur] = path(cfg.motion, spread, spin * (Math.random() < .5 ? -1 : 1));
    p.animate(kf, { duration: dur, delay: k * (cfg.motion === 'spiralOut' ? 220 : 22), easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' }).onfinish = () => p.remove();
  }
  if (cfg.ring) {
    const g = document.createElement('div'); g.className = 'ska-ring'; g.style.cssText = `left:${r.x}px;top:${r.y}px;border-color:${cfg.ring};box-shadow:0 0 12px ${cfg.ring}`;
    L.appendChild(g);
    g.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(2.6)', opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => g.remove();
  }
  if (cfg.flash) el.animate([{ filter: cfg.flash }, { filter: 'none' }], { duration: 650 });
  if (cfg.extra && extras[cfg.extra]) extras[cfg.extra](el);
}

// A cut-scene when you win with a Legendary deck: your deck's art flies in, light rays spin behind it,
// a storm of its particles fills the screen and the victory line appears. Tap to skip.
export function winScene(id) {
  const w = WIN[id], cfg = PLAY[id];
  if (!w || !cfg) return;
  const o = document.createElement('div');
  o.className = 'ska-win';
  o.style.background = w.bg;
  o.innerHTML = `<div class="ska-rays" style="--rc:${w.rays}"></div>
    <div class="ska-card" style="background-image:url('${new URL(`../img/backs/${id}.webp`, import.meta.url).href}')"></div>
    <div class="ska-title">VICTORY!</div><div class="ska-line">${w.line}</div>`;
  document.body.appendChild(o);
  const D = 4600;
  const close = () => { o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350 }).onfinish = () => o.remove(); };
  o.onclick = close;
  o.animate([{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1 }], { duration: D, fill: 'forwards' });
  o.querySelector('.ska-rays').animate([{ transform: 'translate(-50%,-50%) rotate(0) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(40deg) scale(1)', opacity: 1, offset: .3 }, { transform: 'translate(-50%,-50%) rotate(140deg) scale(1.1)', opacity: .9 }], { duration: D, fill: 'forwards' });
  o.querySelector('.ska-card').animate([
    { transform: 'translate(-50%,-50%) perspective(800px) translateZ(-900px) rotateY(540deg) rotateZ(-20deg)', opacity: 0 },
    { transform: 'translate(-50%,-50%) perspective(800px) translateZ(60px) rotateY(0) rotateZ(0)', opacity: 1, offset: .32 },
    { transform: 'translate(-50%,-50%) perspective(800px) translateZ(0) rotateY(0)', opacity: 1, offset: .4 },
    { transform: 'translate(-50%,-50%) perspective(800px) translateZ(20px) rotateY(8deg)', opacity: 1 }], { duration: D, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
  for (const [sel, at] of [['.ska-title', .36], ['.ska-line', .46]]) {
    o.querySelector(sel).animate([{ opacity: 0, transform: 'translate(-50%,0) scale(.6)' }, { opacity: 0, transform: 'translate(-50%,0) scale(.6)', offset: at }, { opacity: 1, transform: 'translate(-50%,0) scale(1.12)', offset: at + .08 }, { opacity: 1, transform: 'translate(-50%,0) scale(1)' }], { duration: D, fill: 'forwards' });
  }
  // particle storm across the whole screen
  const W = innerWidth, H = innerHeight, cx = W / 2, cy = H * 0.42, n = 70;
  for (let k = 0; k < n; k++) {
    const size = cfg.size * rnd(1, 2.2), m = w.storm;
    const x = m === 'fall' ? rnd(0, W) : m === 'rise' ? rnd(0, W) : cx, y = m === 'fall' ? -30 : m === 'rise' ? H + 30 : cy;
    const p = particle(o, x, y, cfg, size);
    let kf;
    if (m === 'fall') kf = [{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 }, { transform: `translate(calc(-50% + ${rnd(-60, 60)}px), ${H + 60}px) rotate(${rnd(-400, 400)}deg)`, opacity: 1 }];
    else if (m === 'rise') kf = [{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(calc(-50% + ${rnd(-80, 80)}px), ${-H - 60}px) rotate(${rnd(-300, 300)}deg)`, opacity: 0 }];
    else if (m === 'swirl') { const a = rnd(0, 6.28), r0 = Math.max(W, H) * .7; kf = Array.from({ length: 7 }, (_, i) => { const t = i / 6, ang = a + t * 5, r = r0 * (1 - t); return { transform: `translate(calc(-50% + ${Math.cos(ang) * r}px), calc(-50% + ${Math.sin(ang) * r}px)) scale(${1 - t * .8})`, opacity: t === 1 ? 0 : 1 }; }); }
    else if (m === 'spiralOut') { const a = rnd(0, 6.28); kf = Array.from({ length: 9 }, (_, i) => { const t = i / 8, ang = a + t * 3, r = 40 + t * Math.max(W, H) * .6; return { transform: `translate(calc(-50% + ${Math.cos(ang) * r}px), calc(-50% + ${Math.sin(ang) * r}px)) rotate(${ang * 57.3 + 90}deg)`, opacity: t === 1 ? 0 : 1 }; }); }
    else { const a = rnd(0, 6.28), d = rnd(.3, .8) * Math.max(W, H); kf = [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1) rotate(${rnd(-300, 300)}deg)`, opacity: 0 }]; }
    p.animate(kf, { duration: rnd(1800, 3200), delay: 600 + rnd(0, 2200), easing: 'ease-out', fill: 'backwards' }).onfinish = () => p.remove();
  }
  setTimeout(close, D);
}
