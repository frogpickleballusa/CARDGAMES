// Prize wheel: spend coins on a casino-style roulette spin for a deck skin you don't own yet.
// The server picks the skin (rarer = less likely); the wheel and ball then land on it and zoom in.
import { cardHTML, backHTML, esc } from './cards.js';

export const RARITY = {
  common: { label: 'Common', color: '#3d8bff' },
  uncommon: { label: 'Uncommon', color: '#2fbf5b' },
  rare: { label: 'Rare', color: '#e5484d' },
  epic: { label: 'Epic', color: '#a35bff' },
  legendary: { label: 'Legendary', color: '#ffbf2e' },
};
// Commons are plain colored decks; uncommons are patterned. (Rare, epic and legendary are coming.)
// `weight` mirrors the server's odds, just for showing percentages.
export const SKINS = [
  { id: 'classic', name: 'Classic', rarity: 'common', emoji: '🃏', color: '#8e2f2f', free: true },
  { id: 'c-red', name: 'Ruby', rarity: 'common', emoji: '❤️', color: '#d64545', weight: 10 },
  { id: 'c-blue', name: 'Ocean Blue', rarity: 'common', emoji: '💙', color: '#3a7bd5', weight: 10 },
  { id: 'c-green', name: 'Forest', rarity: 'common', emoji: '💚', color: '#2f8f4e', weight: 10 },
  { id: 'c-yellow', name: 'Sunshine', rarity: 'common', emoji: '💛', color: '#f2c230', weight: 10 },
  { id: 'c-purple', name: 'Grape', rarity: 'common', emoji: '💜', color: '#7d4fc4', weight: 10 },
  { id: 'c-orange', name: 'Tangerine', rarity: 'common', emoji: '🧡', color: '#f07f2b', weight: 10 },
  { id: 'c-pink', name: 'Bubblegum', rarity: 'common', emoji: '🩷', color: '#f06ba8', weight: 10 },
  { id: 'c-black', name: 'Midnight', rarity: 'common', emoji: '🖤', color: '#2b2d38', weight: 10 },
  { id: 'c-teal', name: 'Lagoon', rarity: 'common', emoji: '🩵', color: '#1fa7a0', weight: 10 },
  { id: 'u-dots', name: 'Polka Dots', rarity: 'uncommon', emoji: '⚪', color: '#e85d9a', weight: 5 },
  { id: 'u-stripes', name: 'Candy Stripes', rarity: 'uncommon', emoji: '🍬', color: '#e04848', weight: 5 },
  { id: 'u-gingham', name: 'Picnic Gingham', rarity: 'uncommon', emoji: '🧺', color: '#5b8fe0', weight: 5 },
  { id: 'u-plaid', name: 'Tartan Plaid', rarity: 'uncommon', emoji: '🧣', color: '#2f7a4a', weight: 5 },
  { id: 'u-chevron', name: 'Zigzag', rarity: 'uncommon', emoji: '⚡', color: '#f2a23c', weight: 5 },
  { id: 'u-waves', name: 'Waves', rarity: 'uncommon', emoji: '🌊', color: '#3a9ad9', weight: 5 },
  { id: 'u-stars', name: 'Starry Night', rarity: 'uncommon', emoji: '⭐', color: '#25306b', weight: 5 },
  { id: 'u-hearts', name: 'Sweethearts', rarity: 'uncommon', emoji: '💕', color: '#f27fa5', weight: 5 },
  { id: 'u-diamonds', name: 'Diamonds', rarity: 'uncommon', emoji: '💎', color: '#7a62d9', weight: 5 },
];
// chance of each rarity on a spin, given what you still don't own
export function oddsFor(owned) {
  const left = SKINS.filter((s) => !s.free && !owned.includes(s.id));
  const total = left.reduce((a, s) => a + s.weight, 0) || 1;
  const out = {};
  for (const s of left) out[s.rarity] = (out[s.rarity] || 0) + s.weight / total;
  return out;
}
export const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];
export const SPIN_COST = 100;

