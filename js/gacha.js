// Prize wheel: spend coins on a casino-style roulette spin for a deck skin you don't own yet.
// The server picks the skin (rarer = less likely); the wheel and ball then land on it and zoom in.
import { cardHTML, backHTML, esc } from './cards.js';
import { coinSVG } from './coin.js';
import { previewFx, previewWin, hasPlay, hasWin } from './skinfx.js';

import { RARITY, SKINS } from './skins.js';
export { RARITY, SKINS };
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

const W = { spinning: false, reveal: null, filter: 'all', detail: null };

// A real European roulette wheel: 37 numbered pockets. Deck options only appear for a moment
// at the end of the spin, as the pockets flicker past the ball.
const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const NP = ORDER.length, STEP = 360 / NP;
const R = { rim: 148, track: 140, pocketOut: 122, pocketIn: 96, cone: 92, ball: 109 };

function sector(cx, cy, r1, r2, a0, a1) {
  const p = (r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  const [x1, y1] = p(r2, a0), [x2, y2] = p(r2, a1), [x3, y3] = p(r1, a1), [x4, y4] = p(r1, a0);
  const big = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x1} ${y1} A${r2} ${r2} 0 ${big} 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 ${big} 0 ${x4} ${y4}Z`;
}

// opts: optional deck for each pocket (shown only during the cutscene's last moment)
function rouletteSVG(opts = null, uid = 'a') {
  const rad = (d) => (d * Math.PI) / 180;
  const pockets = ORDER.map((num, i) => {
    const a0 = rad(i * STEP), a1 = rad((i + 1) * STEP), mid = (a0 + a1) / 2;
    const fill = num === 0 ? '#14894a' : REDS.has(num) ? '#c3161c' : '#151515';
    const tx = 150 + 113 * Math.sin(mid), ty = 150 - 113 * Math.cos(mid);
    const ox = 150 + 104 * Math.sin(mid), oy = 150 - 104 * Math.cos(mid);
    const rot = (mid * 180) / Math.PI;
    const o = opts?.[i];
    return `<g class="rw-pocket" data-p="${i}">
      <path d="${sector(150, 150, R.pocketIn, R.pocketOut, a0, a1)}" fill="${fill}" stroke="#e8c15a" stroke-width=".9"/>
      <text class="rw-num" x="${tx}" y="${ty}" transform="rotate(${rot} ${tx} ${ty})">${num}</text>
      ${o ? `<g class="rw-opt"><path d="${sector(150, 150, R.pocketIn, R.pocketOut, a0, a1)}" fill="${o.color}" stroke="${RARITY[o.rarity].color}" stroke-width="1.6"/>
        <text x="${ox}" y="${oy}" font-size="10" text-anchor="middle" dominant-baseline="central" transform="rotate(${rot} ${ox} ${oy})">${o.emoji}</text></g>` : ''}
    </g>`;
  }).join('');
  const frets = Array.from({ length: NP }, (_, i) => {
    const a = rad(i * STEP);
    return `<line x1="${150 + R.pocketIn * Math.sin(a)}" y1="${150 - R.pocketIn * Math.cos(a)}" x2="${150 + R.pocketOut * Math.sin(a)}" y2="${150 - R.pocketOut * Math.cos(a)}" stroke="#ffe7a0" stroke-width="1.4"/>`;
  }).join('');
  const diamonds = Array.from({ length: 8 }, (_, i) => `<path d="M150 ${150 - R.track + 3} l4 6 -4 6 -4 -6z" fill="#fff4c2" stroke="#b8902a" stroke-width=".8" transform="rotate(${i * 45 + 22.5} 150 150)"/>`).join('');
  return `<svg class="rw-svg" viewBox="0 0 300 300" aria-hidden="true">
    <defs>
      <radialGradient id="rwWood${uid}" cx="50%" cy="45%"><stop offset="78%" stop-color="#7a4a1e"/><stop offset="92%" stop-color="#a8692c"/><stop offset="100%" stop-color="#3d210b"/></radialGradient>
      <radialGradient id="rwTrack${uid}" cx="50%" cy="50%"><stop offset="86%" stop-color="#2b1a0c"/><stop offset="100%" stop-color="#6b4420"/></radialGradient>
      <radialGradient id="rwGold${uid}" cx="40%" cy="35%"><stop offset="0%" stop-color="#fff4c4"/><stop offset="55%" stop-color="#e2b84a"/><stop offset="100%" stop-color="#8a5f12"/></radialGradient>
      <radialGradient id="rwCone${uid}" cx="45%" cy="40%"><stop offset="0%" stop-color="#9a6a33"/><stop offset="100%" stop-color="#4a2c10"/></radialGradient>
    </defs>
    <circle cx="150" cy="150" r="${R.rim}" fill="url(#rwWood${uid})"/>
    <circle cx="150" cy="150" r="${R.track + 4}" fill="url(#rwTrack${uid})" stroke="#e8c15a" stroke-width="2"/>
    ${diamonds}
    <g class="rw-rotor">
      <circle cx="150" cy="150" r="${R.pocketOut + 2}" fill="#e8c15a"/>
      ${pockets}${frets}
      <circle cx="150" cy="150" r="${R.cone}" fill="url(#rwCone${uid})" stroke="#e8c15a" stroke-width="2.5"/>
      ${Array.from({ length: 8 }, (_, i) => `<path d="M150 ${150 - R.cone + 6} L${154} 150 L150 ${150 + 8} L146 150Z" fill="#c9962e" opacity=".55" transform="rotate(${i * 45} 150 150)"/>`).join('')}
      <circle cx="150" cy="150" r="30" fill="url(#rwGold${uid})" stroke="#7a5512" stroke-width="2"/>
      ${Array.from({ length: 4 }, (_, i) => `<g transform="rotate(${i * 90 + 45} 150 150)"><rect x="147" y="104" width="6" height="34" rx="3" fill="url(#rwGold${uid})" stroke="#7a5512" stroke-width="1"/><circle cx="150" cy="104" r="6" fill="url(#rwGold${uid})" stroke="#7a5512" stroke-width="1"/></g>`).join('')}
      <circle cx="150" cy="150" r="9" fill="#fff4c4" stroke="#8a5f12" stroke-width="1.5"/>
    </g>
  </svg>`;
}

function lightsHTML(n = 24) {
  return `<div class="rw-lights">${Array.from({ length: n }, (_, i) => `<i style="--a:${(i * 360) / n}deg;--d:${(i % 3) * 0.18}s"></i>`).join('')}</div>`;
}

function miniDeck(id, big = false) {
  return `<div class="gw-deck ${big ? 'big' : ''}" data-skin="${id}">
    <span style="--k:-1">${backHTML()}</span><span style="--k:0">${cardHTML('AS')}</span><span style="--k:1">${cardHTML('KH')}</span>${big ? `<span style="--k:2">${cardHTML('QD')}</span>` : ''}
  </div>`;
}

export function renderPrize($app, { S, shell, bindNav, getNet, toast, rerender, onWallet }) {
  const w = S.wallet || { coins: 0, owned: ['classic'], equipped: 'classic' };
  const owned = w.owned || ['classic'];
  const allOwned = SKINS.every((s) => s.free || owned.includes(s.id));
  const acct = S.account || { anon: true };
  if (acct.anon) return renderSignIn($app, { shell, bindNav, getNet, toast });
  const canSpin = w.coins >= SPIN_COST && !allOwned && !W.spinning;
  // collection: rarity filters, completion, and a details sheet for each deck you own
  const collectible = SKINS.filter((s) => !s.free);
  const ownedN = collectible.filter((s) => owned.includes(s.id)).length;
  const pct = Math.round((ownedN / collectible.length) * 100);
  const chips = ['all', ...Object.keys(RARITY)].map((r) => {
    const list = r === 'all' ? collectible : collectible.filter((s) => s.rarity === r);
    const have = list.filter((s) => owned.includes(s.id)).length;
    return `<button class="gw-chip ${W.filter === r ? 'on' : ''}" data-filter="${r}" style="--rc:${r === 'all' ? '#ffd95a' : RARITY[r].color}">${r === 'all' ? 'All' : RARITY[r].label} <b>${have}/${list.length}</b></button>`;
  }).join('');
  const coll = SKINS.filter((s) => W.filter === 'all' || s.rarity === W.filter).map((s) => {
    const have = s.free || owned.includes(s.id);
    const on = w.equipped === s.id;
    return `<div class="gw-item ${have ? '' : 'locked'} ${on ? 'on' : ''}" style="--rc:${RARITY[s.rarity].color}" ${have ? `data-detail="${s.id}"` : ''}>
      ${have ? miniDeck(s.id) : `<div class="gw-lock">?</div>`}
      <div class="gw-iname">${have ? `${s.emoji} ${esc(s.name)}` : '???'}</div>
      <div class="gw-rar">${RARITY[s.rarity].label}</div>
      ${have ? (on ? '<span class="gw-eq">✓ Equipped</span>' : `<button class="btn xs" data-equip="${s.id}">Equip</button>`) : ''}
    </div>`;
  }).join('');
  $app.innerHTML = shell('🎡 Prize Wheel', `
    <div class="gw">
      <div class="gw-coins">${coinSVG('gw-coin')}<b id="gwCoins">${w.coins}</b> coins</div>
      <div class="gw-stage idle" id="gwStage">
        <div class="rw-wheel">${rouletteSVG(null, 'p')}</div>
        <div class="rw-ballwrap"><div class="rw-ball" style="transform: translateY(-58.5%)"></div></div>
        ${lightsHTML()}
      </div>
      <button class="btn primary big gw-spinbtn" id="gwSpin" ${canSpin ? '' : 'disabled'}>${allOwned ? '🎉 You own every skin!' : W.spinning ? 'Spinning…' : `Spin · ${SPIN_COST} ${coinSVG('inline')}`}</button>
      <p class="muted sm center">${allOwned ? '' : w.coins < SPIN_COST ? `You need ${SPIN_COST - w.coins} more coins. ` : ''}You never win a skin you already have. Odds: ${Object.entries(oddsFor(owned)).map(([k, p]) => `<b style="color:${RARITY[k].color}">${RARITY[k].label}</b> ${Math.round(p * 100)}%`).join(' · ')}.</p>
      ${allOwned ? '' : (() => { const left = Math.max(1, 10 - (w.pity || 0)); return `<p class="gw-pity">${left === 1 ? '✨ Your next spin is a guaranteed <b>Rare or better</b>!' : `🍀 Rare or better guaranteed within <b>${left}</b> spins`}</p>`; })()}
      <h3 class="gw-h">My deck skins</h3>
      <div class="gw-progress"><div class="gw-bar"><i style="width:${pct}%"></i></div><span>${ownedN}/${collectible.length} collected · ${pct}%</span></div>
      <div class="gw-chips">${chips}</div>
      <p class="muted sm">Tap a deck to see it up close. Everyone at the table sees your cards in the deck you equip.</p>
      <div class="gw-grid">${coll}</div>
      <h3 class="gw-h">Earn coins</h3>
      <ul class="gw-earn">
        <li>🍀 Nine spins in a row without a Rare or better? Your next spin is guaranteed to be Rare or better.</li>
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
  if (W.reveal) showReveal(W.reveal, { S, getNet, toast, rerender, onWallet, $app, again: () => spin() });

  $app.querySelectorAll('[data-filter]').forEach((b) => b.onclick = () => { W.filter = b.dataset.filter; rerender(); });
  $app.querySelectorAll('[data-detail]').forEach((b) => b.onclick = (e) => { if (e.target.closest('[data-equip]')) return; W.detail = b.dataset.detail; rerender(); });
  if (W.detail) showDetail(W.detail, { S, getNet, toast, rerender, onWallet, $app });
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
    const host = document.getElementById('gwReveal');
    host.innerHTML = '';
    W.spinning = true;
    const btn = document.getElementById('gwSpin');
    btn.disabled = true; btn.textContent = 'Spinning…';
    let res;
    try { res = await (await getNet()).roll(); }
    catch (e) { W.spinning = false; toast(e.message); return rerender(); }
    document.getElementById('gwCoins').textContent = res.coins;
    runCutscene(host, res, owned, () => {
      W.spinning = false;
      W.reveal = res.skin;
      onWallet({ coins: res.coins, owned: res.owned, equipped: res.equipped, pity: res.pity }, true);
      rerender();
    });
  }
  document.getElementById('gwSpin').onclick = spin;
}

