// Tiny animation helpers shared by the games.
// fx(): each effect remembers when it started, so if the screen redraws mid-animation
// the new element continues from the same point (negative animation-delay).
const starts = {};
export const mark = (k) => { starts[k] = performance.now(); };
export const active = (k, dur) => starts[k] != null && performance.now() - starts[k] < dur;
export function fx(key, cls, dur, delay = 0) {
  const st = starts[key];
  if (st == null) return { c: '', s: '' };
  const el = performance.now() - st;
  if (el > dur + delay + 50) return { c: '', s: '' };
  return { c: cls, s: `animation-delay:${Math.round(delay - el)}ms;` };
}

// Fly an element-shaped overlay from one element to another (Web Animations API).
// Overlays live on <body>, so they survive re-renders of the game.
export function flyBetween(fromEl, toEl, html, { duration = 700, cls = '', arc = -60, delay = 0, skin = null } = {}) {
  if (!fromEl || !toEl || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : fromEl;
  const b = toEl.getBoundingClientRect ? toEl.getBoundingClientRect() : toEl;
  const el = document.createElement('div');
  el.className = 'fly-overlay ' + cls;
  if (skin && skin !== 'classic') el.dataset.skin = skin; // shown in the deck of the player it belongs to
  el.innerHTML = html;
  document.body.appendChild(el);
  const w = el.offsetWidth, h = el.offsetHeight;
  const x0 = a.left + a.width / 2 - w / 2, y0 = a.top + a.height / 2 - h / 2;
  const x1 = b.left + b.width / 2 - w / 2, y1 = b.top + b.height / 2 - h / 2;
  const anim = el.animate([
    { transform: `translate(${x0}px, ${y0}px) scale(.6) rotate(-10deg)`, opacity: 0 },
    { transform: `translate(${(x0 + x1) / 2}px, ${(y0 + y1) / 2 + arc}px) scale(1.15) rotate(6deg)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${x1}px, ${y1}px) scale(.8) rotate(0)`, opacity: 0.2 },
  ], { duration, delay, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'both' });
  anim.onfinish = () => el.remove();
}

// Pop an overlay at an element (e.g. a speech bubble or a swimming fish).
export function popAt(targetEl, html, { duration = 1500, cls = '', keyframes = null, offsetY = 0 } = {}) {
  if (!targetEl || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = targetEl.getBoundingClientRect ? targetEl.getBoundingClientRect() : targetEl;
  const el = document.createElement('div');
  el.className = 'fly-overlay ' + cls;
  el.innerHTML = html;
  document.body.appendChild(el);
  const w = el.offsetWidth, h = el.offsetHeight;
  const x = r.left + r.width / 2 - w / 2, y = r.top + r.height / 2 - h / 2 + offsetY;
  const kf = keyframes ? keyframes(x, y, r) : [
    { transform: `translate(${x}px, ${y + 10}px) scale(.5)`, opacity: 0 },
    { transform: `translate(${x}px, ${y - 10}px) scale(1.1)`, opacity: 1, offset: 0.2 },
    { transform: `translate(${x}px, ${y - 16}px) scale(1)`, opacity: 1, offset: 0.8 },
    { transform: `translate(${x}px, ${y - 30}px) scale(.9)`, opacity: 0 },
  ];
  const anim = el.animate(kf, { duration, easing: 'ease-out', fill: 'both' });
  anim.onfinish = () => el.remove();
}