const W = { spinning: false, rot: 0, segs: [], reveal: null };

function sector(cx, cy, r1, r2, a0, a1) {
  const p = (r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  const [x1, y1] = p(r2, a0), [x2, y2] = p(r2, a1), [x3, y3] = p(r1, a1), [x4, y4] = p(r1, a0);
  const big = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x1} ${y1} A${r2} ${r2} 0 ${big} 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 ${big} 0 ${x4} ${y4}Z`;
}

// The wheel's segments: every skin you don't own yet, repeated so the wheel always looks full.
function segmentsFor(owned) {
  let left = SKINS.filter((s) => !s.free && !owned.includes(s.id));
  if (!left.length) left = SKINS.filter((s) => !s.free);
  const segs = [];
  while (segs.length < 12) segs.push(...left);
  return segs.slice(0, Math.max(12, left.length));
}

function wheelSVG(segs) {
  const n = segs.length, step = (Math.PI * 2) / n;
  const skins = segs.map((s, i) => {
    const a0 = i * step, a1 = a0 + step, mid = (a0 + a1) / 2;
    const tx = 150 + 88 * Math.sin(mid), ty = 150 - 88 * Math.cos(mid);
    return `<path d="${sector(150, 150, 58, 116, a0, a1)}" fill="${s.color}" stroke="#3a2412" stroke-width="1.2"/>
      <path d="${sector(150, 150, 108, 116, a0, a1)}" fill="${RARITY[s.rarity].color}" opacity=".95"/>
      <text x="${tx}" y="${ty}" font-size="${n > 16 ? 15 : 19}" text-anchor="middle" dominant-baseline="central" transform="rotate(${(mid * 180) / Math.PI} ${tx} ${ty})">${s.emoji}</text>`;
  }).join('');
  // the casino pocket ring: red and black, one green
  const P = 37, ps = (Math.PI * 2) / P;
  const pockets = Array.from({ length: P }, (_, i) => `<path d="${sector(150, 150, 118, 136, i * ps, (i + 1) * ps)}" fill="${i === 0 ? '#1f9d55' : i % 2 ? '#c0262d' : '#1b1b1b'}" stroke="#d9b45a" stroke-width=".8"/>`).join('');
  return `<svg class="gw-svg" viewBox="0 0 300 300" aria-hidden="true">
    <defs>
      <radialGradient id="gwWood" cx="50%" cy="45%"><stop offset="70%" stop-color="#8a5a2b"/><stop offset="100%" stop-color="#4e2f12"/></radialGradient>
      <radialGradient id="gwGold" cx="40%" cy="35%"><stop offset="0%" stop-color="#fff2b8"/><stop offset="60%" stop-color="#e2b84a"/><stop offset="100%" stop-color="#a77a1c"/></radialGradient>
    </defs>
    <circle cx="150" cy="150" r="148" fill="url(#gwWood)"/>
    <circle cx="150" cy="150" r="139" fill="none" stroke="#e2b84a" stroke-width="3"/>
    <g class="gw-spin">${pockets}${skins}
      <circle cx="150" cy="150" r="56" fill="url(#gwGold)" stroke="#7a5512" stroke-width="2"/>
      ${Array.from({ length: 4 }, (_, i) => `<rect x="146" y="98" width="8" height="40" rx="4" fill="#c9962e" transform="rotate(${i * 45} 150 150)"/>`).join('')}
      <circle cx="150" cy="150" r="16" fill="#fff2b8" stroke="#a77a1c" stroke-width="2"/>
    </g>
  </svg>`;
}

function miniDeck(id, big = false) {
  return `<div class="gw-deck ${big ? 'big' : ''}" data-skin="${id}">
    <span style="--k:-1">${backHTML()}</span><span style="--k:0">${cardHTML('AS')}</span><span style="--k:1">${cardHTML('KH')}</span>${big ? `<span style="--k:2">${cardHTML('QD')}</span>` : ''}
  </div>`;
}

export function renderPrize($app, { S, shell, bindNav, getNet, toast, rerender, onWallet }) {
  const w = S.wallet || { coins: 0, owned: ['classic'], equipped: 'classic' };
  const owned = w.owned || ['classic'];
  if (!W.spinning) W.segs = segmentsFor(owned);
  const allOwned = SKINS.every((s) => s.free || owned.includes(s.id));
  const acct = S.account || { anon: true };
  if (acct.anon) return renderSignIn($app, { shell, bindNav, getNet, toast });
  const canSpin = w.coins >= SPIN_COST && !allOwned && !W.spinning;
  const coll = SKINS.map((s) => {
    const have = s.free || owned.includes(s.id);
    const on = w.equipped === s.id;
    return `<div class="gw-item ${have ? '' : 'locked'} ${on ? 'on' : ''}" style="--rc:${RARITY[s.rarity].color}">
      ${have ? miniDeck(s.id) : `<div class="gw-lock">?</div>`}
      <div class="gw-iname">${have ? `${s.emoji} ${esc(s.name)}` : '???'}</div>
      <div class="gw-rar">${RARITY[s.rarity].label}</div>
      ${have ? (on ? '<span class="gw-eq">✓ Equipped</span>' : `<button class="btn xs" data-equip="${s.id}">Equip</button>`) : ''}
    </div>`;
  }).join('');
  $app.innerHTML = shell('🎡 Prize Wheel', `
    <div class="gw">
      <div class="gw-coins"><span class="gw-coin">🪙</span><b id="gwCoins">${w.coins}</b> coins</div>
      <div class="gw-stage" id="gwStage">
        <div class="gw-pointer"></div>
        <div class="gw-wheel" id="gwWheel" style="transform: rotate(${W.rot}deg)">${wheelSVG(W.segs)}</div>
        <div class="gw-ballwrap" id="gwBallWrap"><div class="gw-ball" id="gwBall"></div></div>
        <div class="gw-lights">${Array.from({ length: 16 }, (_, i) => `<i style="--a:${i * 22.5}deg;--d:${(i % 2) * 0.4}s"></i>`).join('')}</div>
      </div>
      <button class="btn primary big gw-spinbtn" id="gwSpin" ${canSpin ? '' : 'disabled'}>${allOwned ? '🎉 You own every skin!' : W.spinning ? 'Spinning…' : `Spin · ${SPIN_COST} 🪙`}</button>
      <p class="muted sm center">${allOwned ? '' : w.coins < SPIN_COST ? `You need ${SPIN_COST - w.coins} more coins. ` : ''}You never win a skin you already have. Odds: ${Object.entries(oddsFor(owned)).map(([k, p]) => `<b style="color:${RARITY[k].color}">${RARITY[k].label}</b> ${Math.round(p * 100)}%`).join(' · ')}. Rare, Epic and Legendary decks are coming soon!</p>
      <h3 class="gw-h">My deck skins</h3>
      <p class="muted sm">The host's skin is used for everyone at the table.</p>
      <div class="gw-grid">${coll}</div>
      <h3 class="gw-h">Earn coins</h3>
      <ul class="gw-earn">
        <li>🥇 Win an online game with friends: <b>60</b> · 2nd: <b>35</b> · 3rd: <b>25</b> · everyone else: <b>15</b></li>
        <li>👥 Team games: winners <b>60</b>, the other team <b>15</b></li>
        <li>🤖 Practice or bot-only games: <b>8</b> for a win, <b>3</b> otherwise (up to 40 a day)</li>
      </ul>
      <div class="gw-acct">
        <h3 class="gw-h">Your account</h3>
        ${acct.anon ? `<p class="muted sm">Your coins and skins live on this device. Add your email to keep them and use them on any device.</p>
          <div class="join-box"><input id="gwEmail" type="email" placeholder="you@email.com" autocomplete="email"><button class="btn primary" id="gwEmailBtn">Send link</button></div>`
          : `<p>Signed in as <b>${esc(acct.email)}</b> ✅</p><button class="btn ghost" id="gwSignOut">Sign out</button>`}
      </div>
    </div>
    <div class="gw-reveal-host" id="gwReveal"></div>`, { back: true });
  bindNav();
  const stg = document.getElementById('gwStage');
  document.getElementById('gwBallWrap').style.transform = `rotate(${W.landed ? 0 : 40}deg)`;
  document.getElementById('gwBall').style.transform = `translateY(${-(W.landed ? 127 : 142) * stg.clientWidth / 300}px)`;
  if (W.reveal) showReveal(W.reveal, { S, getNet, toast, rerender, onWallet, $app, again: () => spin() });

  $app.querySelectorAll('[data-equip]').forEach((b) => b.onclick = async () => {
    try { const n = await getNet(); onWallet(await n.equip(b.dataset.equip)); toast(`${skinById(b.dataset.equip).emoji} ${skinById(b.dataset.equip).name} equipped!`); }
    catch (e) { toast(e.message); }
  });
  const em = document.getElementById('gwEmailBtn');
  if (em) em.onclick = async () => {
    const email = document.getElementById('gwEmail').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Enter your email address');
    em.disabled = true;
    try {
      const n = await getNet();
      const how = await n.signInEmail(email);
      toast(how === 'linked' ? '📧 Check your email and tap the link to save your coins.' : '📧 That email already has an account. Check your email for a sign-in link.', 6000);
    } catch (e) { toast(e.message); em.disabled = false; }
  };
  const so = document.getElementById('gwSignOut');
  if (so) so.onclick = async () => { const n = await getNet(); await n.signOut(); location.reload(); };

  async function spin() {
    if (W.spinning) return;
    W.reveal = null;
    document.getElementById('gwReveal').innerHTML = '';
    let res;
    W.spinning = true;
    const btn = document.getElementById('gwSpin');
    btn.disabled = true; btn.textContent = 'Spinning…';
    try { res = await (await getNet()).roll(); }
    catch (e) { W.spinning = false; toast(e.message); return rerender(); }
    document.getElementById('gwCoins').textContent = res.coins;
    // land the wheel so a segment with the won skin sits under the pointer
    const idx = W.segs.map((s, i) => (s.id === res.skin ? i : -1)).filter((i) => i >= 0);
    const k = idx[Math.floor(Math.random() * idx.length)];
    const step = 360 / W.segs.length;
    const center = (k + 0.5) * step;
    const jitter = (Math.random() - 0.5) * step * 0.5;
    const target = W.rot + 360 * 6 + ((360 - ((W.rot + center + jitter) % 360)) % 360);
    const wheel = document.getElementById('gwWheel');
    const ballWrap = document.getElementById('gwBallWrap');
    const ball = document.getElementById('gwBall');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const T = reduce ? 600 : 5600;
    wheel.animate([{ transform: `rotate(${W.rot}deg)` }, { transform: `rotate(${target}deg)` }], { duration: T, easing: 'cubic-bezier(.12,.62,.1,1)', fill: 'forwards' });
    ballWrap.animate([{ transform: 'rotate(40deg)' }, { transform: `rotate(${-360 * 5}deg)` }], { duration: T, easing: 'cubic-bezier(.2,.55,.15,1)', fill: 'forwards' });
    const k2 = document.getElementById('gwStage').clientWidth / 300; // the wheel is drawn 300 units wide
    const y = (u) => `translateY(${-u * k2}px)`;
    ball.animate([
      { transform: y(142) }, { transform: y(142), offset: 0.62 },
      { transform: y(129), offset: 0.74 }, { transform: y(135), offset: 0.8 },
      { transform: y(127), offset: 0.88 }, { transform: y(127) },
    ], { duration: T, easing: 'ease-out', fill: 'forwards' });
    W.rot = target % 360;
    setTimeout(() => {
      const stage = document.getElementById('gwStage');
      if (!stage) { W.spinning = false; return; }
      stage.classList.add('zoom'); // zoom in on the winning pocket
      stage.parentElement.classList.add('zooming');
      setTimeout(() => {
        W.spinning = false;
        W.reveal = res.skin;
        W.landed = true;
        onWallet({ coins: res.coins, owned: res.owned, equipped: res.equipped }, true);
        stage.classList.remove('zoom');
        rerender();
      }, reduce ? 200 : 1300);
    }, T + 150);
  }
  document.getElementById('gwSpin').onclick = spin;
}

function showReveal(id, { S, getNet, toast, rerender, onWallet, $app, again }) {
  const s = skinById(id);
  const r = RARITY[s.rarity];
  const host = $app.querySelector('#gwReveal');
  const conf = Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * 0.12}s;--c:${['#ffd95a', '#ff7fb0', '#7fd3ff', '#9be37f', r.color][i % 5]};--r:${(i * 47) % 360}deg"></i>`).join('');
  const canAgain = (S.wallet?.coins || 0) >= SPIN_COST && SKINS.some((x) => !x.free && !(S.wallet?.owned || []).includes(x.id));
  host.innerHTML = `<div class="gw-reveal r-${s.rarity}" style="--rc:${r.color}">
    <div class="gw-confetti">${conf}</div>
    <div class="gw-rbox">
      <div class="gw-rlabel">${r.label}!</div>
      ${miniDeck(id, true)}
      <h2>${s.emoji} ${esc(s.name)}</h2>
      <p class="muted">New deck skin unlocked</p>
      <div class="row wrap center">
        <button class="btn primary" data-requip>Equip it</button>
        ${canAgain ? `<button class="btn" data-ragain>Spin again · ${SPIN_COST} 🪙</button>` : ''}
        <button class="btn ghost" data-rclose>Close</button>
      </div>
    </div></div>`;
  host.querySelector('[data-rclose]').onclick = () => { W.reveal = null; rerender(); };
  host.querySelector('[data-requip]').onclick = async () => {
    try { const n = await getNet(); onWallet(await n.equip(id)); W.reveal = null; toast(`${s.emoji} ${s.name} equipped!`); rerender(); }
    catch (e) { toast(e.message); }
  };
  const ag = host.querySelector('[data-ragain]');
  if (ag) ag.onclick = () => { W.reveal = null; host.innerHTML = ''; again(); };
}

