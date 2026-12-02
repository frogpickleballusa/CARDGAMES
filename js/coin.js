// The Card Night gold coin: a minted coin with a reeded rim and the logo (two cards and the
// smiling heart) stamped on its face, with a light sweep and a twinkle.
let n = 0;

export function coinSVG(cls = '') {
  const k = 'cn' + n++;
  return `<svg class="coin ${cls}" viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <radialGradient id="${k}r" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#f4c23a"/><stop offset=".8" stop-color="#c98a12"/><stop offset="1" stop-color="#8a5a06"/></radialGradient>
      <radialGradient id="${k}f" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#ffe680"/><stop offset=".6" stop-color="#f0b72c"/><stop offset="1" stop-color="#c8870f"/></radialGradient>
      <linearGradient id="${k}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <clipPath id="${k}c"><circle cx="50" cy="50" r="47"/></clipPath>
    </defs>
    <circle cx="50" cy="52" r="47" fill="#7a4e05"/>
    <circle cx="50" cy="50" r="47" fill="url(#${k}r)"/>
    <circle cx="50" cy="50" r="43" fill="none" stroke="#a66f0a" stroke-width="3.2" stroke-dasharray="1.6 2.1" opacity=".75"/>
    <circle cx="50" cy="50" r="38" fill="url(#${k}f)" stroke="#b07a10" stroke-width="1.6"/>
    <circle cx="50" cy="50" r="35.5" fill="none" stroke="#fff1a8" stroke-width=".8" opacity=".7"/>
    <g transform="translate(50 51) scale(.12) translate(-270 -262)" stroke-linejoin="round">
      <g transform="rotate(-15 256 270)"><rect x="128" y="112" width="210" height="294" rx="28" fill="#d99a1c" stroke="#8a5a06" stroke-width="10"/>
        <path d="M150 170 L316 336 M150 230 L256 336 M210 134 L316 240" stroke="#f6d36a" stroke-width="12" stroke-linecap="round"/></g>
      <g transform="rotate(9 270 268)"><rect x="160" y="104" width="226" height="312" rx="30" fill="#ffe07a" stroke="#8a5a06" stroke-width="10"/>
        <text x="186" y="164" font-family="Georgia, serif" font-weight="700" font-size="54" fill="#9a6408">A</text>
        <path d="M273 352c-58-36-86-64-86-98 0-24 18-42 41-42 19 0 33 11 45 28 12-17 26-28 45-28 23 0 41 18 41 42 0 34-28 62-86 98z" fill="#e7a622" stroke="#8a5a06" stroke-width="9"/>
        <ellipse cx="246" cy="268" rx="11" ry="14" fill="#6b4304"/><ellipse cx="300" cy="268" rx="11" ry="14" fill="#6b4304"/>
        <path d="M256 292q17 16 34 0" stroke="#6b4304" stroke-width="8" fill="none" stroke-linecap="round"/></g>
    </g>
    <g clip-path="url(#${k}c)"><rect class="coin-shine" x="-60" y="-10" width="40" height="120" fill="url(#${k}s)" transform="rotate(25 50 50)"/></g>
    <path class="coin-twinkle" d="M80 14l2.4 6.6 6.6 2.4-6.6 2.4L80 32l-2.4-6.6L71 23l6.6-2.4z" fill="#fff"/>
  </svg>`;
}

// A little shower of coins bursting up from a point on screen (when you earn coins).
export function coinBurst(x = innerWidth / 2, y = innerHeight / 2, count = 9) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'coin-burst';
  document.body.appendChild(layer);
  for (let i = 0; i < count; i++) {
    const c = document.createElement('div');
    c.className = 'coin-burst-c';
    c.innerHTML = coinSVG();
    layer.appendChild(c);
    const a = -Math.PI / 2 + (i - (count - 1) / 2) * 0.28 + (Math.random() - 0.5) * 0.2;
    const d = 90 + Math.random() * 70;
    const tx = Math.cos(a) * d, ty = Math.sin(a) * d;
    c.animate([
      { transform: `translate(${x - 14}px,${y - 14}px) scale(.3) rotateY(0deg)`, opacity: 0 },
      { transform: `translate(${x - 14 + tx}px,${y - 14 + ty}px) scale(1) rotateY(360deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${x - 14 + tx * 1.1}px,${y - 14 + ty + 140}px) scale(.8) rotateY(720deg)`, opacity: 0 },
    ], { duration: 1300 + Math.random() * 300, delay: i * 40, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
  }
  setTimeout(() => layer.remove(), 2200);
}
