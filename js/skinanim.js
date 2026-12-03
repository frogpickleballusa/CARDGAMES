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

// Victory cut-scenes: a full-screen scene in each deck's own world (SVG, viewBox centred on 0,0).
const KOI = (body, spot) => `<g><path d="M-14 0L-24-8Q-21 0-24 8Z" fill="#fff2e6" opacity=".9"><animateTransform attributeName="transform" type="rotate" values="-16 -14 0;16 -14 0;-16 -14 0" dur=".8s" repeatCount="indefinite"/></path><path d="M18 0C16-6 6-7.6-4-6.4-12-5-16-2-17 0-16 2-12 5-4 6.4 6 7.6 16 6 18 0Z" fill="${body}"/><path d="M13-4C9-6 4-4 2 0 4 4 9 5 13 2Z" fill="${spot}"/><ellipse cx="0" cy="-7" rx="5" ry="2" fill="#fff2e6" opacity=".7"/><ellipse cx="0" cy="7" rx="5" ry="2" fill="#fff2e6" opacity=".7"/><circle cx="14" cy="-2.4" r="1" fill="#111"/></g>`;
const ring = (r, c, w, dur, from = 0, extra = '') => `<circle r="${r}" fill="none" stroke="${c}" stroke-width="${w}" ${extra}><animateTransform attributeName="transform" type="rotate" from="${from}" to="${from + 360}" dur="${dur}s" repeatCount="indefinite"/></circle>`;
const stars = (n, w = 400, h = 700) => Array.from({ length: n }, (_, i) => `<circle cx="${((i * 97) % w) - w / 2}" cy="${((i * 211) % h) - h / 2}" r="${0.6 + (i % 3) * 0.5}" fill="#fff"><animate attributeName="opacity" values=".2;1;.2" dur="${2 + (i % 4)}s" begin="${(i % 7) * .3}s" repeatCount="indefinite"/></circle>`).join('');
const WIN = {
  'l-koi': { bg: '#0b2a45', storm: null, svg: () => `
    <defs><radialGradient id="pw"><stop offset="0" stop-color="#1f6f8b"/><stop offset="1" stop-color="#071a2e"/></radialGradient></defs>
    <rect x="-400" y="-500" width="800" height="1000" fill="url(#pw)"/>
    ${[60, 110, 170, 240].map((r, i) => `<circle r="${r}" fill="none" stroke="#9fe3ee" stroke-width="1" opacity="0"><animate attributeName="r" values="${r * .3};${r}" dur="3s" begin="${i * .7}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".6;0" dur="3s" begin="${i * .7}s" repeatCount="indefinite"/></circle>`).join('')}
    <g>${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse rx="16" ry="34" fill="#ffc0cf" transform="rotate(${a}) translate(0 -22)"/>`).join('')}${[30, 90, 150, 210, 270, 330].map((a) => `<ellipse rx="12" ry="26" fill="#ffd9e2" transform="rotate(${a}) translate(0 -16)"/>`).join('')}<circle r="12" fill="#ffd76a"/><animateTransform attributeName="transform" type="scale" values=".2;1.05;1" dur="1.4s" fill="freeze"/></g>
    ${[[95, 7, '#fffaf2', '#e8482a', 0], [95, 7, '#f2a91a', '#ffd76a', 180], [150, 10, '#ffffff', '#1b1b22', 90], [150, 10, '#fffaf2', '#e8482a', 270], [150, 10, '#f2a91a', '#ffd76a', 30], [210, 13, '#fffaf2', '#e8482a', 140]].map(([r, d, b, sp, st]) => `<g transform="rotate(${st})"><g><g transform="translate(0 ${-r}) scale(2.2)">${KOI(b, sp)}</g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${d}s" repeatCount="indefinite"/></g></g>`).join('')}`,
    petals: { shapes: ['petal'], colors: ['#ffc0cf', '#ffd9e2', '#ffb0c4'], size: 12, motion: 'fall' } },
  'l-phoenix': { bg: '#1a0402', svg: () => `
    <defs><radialGradient id="fg" cy=".8"><stop offset="0" stop-color="#ffb347"/><stop offset=".4" stop-color="#c4301f"/><stop offset="1" stop-color="#1a0402"/></radialGradient>
    <linearGradient id="wg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff6a1a"/><stop offset="1" stop-color="#ffe08a"/></linearGradient></defs>
    <rect x="-400" y="-500" width="800" height="1000" fill="url(#fg)" opacity=".9"/>
    <g><animateTransform attributeName="transform" type="translate" values="0 260;0 0;0 -10;0 0" keyTimes="0;.45;.75;1" dur="3s" fill="freeze"/>
      <g fill="url(#wg)">
        <path d="M0-20C-40-60-110-80-170-150-150-90-120-60-90-40-120-40-150-30-180-10-130-10-80-5-20 10Z"><animateTransform attributeName="transform" type="scale" values=".1 1;1 1;.9 1;1 1" keyTimes="0;.5;.75;1" dur="2.6s" fill="freeze"/></path>
        <path d="M0-20C40-60 110-80 170-150 150-90 120-60 90-40 120-40 150-30 180-10 130-10 80-5 20 10Z"><animateTransform attributeName="transform" type="scale" values=".1 1;1 1;.9 1;1 1" keyTimes="0;.5;.75;1" dur="2.6s" fill="freeze"/></path>
        <path d="M0-60C10-40 14-10 10 30 6 70 30 120 0 200-30 120-6 70-10 30-14-10-10-40 0-60Z"/>
        <path d="M0-60C6-80 16-90 30-92 18-84 12-74 10-64Z"/><circle cx="2" cy="-70" r="9"/>
      </g><circle cx="5" cy="-72" r="2" fill="#3a0d06"/></g>`,
    petals: { shapes: ['flame'], colors: ['#ff6a1a', '#ffb347', '#e0391a'], size: 16, motion: 'rise' } },
  'l-horizon': { bg: '#000', svg: () => `${stars(70)}
    <g transform="scale(1 .32) rotate(0)">${ring(200, '#f2d27a', 26, 6, 0, 'stroke-dasharray="40 14" opacity=".9"')}${ring(160, '#d4a640', 18, 4, 90, 'stroke-dasharray="70 20"')}${ring(240, '#ffe9a8', 6, 9, 30, 'stroke-dasharray="20 30" opacity=".6"')}</g>
    <circle r="78" fill="#000" stroke="#ffcf6a" stroke-width="5"><animate attributeName="r" values="0;78" dur="1.2s" fill="freeze"/></circle>
    <path d="M-200 0a200 64 0 0 0 400 0" fill="none" stroke="#ffe08a" stroke-width="14" opacity=".9"/>`,
    petals: { shapes: ['dot', 'spark'], colors: ['#f2d27a', '#ffffff', '#d4a640'], size: 8, motion: 'swirl' } },
  'l-eclipse': { bg: '#05081a', svg: () => `${stars(60)}
    <g>${Array.from({ length: 24 }, (_, i) => `<path d="M0-110L5-150 0-190-5-150Z" fill="#f3d78a" transform="rotate(${i * 15})"/>`).join('')}<animate attributeName="opacity" values="0;0;1" keyTimes="0;.55;1" dur="2.6s" fill="freeze"/><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="30s" repeatCount="indefinite"/></g>
    <circle r="100" fill="#ffcf5a"/><circle r="104" fill="#0a0d22"><animate attributeName="cx" values="-260;0" dur="2.4s" fill="freeze" calcMode="spline" keySplines=".3 .6 .3 1"/></circle>
    <circle r="108" fill="none" stroke="#fff5d0" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;0;1" keyTimes="0;.9;1" dur="2.6s" fill="freeze"/></circle>`,
    petals: { shapes: ['spark'], colors: ['#f3d78a', '#ffffff'], size: 10, motion: 'burst' } },
  'l-atlantis': { bg: '#041a2a', svg: () => `
    <defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f8aa0"/><stop offset="1" stop-color="#041a2a"/></linearGradient></defs>
    <rect x="-400" y="-500" width="800" height="1000" fill="url(#sea)"/>
    ${[-120, -40, 50, 140].map((x, i) => `<path d="M${x - 20}-500L${x + 20}-500L${x * 1.6 + 60} 400L${x * 1.6 - 60} 400Z" fill="#bff7ff" opacity=".08"><animate attributeName="opacity" values=".04;.14;.04" dur="${3 + i}s" repeatCount="indefinite"/></path>`).join('')}
    <g fill="#9fe3ee" opacity=".45"><animateTransform attributeName="transform" type="translate" values="0 420;0 120" dur="2.4s" fill="freeze" calcMode="spline" keySplines=".2 .7 .3 1"/>
      <path d="M-160 350V120h30v-40l15-30 15 30v40h30V350Z"/><path d="M-50 350V60h20v-60l30-60 30 60v60h20V350Z"/><path d="M60 350V110h30v-50l15-30 15 30v50h30V350Z"/>
      <path d="M-200 350h400v30h-400Z"/>${[-140, -90, -30, 30, 90, 140].map((x) => `<rect x="${x - 4}" y="200" width="8" height="150"/>`).join('')}</g>
    ${[[-120, 0], [110, 1.2], [0, 2]].map(([x, d]) => `<g transform="translate(${x} 300)"><g><path d="M-20 0a20 16 0 0 1 40 0z" fill="#e3b3ff" opacity=".8"/>${[-12, -4, 4, 12].map((t) => `<path d="M${t} 0q4 14 0 28" stroke="#e3b3ff" stroke-width="2" fill="none" opacity=".7"/>`).join('')}<animateTransform attributeName="transform" type="translate" values="0 0;0 -700" dur="6s" begin="${d}s" repeatCount="indefinite"/></g></g>`).join('')}`,
    petals: { shapes: ['bubble'], colors: ['#bff7ff', '#7ff5ff'], size: 14, motion: 'rise' } },
  'l-worldtree': { bg: '#041409', svg: () => `
    <defs><radialGradient id="tg" cy=".3"><stop offset="0" stop-color="#2f7a4a"/><stop offset="1" stop-color="#041409"/></radialGradient></defs>
    <rect x="-400" y="-500" width="800" height="1000" fill="url(#tg)"/>
    <g fill="none" stroke="#c9a24a" stroke-linecap="round">${['M0 300C0 200-6 120 0 20', 'M0 120C-40 90-80 60-120-10', 'M0 90C40 60 90 30 130-30', 'M0 40C-30 0-50-40-70-90', 'M0 30C30-10 60-50 70-100', 'M0 300C-40 320-90 330-150 360', 'M0 300C40 320 90 330 150 360', 'M0 300C-10 330-20 350-40 380', 'M0 300C10 330 30 350 50 380'].map((d, i) => `<path d="${d}" stroke-width="${i === 0 ? 22 : i < 5 ? 10 : 6}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" values="1;0" dur="${i === 0 ? 1.2 : 1}s" begin="${i === 0 ? 0 : i < 5 ? .9 : .4}s" fill="freeze"/></path>`).join('')}</g>
    <g>${[[0, -60, 110], [-110, -10, 70], [110, -20, 75], [-60, -120, 70], [60, -130, 75], [0, -170, 60]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? '#4fa86a' : '#6fd18a'}" opacity=".9"><animateTransform attributeName="transform" type="scale" values="0;0;1" keyTimes="0;${((1.6 + i * .12) / 2.6).toFixed(2)};1" dur="2.6s" fill="freeze"/></circle>`).join('')}</g>
    <g transform="translate(0 -60)"><circle r="18" fill="#f6e58d"><animate attributeName="r" values="0;0;22;16" keyTimes="0;.6;.8;1" dur="3s" fill="freeze"/><animate attributeName="opacity" values="1;.6;1" dur="1.6s" repeatCount="indefinite"/></circle></g>`,
    petals: { shapes: ['leaf', 'dot'], colors: ['#6fd18a', '#f6e58d', '#3f8f4a'], size: 14, motion: 'rise' } },
  'l-zero': { bg: '#06121f', svg: () => `
    <defs><radialGradient id="ig"><stop offset="0" stop-color="#3f7fb0"/><stop offset="1" stop-color="#06121f"/></radialGradient></defs>
    <rect x="-400" y="-500" width="800" height="1000" fill="url(#ig)"/>
    ${[[-200, -350, 45], [200, -350, 135], [-200, 350, -45], [200, 350, -135]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${[0, 1, 2, 3, 4].map((k) => `<path d="M0 0L${150 + k * 20} ${-30 + k * 15}" stroke="#dff2ff" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" values="1;0" dur="1.2s" begin="${k * .1}s" fill="freeze"/></path>`).join('')}</g>`).join('')}
    <g><animateTransform attributeName="transform" type="rotate" from="0" to="60" dur="8s" repeatCount="indefinite"/>
      <g stroke="#ffffff" stroke-width="6" stroke-linecap="round" fill="none">${[0, 60, 120].map((a) => `<g transform="rotate(${a})"><path d="M0-130V130M-30-100L0-70 30-100M-30 100L0 70 30 100M-20-40L0-25 20-40M-20 40L0 25 20 40" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" values="1;0" dur="1.6s" begin=".6s" fill="freeze"/></path></g>`).join('')}</g>
      <circle r="16" fill="#bfe9ff"/></g>`,
    petals: { shapes: ['flake'], colors: ['#ffffff', '#bfe9ff'], size: 14, motion: 'fall' } },
  'l-dream': { bg: '#2a1d44', svg: () => `
    <defs><linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b5aa8"/><stop offset="1" stop-color="#ffc8e3"/></linearGradient></defs>
    <rect x="-400" y="-500" width="800" height="1000" fill="url(#dg)"/>${stars(30, 400, 300)}
    <path d="M60-230a60 60 0 1 0 0 120a75 75 0 1 1 0-120z" fill="#fff3c4" transform="translate(30 0)"><animate attributeName="opacity" values="0;1" dur="1.2s" fill="freeze"/></path>
    <g><animateTransform attributeName="transform" type="translate" values="0 300;0 0;0 -12;0 0" keyTimes="0;.4;.7;1" dur="3.4s" fill="freeze"/>
      <path d="M-120 20h240l-40 50-50 70-40 40-30-60-50-50z" fill="#8c74c8"/><path d="M-130 20q130-30 260 0z" fill="#7ee0a8"/>
      <path d="M-30 20v-60l30-30 30 30v60z" fill="#fff"/><path d="M-36-40l36-40 36 40z" fill="#ff9ad5"/><rect x="-8" y="-10" width="16" height="30" fill="#ffd76a"/>
      <path d="M60 30q4 60-6 130" stroke="#bfe9ff" stroke-width="8" fill="none" opacity=".8"/></g>
    ${[[-150, 200, 60], [130, 250, 70], [-40, 300, 90]].map(([x, y, r], i) => `<g><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .45}" fill="#fff" opacity=".85"/><ellipse cx="${x + r * .5}" cy="${y - 10}" rx="${r * .6}" ry="${r * .4}" fill="#fff" opacity=".85"/><animateTransform attributeName="transform" type="translate" values="0 0;${i % 2 ? -30 : 30} 0;0 0" dur="${6 + i}s" repeatCount="indefinite"/></g>`).join('')}`,
    petals: { shapes: ['spark', 'heart'], colors: ['#fff6c9', '#ffc8e3', '#d6c4ff'], size: 12, motion: 'rise' } },
  'l-monarch': { bg: '#12071c', svg: () => `
    <defs><radialGradient id="mg"><stop offset="0" stop-color="#5a2a6a"/><stop offset="1" stop-color="#12071c"/></radialGradient><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#f2c94c"/><stop offset="1" stop-color="#a8741a"/></linearGradient></defs>
    <rect x="-400" y="-500" width="800" height="1000" fill="url(#mg)"/>
    <g opacity=".5">${Array.from({ length: 18 }, (_, i) => `<path d="M0 0L-14-420H14Z" fill="#f2c94c" transform="rotate(${i * 20})"/>`).join('')}<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="40s" repeatCount="indefinite"/></g>
    <g><animateTransform attributeName="transform" type="translate" values="0 -500;0 0;0 8;0 0" keyTimes="0;.5;.7;1" dur="2.4s" fill="freeze"/>
      <path d="M-120 60L-130-80-60-20 0-120 60-20 130-80 120 60Z" fill="url(#gold)" stroke="#8a5a10" stroke-width="4"/>
      <rect x="-124" y="56" width="248" height="34" rx="8" fill="url(#gold)" stroke="#8a5a10" stroke-width="4"/>
      <circle cy="-10" r="18" fill="#d62a4a"/><circle cx="-70" cy="20" r="11" fill="#2e5fd6"/><circle cx="70" cy="20" r="11" fill="#2e5fd6"/>
      ${[-90, -45, 0, 45, 90].map((x) => `<circle cx="${x}" cy="73" r="6" fill="#fff8ee"/>`).join('')}</g>`,
    petals: { shapes: ['coin', 'spark'], colors: ['#f2c94c', '#ffe08a'], size: 16, motion: 'fall' } },
  'l-singularity': { bg: '#05020a', svg: () => `${stars(50)}
    ${[260, 210, 165, 125, 90].map((r, i) => `<ellipse rx="${r}" ry="${r * .9}" fill="none" stroke="${i % 2 ? '#7ff3ff' : '#e04fd8'}" stroke-width="${3 - i * .3}" stroke-dasharray="${8 + i * 6} ${10 + i * 4}" opacity=".85"><animateTransform attributeName="transform" type="rotate" from="${i * 30}" to="${i * 30 + (i % 2 ? -360 : 360)}" dur="${3 + i}s" repeatCount="indefinite"/></ellipse>`).join('')}
    <g transform="rotate(-20) scale(1 .35)">${ring(150, '#ff6fd8', 14, 2.5, 0, 'stroke-dasharray="60 20"')}</g>
    <circle r="60" fill="#000" stroke="#ff9ae8" stroke-width="4"><animate attributeName="r" values="0;70;60" dur="1.4s" fill="freeze"/></circle>`,
    petals: { shapes: ['dot', 'spark'], colors: ['#e04fd8', '#7ff3ff', '#ff9ae8'], size: 9, motion: 'swirl' } },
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

// A cut-scene when you win with a Legendary deck: a full-screen scene from the deck's own world,
// a storm of its particles and "Victory". Tap to skip.
export function winScene(id) {
  const w = WIN[id];
  if (!w) return;
  const o = document.createElement('div');
  o.className = 'ska-win';
  o.style.background = w.bg;
  o.innerHTML = `<svg class="ska-scene" viewBox="-200 -350 400 700" preserveAspectRatio="xMidYMid slice">${w.svg()}</svg><div class="ska-title">Victory</div>`;
  document.body.appendChild(o);
  const D = 5200;
  const close = () => { o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400 }).onfinish = () => o.remove(); };
  o.onclick = close;
  o.animate([{ opacity: 0 }, { opacity: 1, offset: .07 }, { opacity: 1 }], { duration: D, fill: 'forwards' });
  o.querySelector('.ska-title').animate([{ opacity: 0, letterSpacing: '.5em' }, { opacity: 0, letterSpacing: '.5em', offset: .4 }, { opacity: 1, letterSpacing: '.14em', offset: .55 }, { opacity: 1, letterSpacing: '.14em' }], { duration: D, easing: 'ease-out', fill: 'forwards' });
  const cfg = w.petals;
  const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
  for (let k = 0; cfg && k < 45; k++) {
    const size = cfg.size * rnd(1, 1.8), m = cfg.motion;
    const x = m === 'fall' || m === 'rise' ? rnd(0, W) : cx, y = m === 'fall' ? -30 : m === 'rise' ? H + 30 : cy;
    const p = particle(o, x, y, cfg, size);
    let kf;
    if (m === 'fall') kf = [{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 }, { transform: `translate(calc(-50% + ${rnd(-60, 60)}px), ${H + 60}px) rotate(${rnd(-400, 400)}deg)`, opacity: 1 }];
    else if (m === 'rise') kf = [{ transform: 'translate(-50%,-50%)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(calc(-50% + ${rnd(-80, 80)}px), ${-H - 60}px) rotate(${rnd(-300, 300)}deg)`, opacity: 0 }];
    else if (m === 'swirl') { const a = rnd(0, 6.28), r0 = Math.max(W, H) * .7; kf = Array.from({ length: 7 }, (_, i) => { const t = i / 6, ang = a + t * 5, r = r0 * (1 - t); return { transform: `translate(calc(-50% + ${Math.cos(ang) * r}px), calc(-50% + ${Math.sin(ang) * r}px)) scale(${1 - t * .8})`, opacity: t === 1 ? 0 : 1 }; }); }
    else { const a = rnd(0, 6.28), d = rnd(.3, .8) * Math.max(W, H); kf = [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(1) rotate(${rnd(-300, 300)}deg)`, opacity: 0 }]; }
    p.animate(kf, { duration: rnd(2200, 3600), delay: 500 + rnd(0, 2600), easing: 'ease-out', fill: 'backwards' }).onfinish = () => p.remove();
  }
  setTimeout(close, D);
}