// Not signed in: coins and the wheel are locked until you add your email.
function renderSignIn($app, { shell, bindNav, getNet, toast }) {
  const preview = SKINS.filter((x) => !x.free).slice(0, 4).map((x) => miniDeck(x.id)).join('');
  $app.innerHTML = shell('🎡 Prize Wheel', `
    <div class="gw gw-signin">
      <div class="gw-lockhero">🔒🪙</div>
      <h2>Sign in to collect coins</h2>
      <p class="muted">Earn coins by playing, then spin the prize wheel for new card decks. Coins and decks are saved to your email, so you can use them on any device.</p>
      <div class="gw-previews">${preview}</div>
      <div class="join-box"><input id="gwEmail" type="email" placeholder="you@email.com" autocomplete="email"><button class="btn primary" id="gwEmailBtn">Send link</button></div>
      <p class="muted sm">We'll email you a sign-in link. Open it on this device to finish signing in.</p>
    </div>`, { back: true });
  bindNav();
  const em = document.getElementById('gwEmailBtn');
  em.onclick = async () => {
    const email = document.getElementById('gwEmail').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Enter your email address');
    em.disabled = true;
    try {
      const n = await getNet();
      await n.signInEmail(email);
      toast('📧 Check your email and tap the link to sign in.', 6000);
      em.textContent = 'Link sent ✓';
    } catch (e) { toast(e.message); em.disabled = false; }
  };
}
