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
  petal: (c) => `<svg viewBox="-10 -10 20 20"><path d="M0-9C5-6 6 2 0 9-6 2-5-6 0-9Z" fill="${c}"/><path d="M0-9L0-5" stroke="#fff" stroke-width="1.2"/></svg>`,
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

// Victory cut-scenes: the deck's own painted card art fills the screen and comes alive — a camera move,
// light, glows and motion placed on the painting itself, and a storm of the deck's particles.
//   ar: height / width of the painting; spot: [x, y] of its focal point (0..1)
//   fx: what moves — spin (a disc of the painting turns), glow (pulsing light), rays (turning sun rays),
//       heat (shimmering air), caustics (light through water), fish (the koi swim), sweep (a shine passes over)
const WIN = {
  'l-koi': { ar: 1.5411, spot: [0.5, 0.47], fx: [['fish'], ['caustics', '#9fe3ee'], ['glow', 0.5, 0.45, 0.35, '#ffc0cf']], petals: { shapes: ['petal'], colors: ['#ffc0cf', '#ffd9e2', '#ffb0c4'], size: 13, motion: 'fall' } },
  'l-atlantis': { ar: 1.5411, spot: [0.5, 0.22], fx: [['heat', 0.012, 6], ['caustics', '#bff7ff'], ['glow', 0.5, 0.22, 0.45, '#bff7ff'], ['glow', 0.5, 0.78, 0.35, '#7ff5ff']], petals: { shapes: ['bubble'], colors: ['#bff7ff', '#7ff5ff'], size: 15, motion: 'rise' } },
  'l-horizon': { ar: 1.5411, spot: [0.5, 0.42], fx: [['spin', 0.5, 0.42, 0.78, 40], ['glow', 0.5, 0.42, 0.5, '#ffcf6a'], ['rays', 0.5, 0.42, '#f2d27a']], petals: { shapes: ['dot', 'spark'], colors: ['#f2d27a', '#ffffff', '#d4a640'], size: 9, motion: 'swirl' } },
  'l-phoenix': { ar: 1.5411, spot: [0.52, 0.32], fx: [['heat', 0.02, 10], ['glow', 0.52, 0.28, 0.3, '#ffe08a'], ['glow', 0.5, 0.5, 0.7, '#ff6a1a']], petals: { shapes: ['flame'], colors: ['#ff6a1a', '#ffb347', '#e0391a'], size: 17, motion: 'rise' } },
  'l-eclipse': { ar: 1.6851, spot: [0.46, 0.5], fx: [['rays', 0.46, 0.5, '#f3d78a'], ['glow', 0.46, 0.5, 0.42, '#ffe08a'], ['spin', 0.46, 0.5, 0.36, 28]], petals: { shapes: ['spark'], colors: ['#f3d78a', '#ffffff'], size: 11, motion: 'burst' } },
  'l-worldtree': { ar: 1.3778, spot: [0.5, 0.47], fx: [['glow', 0.5, 0.47, 0.35, '#f6e58d'], ['glow', 0.5, 0.25, 0.7, '#9fe87a'], ['heat', 0.008, 4]], petals: { shapes: ['leaf', 'dot'], colors: ['#6fd18a', '#f6e58d', '#3f8f4a'], size: 15, motion: 'rise' } },
  'l-zero': { ar: 1.3489, spot: [0.5, 0.5], fx: [['spin', 0.5, 0.5, 0.86, 50], ['glow', 0.5, 0.5, 0.4, '#dff2ff'], ['sparkle', '#ffffff']], petals: { shapes: ['flake'], colors: ['#ffffff', '#bfe9ff'], size: 15, motion: 'fall' } },
  'l-dream': { ar: 1.49, spot: [0.47, 0.32], fx: [['glow', 0.43, 0.2, 0.3, '#fff3c4'], ['clouds'], ['sparkle', '#fff6c9']], petals: { shapes: ['spark', 'heart'], colors: ['#fff6c9', '#ffc8e3', '#d6c4ff'], size: 12, motion: 'rise' } },
  'l-monarch': { ar: 1.3744, spot: [0.47, 0.3], fx: [['rays', 0.46, 0.22, '#f2c94c'], ['glow', 0.46, 0.22, 0.35, '#fff3c4'], ['glow', 0.5, 0.82, 0.3, '#f2c94c'], ['sparkle', '#ffe08a']], petals: { shapes: ['coin', 'spark'], colors: ['#f2c94c', '#ffe08a'], size: 16, motion: 'fall' } },
  'l-singularity': { ar: 1.4251, spot: [0.53, 0.6], fx: [['spin', 0.53, 0.6, 0.62, 9], ['glow', 0.53, 0.6, 0.4, '#ff6fd8'], ['heat', 0.015, 6]], petals: { shapes: ['dot', 'spark'], colors: ['#e04fd8', '#7ff3ff', '#ff9ae8'], size: 10, motion: 'swirl' } },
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

const sceneUrl = (f) => new URL(`../img/scenes/${f}.webp`, import.meta.url).href;
let fxN = 0;

// One layer of the scene; x, y, d are fractions of the painting (d = diameter as a share of its width).
function sceneLayer(stage, kind, a, w, img) {
  const el = document.createElement('div');
  const at = (x, y, d) => `left:${x * 100}%;top:${y * 100}%;width:${d * 100}%;aspect-ratio:1;`;
  if (kind === 'glow') {
    const [, x, y, d, c] = a;
    el.className = 'ska-glow'; el.style.cssText = at(x, y, d) + `background:radial-gradient(circle, ${c} 0%, color-mix(in srgb, ${c} 40%, transparent) 35%, transparent 70%)`;
    el.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.4)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.15)', offset: .35 }, { opacity: .55, transform: 'translate(-50%,-50%) scale(.95)', offset: .6 }, { opacity: .95, transform: 'translate(-50%,-50%) scale(1.1)' }], { duration: 5200, easing: 'ease-in-out', fill: 'forwards' });
  } else if (kind === 'rays') {
    const [, x, y, c] = a;
    el.className = 'ska-rays2'; el.style.cssText = at(x, y, 2.2) + `--rc:${c}`;
    el.animate([{ opacity: 0, transform: 'translate(-50%,-50%) rotate(0) scale(.6)' }, { opacity: .9, transform: 'translate(-50%,-50%) rotate(30deg) scale(1)', offset: .3 }, { opacity: .75, transform: 'translate(-50%,-50%) rotate(110deg) scale(1.05)' }], { duration: 5200, fill: 'forwards' });
  } else if (kind === 'spin') {
    // a disc cut from the painting itself, turning in place (a swirl, a vortex, a snowflake)
    const [, x, y, d, speed] = a, dy = d / w.ar;
    el.className = 'ska-spin'; el.style.cssText = at(x, y, d) + `background-image:url('${img}');background-size:${100 / d}% auto;background-position:${((x - d / 2) / (1 - d)) * 100}% ${((y - dy / 2) / (1 - dy)) * 100}%`;
    el.animate([{ transform: 'translate(-50%,-50%) rotate(0)' }, { transform: `translate(-50%,-50%) rotate(${360 * 5.2 / speed}deg)` }], { duration: 5200, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
  } else if (kind === 'fish') {
    el.className = 'ska-fish'; el.style.cssText = at(0.5, 0.4946, 1.05) + `background-image:url('${sceneUrl('l-koi-fish')}')`;
    el.animate([{ transform: 'translate(-50%,-50%) rotate(0)' }, { transform: 'translate(-50%,-50%) rotate(150deg)' }], { duration: 5200, easing: 'cubic-bezier(.3,0,.7,1)', fill: 'forwards' });
  } else if (kind === 'caustics') {
    el.className = 'ska-caustics'; el.style.setProperty('--cc', a[1]);
    el.animate([{ backgroundPosition: '0 0, 0 0' }, { backgroundPosition: '120px 260px, -180px 140px' }], { duration: 5200, fill: 'forwards' });
  } else if (kind === 'sparkle') {
    el.className = 'ska-fill';
    for (let k = 0; k < 26; k++) {
      const sp = document.createElement('div'); sp.className = 'ska-tw'; sp.innerHTML = SH.spark(a[1]);
      sp.style.cssText = `left:${rnd(5, 95)}%;top:${rnd(5, 95)}%;width:${rnd(8, 20)}px;height:auto`;
      el.appendChild(sp);
      sp.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(0) rotate(0)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(45deg)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(0) rotate(90deg)' }], { duration: rnd(900, 1600), delay: rnd(300, 4200), iterations: 2, fill: 'backwards' });
    }
  } else if (kind === 'clouds') {
    el.className = 'ska-fill';
    for (let k = 0; k < 5; k++) {
      const c = document.createElement('div'); c.className = 'ska-cloud';
      c.style.cssText = `left:${rnd(-20, 80)}%;top:${rnd(45, 95)}%;width:${rnd(40, 70)}%`;
      el.appendChild(c);
      c.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${(k % 2 ? -1 : 1) * rnd(20, 45)}%)` }], { duration: 5200, fill: 'forwards' });
    }
  }
  stage.appendChild(el);
}

// A cut-scene when you win with a Legendary deck. Tap to skip.
export function winScene(id) {
  const w = WIN[id];
  if (!w) return;
  const img = sceneUrl(id);
  const o = document.createElement('div');
  o.className = 'ska-win';
  const heat = w.fx.find((f) => f[0] === 'heat');
  const fid = 'skaheat' + (++fxN);
  o.innerHTML = `${heat ? `<svg width="0" height="0" style="position:absolute"><filter id="${fid}"><feTurbulence type="fractalNoise" baseFrequency="${heat[1]} ${heat[1] * 2.5}" numOctaves="2" seed="3"><animate attributeName="seed" values="1;30" dur="5s" calcMode="discrete" repeatCount="1"/><animate attributeName="baseFrequency" values="${heat[1]} ${heat[1] * 2.5};${heat[1] * 1.4} ${heat[1] * 3};${heat[1]} ${heat[1] * 2.5}" dur="2.6s" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="${heat[2]}"/></filter></svg>` : ''}
    <div class="ska-blur" style="background-image:url('${img}')"></div>
    <div class="ska-stage" style="--ar:${w.ar};transform-origin:${w.spot[0] * 100}% ${w.spot[1] * 100}%"><div class="ska-art" style="background-image:url('${img}')${heat ? `;filter:url(#${fid})` : ''}"></div></div>
    <div class="ska-sweep"></div><div class="ska-vig"></div><div class="ska-title">Victory</div>`;
  document.body.appendChild(o);
  const stage = o.querySelector('.ska-stage');
  w.fx.forEach((f) => f[0] !== "heat" && sceneLayer(stage, f[0], f, w, img));
  const D = 5600;
  const close = () => { o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450 }).onfinish = () => o.remove(); };
  o.onclick = close;
  o.animate([{ opacity: 0, filter: 'brightness(3)' }, { opacity: 1, filter: 'brightness(1.6)', offset: .06 }, { opacity: 1, filter: 'brightness(1)', offset: .2 }, { opacity: 1, filter: 'brightness(1)' }], { duration: D, fill: 'forwards' });
  // the camera: rush in from close on the focal point, settle, then keep drifting closer
  stage.animate([{ transform: 'translate(-50%,-50%) scale(1.9) rotate(-4deg)' }, { transform: 'translate(-50%,-50%) scale(1.02) rotate(0)', offset: .32 }, { transform: 'translate(-50%,-50%) scale(1.12) rotate(.6deg)' }],
    { duration: D, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
  o.querySelector('.ska-sweep').animate([{ transform: 'translateX(-120%) skewX(-20deg)', opacity: 0 }, { opacity: 0, offset: .28 }, { opacity: 1, offset: .32 }, { transform: 'translateX(140%) skewX(-20deg)', opacity: 0, offset: .55 }, { transform: 'translateX(140%) skewX(-20deg)', opacity: 0 }], { duration: D, fill: 'forwards' });
  o.querySelector('.ska-title').animate([{ opacity: 0, letterSpacing: '.6em', filter: 'blur(8px)' }, { opacity: 0, offset: .38 }, { opacity: 1, letterSpacing: '.16em', filter: 'blur(0)', offset: .55 }, { opacity: 1, letterSpacing: '.18em', filter: 'blur(0)' }], { duration: D, easing: 'ease-out', fill: 'forwards' });
  const cfg = w.petals;
  const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
  for (let k = 0; cfg && k < 50; k++) {
    const size = cfg.size * rnd(1, 1.9), m = cfg.motion;
    const x = m === 'fall' || m === 'rise' ? rnd(0, W) : cx, y = m === 'fall' ? -30 : m === 'rise' ? H + 30 : cy;
    const p = particle(o, x, y, cfg, size);
    let kf;
    if (m === 'fall') kf = [{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 }, { transform: `translate(calc(-50% + ${rnd(-60, 60)}px), ${H + 60}px) rotate(${rnd(-400, 400)}deg)`, opacity: 1 }];
    else if (m === 'rise') kf = [{ transform: 'translate(-50%,-50%)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(calc(-50% + ${rnd(-80, 80)}px), ${-H - 60}px) rotate(${rnd(-300, 300)}deg)`, opacity: 0 }];
    else if (m === 'swirl') { const a = rnd(0, 6.28), r0 = Math.max(W, H) * .7; kf = Array.from({ length: 7 }, (_, i) => { const t = i / 6, ang = a + t * 5, r = r0 * (1 - t); return { transform: `translate(calc(-50% + ${Math.cos(ang) * r}px), calc(-50% + ${Math.sin(ang) * r}px)) scale(${1 - t * .8})`, opacity: t === 1 ? 0 : 1 }; }); }
    else { const a = rnd(0, 6.28), d = rnd(.3, .8) * Math.max(W, H); kf = [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1) rotate(${rnd(-300, 300)}deg)`, opacity: 0 }]; }
    p.animate(kf, { duration: rnd(2200, 3600), delay: 900 + rnd(0, 2800), easing: 'ease-out', fill: 'backwards' }).onfinish = () => p.remove();
  }
  setTimeout(close, D);
}

// Load a Legendary deck's scene art ahead of time, so the victory scene doesn't pop in.
const preloaded = new Set();
export function preloadScene(id) {
  if (!WIN[id] || preloaded.has(id)) return;
  preloaded.add(id);
  [id, ...(id === 'l-koi' ? ['l-koi-fish'] : [])].forEach((f) => { const i = new Image(); i.src = sceneUrl(f); });
}