// The spin, as a full-screen cutscene: the ball is launched round the rim, drops through the
// deflectors while the camera closes in, the numbers flicker into deck options for a moment,
// and the ball settles on the deck you won.
function runCutscene(host, res, ownedBefore, done) {
  const won = skinById(res.skin);
  const pool = SKINS.filter((x) => !x.free && !ownedBefore.includes(x.id));
  const k = Math.floor(Math.random() * NP); // the pocket the ball will land in
  const opts = ORDER.map((_, i) => (i === k ? won : pool[Math.floor(Math.random() * pool.length)] || won));
  host.innerHTML = `<div class="rw-cut" style="--rc:${RARITY[won.rarity].color}">
      <div class="rw-spot"></div>
      <div class="rw-cam" id="rwCam">
        <div class="rw-stage" id="rwStage">
          <div class="rw-wheel" id="rwWheel">${rouletteSVG(opts, 'c')}</div>
          <div class="rw-ballwrap" id="rwBallWrap"><div class="rw-ball" id="rwBall"><span class="rw-trail"></span></div></div>
          ${lightsHTML(32)}
        </div>
      </div>
      <div class="rw-caption" id="rwCap">Spinning…</div>
      <div class="rw-flash" id="rwFlash"></div>
    </div>`;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = reduce ? 900 : 6400;
  const stage = document.getElementById('rwStage');
  const cam = document.getElementById('rwCam');
  const wheel = document.getElementById('rwWheel');
  const ballWrap = document.getElementById('rwBallWrap');
  const ball = document.getElementById('rwBall');
  const svg = stage.querySelector('.rw-svg');
  const u = stage.clientWidth / 300; // wheel units -> pixels
  // the rotor spins clockwise and stops with pocket k at the top, where the ball settles
  const rotEnd = 360 * 4 + (360 - (k + 0.5) * STEP);
  wheel.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${rotEnd}deg)` }], { duration: T, easing: 'cubic-bezier(.18,.6,.12,1)', fill: 'forwards' });
  // the ball races the other way round the outer track, then drops in and bounces to rest at the top
  ballWrap.animate([{ transform: 'rotate(120deg)' }, { transform: `rotate(${-360 * 7}deg)` }], { duration: T, easing: 'cubic-bezier(.08,.55,.1,1)', fill: 'forwards' });
  const y = (r) => `translateY(${-r * u}px)`;
  ball.animate([
    { transform: y(137) }, { transform: y(137), offset: 0.5 },
    { transform: y(126), offset: 0.6 }, { transform: y(133), offset: 0.64 },
    { transform: y(116), offset: 0.72 }, { transform: y(123), offset: 0.76 },
    { transform: y(106), offset: 0.84 }, { transform: y(112), offset: 0.88 },
    { transform: y(R.ball), offset: 0.94 }, { transform: y(R.ball) },
  ], { duration: T, easing: 'linear', fill: 'forwards' });
  // camera: a slow push in toward the top of the wheel, where the ball will land
  const oy = 150 - R.ball; // ball's resting point, in wheel units from the top
  cam.style.transformOrigin = `50% ${(oy / 300) * 100}%`;
  cam.animate([
    { transform: 'scale(.92)' }, { transform: 'scale(1)', offset: 0.35 },
    { transform: 'scale(1.5)', offset: 0.72 }, { transform: 'scale(2.6)' },
  ], { duration: T, easing: 'ease-in-out', fill: 'forwards' });
  const cap = document.getElementById('rwCap');
  const at = (ms, fn) => setTimeout(fn, reduce ? Math.min(ms, 300) : ms);
  at(T * 0.48, () => { cap.textContent = 'No more bets!'; stage.classList.add('dropping'); });
  // the numbers flicker into deck options, only for the last moments
  at(T * 0.8, () => { svg.classList.add('show-opts'); cap.textContent = ''; });
  at(T + 80, () => {
    svg.querySelector(`.rw-pocket[data-p="${k}"]`)?.classList.add('win');
    stage.classList.add('landed');
    cap.innerHTML = `<b style="color:${RARITY[won.rarity].color}">${won.emoji} ${esc(won.name)}</b>`;
  });
  // final push into the pocket, a flash, then the reveal
  at(T + 900, () => {
    cam.animate([{ transform: 'scale(2.6)' }, { transform: 'scale(7)' }], { duration: 650, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' });
    document.getElementById('rwFlash').animate([{ opacity: 0 }, { opacity: 1, offset: 0.7 }, { opacity: 1 }], { duration: 650, fill: 'forwards' });
  });
  at(T + 1600, () => { host.innerHTML = ''; done(); });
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
        ${canAgain ? `<button class="btn" data-ragain>Spin again · ${SPIN_COST} ${coinSVG('inline')}</button>` : ''}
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
      <div class="gw-lockhero">${coinSVG('hero')}<span class="gw-lock-badge">🔒</span></div>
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

// A deck up close: back and faces, what makes it special, equip, and an effect preview for Legendaries.
function showDetail(id, { S, getNet, toast, rerender, onWallet, $app }) {
  const s = skinById(id);
  const r = RARITY[s.rarity];
  const on = S.wallet?.equipped === id;
  const perks = {
    common: 'A solid-color deck with a framed back.',
    uncommon: 'A patterned back and an accent border on every card.',
    rare: 'Original illustrated back art and themed card faces.',
    epic: 'A premium finish with art on the aces and face cards, a soft shimmer and a themed animation when you play a card.',
    legendary: 'Animated art, sparkling face cards, a themed animation when you play a card and a victory cut-scene when you win.',
  }[s.rarity];
  const host = $app.querySelector('#gwReveal');
  host.innerHTML = `<div class="modal gw-detail" data-dclose style="--rc:${r.color}"><div class="modal-box gw-dbox">
    <div class="gw-rar" style="font-size:.85rem">${r.label}</div>
    <h2>${s.emoji} ${esc(s.name)}</h2>
    <div class="gw-dcards" data-skin="${id}">${backHTML()}${['AS', 'KH', 'QD', 'JC', '7H'].map((c) => cardHTML(c)).join('')}</div>
    <p>${esc(s.desc || '')}</p>
    <p class="muted sm">${perks}${s.effectName ? ` <b style="color:${r.color}">Signature effect: ${esc(s.effectName)}.</b>` : ''}</p>
    <div class="row wrap center">
      ${on ? '<span class="gw-eq">✓ Equipped</span>' : '<button class="btn primary" data-dequip>Equip</button>'}
      ${hasPlay(id) || s.effect ? '<button class="btn" data-dfx>✨ Preview play</button>' : ''}
      ${hasWin(id) ? '<button class="btn" data-dwin>🏆 Preview win</button>' : ''}
      <button class="btn ghost" data-dclose>Close</button>
    </div>
  </div></div>`;
  host.querySelectorAll('[data-dclose]').forEach((el) => el.onclick = (e) => { if (e.target === el) { W.detail = null; host.innerHTML = ''; } });
  const eq = host.querySelector('[data-dequip]');
  if (eq) eq.onclick = async () => {
    try { const n = await getNet(); onWallet(await n.equip(id)); toast(`${s.emoji} ${s.name} equipped!`); W.detail = null; rerender(); }
    catch (e) { toast(e.message); }
  };
  const fx = host.querySelector('[data-dfx]');
  if (fx) fx.onclick = () => previewFx(id, host.querySelector('.gw-dcards'));
  const win = host.querySelector('[data-dwin]');
  if (win) win.onclick = () => previewWin(id);
}
