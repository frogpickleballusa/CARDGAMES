import gongzhu from './games/gongzhu.js';
import literature from './games/literature.js';
import secrethitler from './games/secrethitler.js';
import tunk from './games/tunk.js';
import guandan from './games/guandan.js';
import napoleon from './games/napoleon.js';
import { HAT, BEE } from './games/napoleon-ui.js';
import { Host } from './host.js';
import { renderPrize, skinById } from './gacha.js';
import { coinSVG, coinBurst } from './coin.js';
import { initSkinFx, victoryFx } from './skinfx.js';
import { esc, cardHTML } from './cards.js';
import { PIG, LAMB } from './games/gongzhu-ui.js';
import { fishSVG, PALETTE } from './games/literature-ui.js';
import { policyCard } from './games/secrethitler-ui.js';

// ---- Add new games here ----
const GAMES = { guandan, gongzhu, literature, secrethitler, tunk, napoleon };

const BOT_NAMES = ['Panda Bot', 'Tiger Bot', 'Koi Bot', 'Crane Bot', 'Mochi Bot', 'Lotus Bot', 'Dragon Bot', 'Bao Bot', 'Boba Bot', 'Kimchi Bot'];
const $app = document.getElementById('app');
const $toast = document.getElementById('toast');

let net = null;
async function getNet() {
  if (!net) {
    const mod = await import('./net.js');
    await mod.ensureAuth();
    net = mod;
  }
  return net;
}
let fastMod = null;
const getFast = async () => (fastMod ||= await import('./fast.js'));
// Guests keep only the newest table/hand: updates come by fast lane and by database, in any order.
const seqOf = (x) => (x && typeof x._seq === 'number' ? x._seq : -1);
function takePub(p) { if (p && seqOf(p) >= seqOf(S.pub)) { S.pub = p; return true; } return false; }
function takePriv(v) { if (v && seqOf(v) >= seqOf(S.priv)) { S.priv = v; return true; } return false; }
const myUid = async () => (await (await getNet()).ensureAuth()).id;

const S = {
  screen: 'home', // home | setup | lobby | game
  mode: null, // local | online
  name: localStorage.getItem('cg-name') || '',
  gameId: null,
  setup: null, // {intent:'online'|'local', seats, cfg}
  code: null, room: null, uid: null, isHost: false, mySeat: null,
  seats: [], pub: null, priv: null, host: null, unsub: null,
  lobbySel: null, menu: false, rulesFor: null,
};

function toast(msg, ms = 2600) {
  $toast.textContent = msg;
  $toast.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $toast.classList.remove('show'), ms);
}

let raf = null;
function rerender() {
  if (raf) return;
  raf = requestAnimationFrame(() => { raf = null; render(); });
}

function render() {
  document.body.dataset.game = S.screen === 'game' ? S.gameId : '';
  // at the table every player's cards are shown in their own deck (the game marks whose cards are whose);
  // anything that belongs to nobody stays plain
  document.body.dataset.skin = 'classic'; // decks are only ever shown inside their own marked area, never page-wide
  if (S.screen === 'home') renderHome();
  else if (S.screen === 'prize') renderPrize($app, { S, shell, bindNav, getNet, toast, rerender, onWallet });
  else if (S.screen === 'setup') renderSetup();
  else if (S.screen === 'lobby') renderLobby();
  else if (S.screen === 'game') renderGame();
  renderOverlays();
}

// ---------- overlays (rules + menu) ----------
function renderOverlays() {
  let el = document.getElementById('overlay');
  if (!el) { el = document.createElement('div'); el.id = 'overlay'; document.body.appendChild(el); }
  let html = '';
  if (S.rulesFor) {
    const g = GAMES[S.rulesFor];
    html = `<div class="modal" data-close="rules"><div class="modal-box wide rules"><h3>${g.name} rules</h3>${g.rulesHTML}<button class="btn" data-close="rules">Close</button></div></div>`;
  } else if (S.menu) {
    const g = GAMES[S.gameId];
    const seatRows = S.isHost && S.mode === 'online' ? S.seats.map((s, i) => s ? `<div class="seat-row"><span>${esc(s.name)}${s.bot ? ' <span class="tag bot">BOT</span>' : ''}</span>${i === S.mySeat ? '<span class="muted">you</span>' : s.uid ? `<button class="btn xs" data-botseat="${i}:${s.bot ? 0 : 1}">${s.bot ? 'Give back to player' : 'Bot takes over'}</button>` : ''}</div>` : '').join('') : '';
    html = `<div class="modal" data-close="menu"><div class="modal-box">
      <h3>${g.name}${S.code ? ` · Room ${S.code}` : ''}</h3>
      <button class="btn" data-menu="rules">Rules</button>
      ${S.code ? '<button class="btn" data-menu="invite">Copy invite link</button>' : ''}
      ${seatRows ? `<h4>Seats</h4><p class="muted sm">If someone drops out, a bot can play for them.</p>${seatRows}` : ''}
      <button class="btn danger" data-menu="leave">Leave game</button>
      ${S.isHost && S.mode === 'online' ? '<p class="muted sm">You’re the host. The game runs on your device, so it pauses if you leave. Come back with the same link to resume.</p>' : ''}
      <button class="btn" data-close="menu">Close</button>
    </div></div>`;
  }
  el.innerHTML = html;
  el.onclick = async (e) => {
    const t = e.target.closest('[data-close],[data-menu],[data-botseat]');
    if (!t) return;
    if (t.dataset.close && (t.tagName === 'BUTTON' || e.target === t)) { S.rulesFor = null; S.menu = false; render(); }
    else if (t.dataset.menu === 'rules') { S.menu = false; S.rulesFor = S.gameId; render(); }
    else if (t.dataset.menu === 'invite') copyInvite();
    else if (t.dataset.menu === 'leave') { S.menu = false; await leave(); }
    else if (t.dataset.botseat) { const [i, b] = t.dataset.botseat.split(':').map(Number); S.host?.setBot(i, !!b); }
  };
}

// ---------- coins & skins ----------
// Coins and deck skins are only for players signed in with their email.
const signedIn = () => S.account && !S.account.anon;
function mySkin() {
  if (S.account?.anon) return 'classic';
  return S.wallet?.equipped || localStorage.getItem('cg-skin') || 'classic';
}
function coinPill() {
  if (S.account?.anon) return `<button class="coin-pill" data-nav="prize" title="Sign in to collect coins">${coinSVG()} Sign in</button>`;
  return `<button class="coin-pill" data-nav="prize" title="Prize wheel">${coinSVG()}<span id="coinN">${S.wallet ? S.wallet.coins : '…'}</span></button>`;
}
function onWallet(w, quiet = false) {
  S.wallet = { ...(S.wallet || {}), ...w };
  if (S.wallet.equipped) localStorage.setItem('cg-skin', S.wallet.equipped);
  if (!quiet || S.screen !== 'prize') rerender();
}
async function loadWallet() {
  try {
    const n = await getNet();
    await n.ensureAuth();
    S.account = n.account();
    if (S.account.anon) {
      // just added an email? the saved sign-in may still say "guest", so refresh it once
      await n.refresh().catch(() => {});
      S.account = n.account();
    }
    if (S.account.anon) { S.wallet = null; localStorage.removeItem('cg-skin'); rerender(); return; }
    onWallet(await n.wallet());
  } catch (e) {
    if (/sign in/i.test(e.message || '')) { try { const n = await getNet(); await n.refresh(); onWallet(await n.wallet()); } catch (e2) { /* shown later */ } }
  }
}
// When a game finishes, collect coins once (the server works out the amount from the final standings).
const claimed = new Set(JSON.parse(localStorage.getItem('cg-claimed') || '[]'));
const celebrated = new Set();
async function checkCoins(tries = 0) {
  const p = S.pub;
  if (!p?._standings || !p._gid || S.mySeat == null || S.mySeat < 0) return;
  // legendary decks: a victory effect when you win (Eternal Eclipse, World Tree)
  if (p._standings[S.mySeat] === 1 && !celebrated.has(p._gid)) { celebrated.add(p._gid); setTimeout(() => victoryFx(mySkin()), 1800); }
  const key = `${S.code || 'practice'}:${p._gid}`;
  if (claimed.has(key)) return;
  claimed.add(key);
  if (!signedIn()) {
    if (S.account) toast('🪙 Sign in with your email (the 🪙 button on the home screen) to earn coins for your games!', 5000);
    return;
  }
  try {
    const n = await getNet();
    const r = S.mode === 'online' ? await n.claim(S.code) : await n.claimPractice(p._standings[S.mySeat] || 2, Math.max(...p._standings));
    localStorage.setItem('cg-claimed', JSON.stringify([...claimed].slice(-50)));
    if (r.coins != null) onWallet({ coins: r.coins }, true);
    if (r.amount > 0) {
      coinBurst(innerWidth / 2, innerHeight * 0.45, Math.min(14, 4 + Math.round(r.amount / 6)));
      toast(`🪙 +${r.amount} coins${r.bots ? ' (bot game)' : ''}! Spin the prize wheel from the home screen.`, 5000);
      const pill = document.getElementById('coinN');
      if (pill) pill.textContent = S.wallet.coins;
    } else if (r.cooldown) toast('🪙 Bot games pay coins at most once every 2 minutes.', 4000);
    else if (r.capped) toast('🪙 You’ve hit today’s limit for practice coins. Play with friends for more!', 4500);
  } catch (e) {
    // the host may still be saving the final result: try again shortly
    claimed.delete(key);
    if (/game_not_over/.test(e.message) && tries < 6) setTimeout(() => checkCoins(tries + 1), 1500);
    else if (/sign in/i.test(e.message) && tries < 1) { try { await (await getNet()).refresh(); } catch (e2) { /* ignore */ } setTimeout(() => checkCoins(tries + 1), 300); }
    else if (!/game_not_over/.test(e.message)) toast('🪙 Couldn’t collect your coins: ' + e.message, 5000);
  }
}

function shell(title, body, opts = {}) {
  return `<header class="top">
    ${opts.back ? '<button class="btn sm ghost" data-nav="home">← Home</button>' : '<span class="brand"><img src="icons/logo.svg" alt="" class="brand-logo"> Card Night</span>'}
    <span class="title">${title}</span>
    ${opts.coins ? coinPill() : opts.menu ? `<span class="top-actions">${opts.pause ? '<button class="btn sm ghost pause-btn" data-nav="pause" title="Pause the game for everyone">⏸</button>' : ''}<button class="btn sm ghost" data-nav="menu">☰</button></span>` : opts.coins === false ? '' : '<span></span>'}
  </header><main>${body}</main>`;
}

function bindNav() {
  $app.querySelectorAll('[data-nav]').forEach((b) => b.onclick = async () => {
    if (b.dataset.nav === 'home') await leave();
    if (b.dataset.nav === 'menu') { S.menu = true; render(); }
    if (b.dataset.nav === 'prize') { S.screen = 'prize'; render(); loadWallet(); }
    if (b.dataset.nav === 'pause' && S.pub) send({ type: S.pub._pause ? '_resume' : '_pause' });
  });
}

// ---------- home ----------
// Little illustrations for each game's card on the home screen (all original artwork).
const TILE_ART = {
  gongzhu: () => `<div class="art-gz"><span class="art-card c1">${cardHTML('QS', { small: true })}</span><span class="art-card c2">${cardHTML('JD', { small: true })}</span>
    <span class="art-critter pig">${PIG}</span><span class="art-critter lamb">${LAMB}</span></div>`,
  literature: () => `<div class="art-lit"><div class="art-shelf">${['#3b4f7a', '#a23b4b', '#3f7a4f', '#c9862f', '#6b4c9a'].map((c, i) => `<i style="--c:${c};--h:${[52, 44, 56, 48, 40][i]}px"></i>`).join('')}</div>
    <span class="art-fish f1">${fishSVG(PALETTE[0][0])}</span><span class="art-fish f2">${fishSVG(PALETTE[1][1])}</span><span class="art-bub"><i></i><i></i><i></i></span></div>`,
  secrethitler: () => `<div class="art-sh"><span class="art-pol p1">${policyCard('L')}</span><span class="art-pol p2">${policyCard('F')}</span>
    <span class="art-ballot ja">JA!</span><span class="art-ballot nein">NEIN</span></div>`,
  guandan: () => `<div class="art-gd"><span class="art-nest"></span>${['y', 'b', 'y'].map((t, i) => `<span class="art-egg e${i}"><svg viewBox="0 0 68 80"><path d="M34 3C17 3 5 29 5 48c0 17 13 29 29 29s29-12 29-29C63 29 51 3 34 3z" fill="${t === 'y' ? '#fff3c4' : '#c9f0f7'}" stroke="${t === 'y' ? '#e9b949' : '#7fc8d8'}" stroke-width="2.5"/><ellipse cx="26" cy="40" rx="3.2" ry="4" fill="#3b2a22"/><ellipse cx="42" cy="40" rx="3.2" ry="4" fill="#3b2a22"/><circle cx="18" cy="48" r="4" fill="#ff9fb0" opacity=".55"/><circle cx="50" cy="48" r="4" fill="#ff9fb0" opacity=".55"/><path d="M29 47q5 5 10 0" stroke="#3b2a22" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg></span>`).join('')}<span class="art-chick">🐣</span></div>`,
  napoleon: () => `<div class="art-np"><span class="art-np-card">${cardHTML('AS', { small: true })}</span><span class="art-np-hat">${HAT}</span><span class="art-np-bee b1">${BEE}</span><span class="art-np-bee b2">${BEE}</span><span class="art-np-medal">🎖️</span></div>`,
  tunk: () => `<div class="art-tk"><span class="art-neon">TUNK!</span><span class="art-fan">${['AH', '2S', '3D'].map((c, i) => `<span style="--k:${i - 1}">${cardHTML(c, { small: true })}</span>`).join('')}</span><span class="art-note">♪</span><span class="art-note n2">♫</span></div>`,
};
const playersText = (g) => (g.seatOptions.length > 1 ? `${g.seatOptions[0]}–${g.seatOptions[g.seatOptions.length - 1]} players` : `${g.seatOptions[0]} players`);
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (S.screen === 'home') render(); });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

function renderHome() {
  const params = new URLSearchParams(location.search);
  const pending = params.get('room') || '';
  const enter = !S.homeAnimated;
  S.homeAnimated = true;
  const suits = Array.from({ length: 16 }, (_, i) => `<span style="--x:${(i * 61) % 100}%;--d:${(i * 1.7) % 14}s;--t:${12 + (i % 5) * 3}s;--s:${0.8 + (i % 4) * 0.35}" class="${i % 2 ? 'red' : ''}">${'♠♥♣♦'[i % 4]}</span>`).join('');
  let install = '';
  if (!isStandalone()) {
    if (installEvt) install = '<button class="btn install-btn" id="installBtn">📲 Install the Card Night app</button>';
    else if (isIOS()) install = '<p class="install-tip">📲 Get the app: tap <b>Share</b> → <b>Add to Home Screen</b></p>';
  }
  $app.innerHTML = shell('', `
    <div class="suit-sky" aria-hidden="true">${suits}</div>
    <section class="hero ${enter ? 'enter' : ''}">
      <img src="icons/logo.svg" alt="Card Night logo" class="hero-logo" id="heroLogo">
      <h1 class="shimmer">Card Night</h1>
      <p class="tagline">Pick a game, invite your friends, and let bots fill any empty seats.</p>
    </section>
    <div class="welcome ${enter ? 'enter' : ''}" style="--i:1">
      <div class="welcome-top"><span class="wave">${S.name ? `Hi, <b>${esc(S.name)}</b>!` : 'Hi there!'}</span> <span class="hand-wave">👋</span></div>
      <div class="field"><label>Your name</label><input id="name" maxlength="20" value="${esc(S.name)}" placeholder="e.g. Sunny"></div>
      <div class="join-box">
        <input id="code" maxlength="6" placeholder="ROOM CODE" value="${esc(pending.toUpperCase())}" autocapitalize="characters">
        <button class="btn primary" id="joinBtn">Join room</button>
      </div>
      ${install}
    </div>
    <h2 class="section-title ${enter ? 'enter' : ''}" style="--i:2">Choose a game</h2>
    <div class="tiles2">${Object.values(GAMES).map((g, i) => `
      <div class="tile2 t-${g.id} ${enter ? 'enter' : ''}" style="--i:${i + 3}">
        <div class="tile-art">${TILE_ART[g.id] ? TILE_ART[g.id]() : ''}</div>
        <div class="tile-body">
          <div class="tile-head"><h2>${g.name}</h2><span class="sub">${g.subtitle}</span></div>
          <p>${g.blurb}</p>
          <div class="tile-meta"><span>👥 ${playersText(g)}</span><span>🤖 bots welcome</span></div>
          <div class="row wrap">
            <button class="btn primary" data-new="${g.id}">Create room</button>
            <button class="btn" data-practice="${g.id}">Practice</button>
            <button class="btn ghost" data-rules="${g.id}">Rules</button>
          </div>
        </div>
      </div>`).join('')}
    </div>
    <p class="footer-note">Made for game night 🃏</p>`, { coins: true });
  bindNav();
  const logo = document.getElementById('heroLogo');
  logo.onclick = () => { logo.classList.remove('boing'); void logo.offsetWidth; logo.classList.add('boing'); };
  const ib = document.getElementById('installBtn');
  if (ib) ib.onclick = async () => { installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; render(); };
  const nameEl = document.getElementById('name');
  nameEl.oninput = () => {
    S.name = nameEl.value.trim(); localStorage.setItem('cg-name', S.name);
    const w = $app.querySelector('.wave'); if (w) w.innerHTML = S.name ? `Hi, <b>${esc(S.name)}</b>!` : 'Hi there!';
  };
  const needName = () => {
    if (!S.name) { toast('Enter your name first'); nameEl.focus(); return true; }
    return false;
  };
  document.getElementById('joinBtn').onclick = async () => {
    if (needName()) return;
    const code = document.getElementById('code').value.trim().toUpperCase();
    if (!code) return toast('Enter a room code');
    await joinByCode(code);
  };
  $app.querySelectorAll('[data-new],[data-practice]').forEach((b) => b.onclick = () => {
    if (needName()) return;
    const id = b.dataset.new || b.dataset.practice;
    const g = GAMES[id];
    S.gameId = id;
    S.setup = { intent: b.dataset.new ? 'online' : 'local', seats: g.defaultSeats, cfg: g.defaultCfg(), mySeat: 0 };
    S.screen = 'setup';
    render();
  });
  $app.querySelectorAll('[data-rules]').forEach((b) => b.onclick = () => { S.rulesFor = b.dataset.rules; render(); });
}

// ---------- setup ----------
function cfgFieldsHTML(g, cfg, disabled = false) {
  return g.cfgFields.map((f) => `<div class="field"><label>${f.label}</label>
    <select data-cfg="${f.key}" ${disabled ? 'disabled' : ''}>${f.options.map(([v, l]) => `<option value='${JSON.stringify(v)}' ${JSON.stringify(cfg[f.key]) === JSON.stringify(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('');
}

function renderSetup() {
  const g = GAMES[S.gameId];
  const st = S.setup;
  $app.innerHTML = shell(g.name, `
    <div class="card-panel">
      <h3>${st.intent === 'online' ? 'New room' : 'Practice game'} · ${g.name}</h3>
      ${g.seatOptions.length > 1 ? `<div class="field"><label>Players</label><select id="seats">${g.seatOptions.map((n) => `<option ${n === st.seats ? 'selected' : ''}>${n}</option>`).join('')}</select></div>` : `<p class="muted">${g.seatOptions[0]} players</p>`}
      ${seatPickHTML(g, st)}
      ${cfgFieldsHTML(g, st.cfg)}
      <button class="btn primary big" id="go">${st.intent === 'online' ? 'Create room' : 'Start practice'}</button>
      ${st.intent === 'local' ? '<p class="muted sm">You play with bots on this device. No internet needed.</p>' : ''}
    </div>`, { back: true });
  bindNav();
  const seatsEl = document.getElementById('seats');
  if (seatsEl) seatsEl.onchange = () => { st.seats = +seatsEl.value; if (st.mySeat >= st.seats) st.mySeat = 0; renderSetup(); };
  $app.querySelectorAll('[data-pick]').forEach((b) => b.onclick = () => { st.mySeat = +b.dataset.pick; renderSetup(); });
  $app.querySelectorAll('[data-cfg]').forEach((el) => el.onchange = () => { st.cfg[el.dataset.cfg] = JSON.parse(el.value); });
  document.getElementById('go').onclick = () => (st.intent === 'online' ? createOnline() : startLocal());
}

// Pick your seat (and so your team) before the game starts.
function seatPickHTML(g, st) {
  if (g.teamOf(0) == null) return '';
  const btns = Array.from({ length: st.seats }, (_, i) => {
    const t = g.teamOf(i, st.cfg, st.seats);
    return `<button class="seat-pick team${t} ${st.mySeat === i ? 'on' : ''}" data-pick="${i}"><span class="team-dot team${t}">${g.teamNames[t]}</span><span>Seat ${i + 1}${st.mySeat === i ? ' · you' : ''}</span></button>`;
  }).join('');
  return `<div class="field"><label>Your seat & team</label><div class="seat-picks">${btns}</div>
    <p class="muted sm">Teammates share a colour.${st.intent === 'online' ? ' Friends can pick their own seats in the room.' : ''}</p></div>`;
}

// ---------- local practice ----------
function startLocal() {
  const g = GAMES[S.gameId];
  const n = S.setup.seats;
  const me = Math.min(S.setup.mySeat || 0, n - 1);
  const bots = BOT_NAMES.slice(0, n - 1).map((name) => ({ name, bot: true }));
  const seats = Array.from({ length: n }, (_, i) => (i === me ? { name: S.name, bot: false } : bots.shift()));
  S.mode = 'local';
  S.seats = seats;
  S.mySeat = me;
  S.isHost = true;
  S.code = null;
  S.host = new Host({
    game: g, seats, cfg: S.setup.cfg, mySeat: me,
    onView: (pub, priv, seatsNow) => { S.pub = pub; S.priv = priv; S.seats = seatsNow; rerender(); },
    onError: toast, skin: mySkin(),
  });
  S.screen = 'game';
  S.host.start();
}

// ---------- online ----------
function randomCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  return Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
}

async function createOnline() {
  const g = GAMES[S.gameId];
  try {
    const n = await getNet();
    S.uid = await myUid();
    const seats = Array(S.setup.seats).fill(null);
    seats[Math.min(S.setup.mySeat || 0, S.setup.seats - 1)] = { uid: S.uid, name: S.name, bot: false };
    let room = null;
    for (let i = 0; i < 4 && !room; i++) {
      try { room = await n.createRoom(randomCode(), g.id, S.setup.cfg, seats); }
      catch (e) { if (!/taken/.test(e.message) || i === 3) throw e; }
    }
    await enterRoom(room);
  } catch (e) { toast('Could not create room: ' + e.message); }
}

async function joinByCode(code) {
  try {
    const n = await getNet();
    S.uid = await myUid();
    const room = await n.joinRoom(code, S.name);
    await enterRoom(room);
  } catch (e) { toast(e.message); history.replaceState(null, '', location.pathname); }
}

async function enterRoom(room) {
  const n = await getNet();
  S.mode = 'online';
  S.room = room;
  S.code = room.code;
  S.gameId = room.game;
  S.seats = room.seats;
  S.isHost = room.host_uid === S.uid;
  S.mySeat = room.seats.findIndex((s) => s && s.uid === S.uid);
  history.replaceState(null, '', `${location.pathname}?room=${room.code}`);
  S.unsub?.();
  S.unsub = n.subscribe(room.code, {
    onRoom: onRoomUpdate,
    onView: (row) => { if (row.seat === S.mySeat && takePriv(row.view)) rerender(); },
    onAction: S.isHost ? (row) => S.host?.remote(row) : null,
  });
  S.fast?.stop();
  S.fast = null;
  try {
    const { Fast } = await getFast();
    const code = room.code;
    S.fast = new Fast({
      code, uid: S.uid, isHost: S.isHost,
      onUp: (uid, action) => S.host?.fastAction(uid, action),
      onDown: (pub, view) => { if (S.code !== code || S.isHost) return; const a = takePub(pub), b = takePriv(view); if (a || b) rerender(); },
    });
    S.fast.start().catch((e) => console.warn('fast lane off', e)); // connects in the background
    if (S.host) S.host.fast = S.fast;
  } catch (e) { console.warn('fast lane off', e); S.fast = null; }
  if (room.status === 'playing') await enterGame(room);
  else { S.screen = 'lobby'; render(); }
}

async function enterGame(room) {
  const n = await getNet();
  const g = GAMES[room.game];
  S.screen = 'game';
  if (S.isHost) {
    if (!S.host) {
      S.host = new Host({
        game: g, code: room.code, net: n, fast: S.fast, seats: room.seats, cfg: room.cfg, mySeat: S.mySeat,
        onView: (pub, priv, seatsNow) => { S.pub = pub; S.priv = priv; S.seats = seatsNow; rerender(); },
        onError: toast, skin: mySkin(),
      });
      const full = await n.fetchPrivate(room.code);
      if (full) await S.host.resume(full);
      else await S.host.start();
    }
  } else {
    takePub(room.pub);
    const v = await n.fetchMyView(room.code);
    if (v) takePriv(v.view);
  }
  render();
}

function onRoomUpdate(row) {
  const wasLobby = S.screen === 'lobby';
  S.room = row;
  if (!S.host) S.seats = row.seats;
  S.mySeat = row.seats.findIndex((s) => s && s.uid === S.uid);
  if (row.status === 'lobby' && S.mySeat < 0 && !S.isHost) {
    toast('You were removed from the room');
    leave();
    return;
  }
  if (row.status === 'playing') {
    if (wasLobby) { enterGame(row); return; }
    if (!S.isHost) takePub(row.pub);
  }
  rerender();
}

async function refresh() {
  if (S.mode !== 'online' || !S.code) return;
  const n = await getNet();
  try {
    const room = await n.fetchRoom(S.code);
    if (!room) return;
    if (S.isHost && S.host?.full) {
      const rows = await n.fetchActions(S.code, S.host.full._lastAction || 0);
      for (const r of rows) S.host.remote(r);
      return;
    }
    onRoomUpdate(room);
    if (room.status === 'playing' && !S.isHost) {
      const v = await n.fetchMyView(S.code);
      if (v && takePriv(v.view)) rerender();
    }
  } catch (e) { console.warn(e); }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
setInterval(refresh, 20000);

async function lobbyOp(fn) {
  const n = await getNet();
  for (let i = 0; i < 4; i++) {
    const room = await n.fetchRoom(S.code);
    const next = fn(JSON.parse(JSON.stringify(room.seats)), { ...room.cfg });
    if (!next) return;
    const v = await n.hostSave({ code: S.code, ver: room.ver, seats: next.seats || null, cfg: next.cfg || null });
    if (v !== -1) return;
  }
  toast('Room was busy, try again');
}

function copyInvite() {
  const url = `${location.origin}${location.pathname}?room=${S.code}`;
  navigator.clipboard?.writeText(url).then(() => toast('Invite link copied'), () => prompt('Copy this link', url));
}

function renderLobby() {
  const g = GAMES[S.gameId];
  const room = S.room;
  const seats = room.seats;
  const used = new Set(seats.filter(Boolean).map((s) => s.name));
  const filled = seats.filter(Boolean).length;
  const seatHTML = seats.map((s, i) => {
    const t = g.teamOf(i, room.cfg, seats.length);
    const teamLbl = t != null ? `<span class="team-dot team${t}">${g.teamNames[t]}</span>` : `<span class="muted">Seat ${i + 1}</span>`;
    let who = s ? `<b>${esc(s.name)}</b>${s.bot ? ' <span class="tag bot">BOT</span>' : ''}${s.uid === room.host_uid ? ' <span class="tag">host</span>' : ''}${s.uid === S.uid ? ' <span class="muted">(you)</span>' : ''}` : '<span class="muted">Open seat</span>';
    let ctl = '';
    if (s?.bot && g.perBotLevel) {
      const lv = s.level || room.cfg?.botLevel || 'medium';
      ctl += S.isHost
        ? `<select class="bot-lv" data-botlv="${i}" aria-label="Bot difficulty"><option value="medium" ${lv === 'medium' ? 'selected' : ''}>Medium</option><option value="hard" ${lv === 'hard' ? 'selected' : ''}>Hard</option><option value="expert" ${lv === 'expert' ? 'selected' : ''}>Expert</option></select>`
        : `<span class="tag">${({ hard: 'Hard', expert: 'Expert' })[lv] || 'Medium'}</span>`;
    }
    if (S.isHost) {
      if (!s) ctl = `<button class="btn xs" data-addbot="${i}">+ Bot</button>`;
      else if (s.uid !== S.uid) ctl += `<button class="btn xs" data-remove="${i}">${s.bot ? 'Remove' : 'Kick'}</button>`;
    }
    if (!S.isHost && (!s || s.bot)) ctl += `<button class="btn xs" data-sit="${i}">Sit here</button>`;
    return `<div class="lobby-seat ${S.lobbySel === i ? 'sel' : ''} ${t != null ? 'team' + t : ''}" ${S.isHost ? `data-seat="${i}"` : ''}>${teamLbl}<div class="who">${who}</div>${ctl}</div>`;
  }).join('');
  $app.innerHTML = shell(g.name, `
    <div class="card-panel center">
      <div class="muted">Room code</div>
      <div class="room-code">${room.code}</div>
      <button class="btn" id="invite">Copy invite link</button>
    </div>
    <div class="card-panel">
      <h3>Players (${filled}/${seats.length})</h3>
      ${g.teamOf(0) != null ? `<p class="muted sm">Teammates share a colour. ${S.isHost ? 'Tap two seats to swap them (tap your own seat, then an open one to move).' : 'Tap “Sit here” to pick your seat and team.'}</p>` : (!S.isHost ? '<p class="muted sm">Tap “Sit here” to pick a seat.</p>' : '')}
      <div class="lobby-seats">${seatHTML}</div>
    </div>
    ${g.cfgFields.length ? `<div class="card-panel">
      <h3>Settings</h3>
      ${cfgFieldsHTML(g, room.cfg, !S.isHost)}
    </div>` : ''}
    ${S.isHost ? `<button class="btn primary big" id="start">${filled < seats.length ? 'Fill open seats with bots & start' : 'Start game'}</button>` : '<p class="center muted">Waiting for the host to start…</p>'}
    <button class="btn ghost" data-rules="${g.id}">Rules</button>
  `, { back: true });
  bindNav();
  document.getElementById('invite').onclick = copyInvite;
  $app.querySelector('[data-rules]').onclick = () => { S.rulesFor = g.id; render(); };
  $app.querySelectorAll('[data-sit]').forEach((b) => b.onclick = async () => {
    b.disabled = true;
    try { const n = await getNet(); const r = await n.pickSeat(S.code, +b.dataset.sit); if (r) onRoomUpdate(r); }
    catch (e) { toast(e.message); b.disabled = false; }
  });
  if (!S.isHost) return;
  $app.querySelectorAll('[data-cfg]').forEach((el) => el.onchange = () => lobbyOp((seats, cfg) => ({ cfg: { ...cfg, [el.dataset.cfg]: JSON.parse(el.value) } })));
  $app.querySelectorAll('[data-addbot]').forEach((b) => b.onclick = (e) => {
    e.stopPropagation();
    const i = +b.dataset.addbot;
    lobbyOp((seats) => {
      if (seats[i]) return null;
      const name = BOT_NAMES.find((n) => !seats.some((s) => s && s.name === n)) || 'Bot';
      seats[i] = { name, bot: true, ...(g.perBotLevel ? { level: room.cfg?.botLevel || 'medium' } : {}) };
      return { seats };
    });
  });
  $app.querySelectorAll('[data-botlv]').forEach((el) => {
    el.onclick = (e) => e.stopPropagation();
    el.onchange = () => {
      const i = +el.dataset.botlv, level = ['hard', 'expert'].includes(el.value) ? el.value : 'medium';
      lobbyOp((seats) => { if (!seats[i]?.bot) return null; seats[i] = { ...seats[i], level }; return { seats }; });
    };
  });
  $app.querySelectorAll('[data-remove]').forEach((b) => b.onclick = (e) => {
    e.stopPropagation();
    const i = +b.dataset.remove;
    lobbyOp((seats) => { seats[i] = null; return { seats }; });
  });
  $app.querySelectorAll('[data-seat]').forEach((el) => el.onclick = () => {
    const i = +el.dataset.seat;
    if (S.lobbySel == null) { S.lobbySel = i; render(); return; }
    const j = S.lobbySel;
    S.lobbySel = null;
    if (i === j) { render(); return; }
    lobbyOp((seats) => { [seats[i], seats[j]] = [seats[j], seats[i]]; return { seats }; });
  });
  document.getElementById('start').onclick = async () => {
    const n = await getNet();
    const fresh = await n.fetchRoom(S.code);
    const seatsNow = fresh.seats.map((s) => s);
    for (let i = 0; i < seatsNow.length; i++) {
      if (!seatsNow[i]) {
        const name = BOT_NAMES.find((nm) => !seatsNow.some((s) => s && s.name === nm)) || 'Bot';
        seatsNow[i] = { name, bot: true, ...(g.perBotLevel ? { level: fresh.cfg?.botLevel || 'medium' } : {}) };
      }
    }
    S.mySeat = seatsNow.findIndex((s) => s && s.uid === S.uid);
    S.seats = seatsNow;
    S.host = new Host({
      game: g, code: S.code, net: n, fast: S.fast, seats: seatsNow, cfg: fresh.cfg, mySeat: S.mySeat,
      onView: (pub, priv, sNow) => { S.pub = pub; S.priv = priv; S.seats = sNow; rerender(); },
      onError: toast, skin: mySkin(),
    });
    S.screen = 'game';
    await S.host.start();
  };
}

// ---------- game ----------
// Finished hands for a recap: the host (or practice) has them on this device; guests read the saved copies.
async function loadRecaps() {
  if (S.host) return S.host.recaps();
  if (!S.code || !S.pub?.gid) return [];
  const n = await getNet();
  const have = new Set(S.pub.recapHands || []);
  return (await n.fetchRecaps(S.code, S.pub.gid)).filter((r) => have.has(r.hand));
}
function send(action) {
  if (S.host) return S.host.local(action);
  // fast lane straight to the host, plus the database as the backup (the host plays it only once)
  const a = { ...action, _n: fastMod ? fastMod.nextNonce() : Date.now() };
  S.fast?.sendAction(a).catch(() => {});
  getNet().then((n) => n.sendAction(S.code, a)).catch((e) => toast('Could not send: ' + e.message));
  // weak connections can swallow a send without an error: if the table hasn't moved in 5 s, send the
  // same move again (it carries the same number, so the host still plays it only once)
  const seq = S.pub?._seq, code = S.code;
  setTimeout(() => {
    if (S.code !== code || S.pub?._seq !== seq) return;
    S.fast?.sendAction(a).catch(() => {});
    getNet().then((n) => n.sendAction(S.code, a)).catch((e) => toast('Could not send: ' + e.message));
  }, 5000);
}

function renderGame() {
  const g = GAMES[S.gameId];
  let root = document.getElementById('game-root');
  if (!root || root.dataset.game !== g.id) {
    $app.innerHTML = shell(`${g.name}${S.code ? ` <span class="muted">· ${S.code}</span>` : ''}`, `<div id="game-root" data-game="${g.id}"></div>`, { back: true, menu: true, pause: true });
    bindNav();
    root = document.getElementById('game-root');
  }
  if (!S.pub) { root.innerHTML = '<p class="center muted">Loading game…</p>'; return; }
  // tell the host which deck this player uses, so everyone sees their cards in it
  if (!S.host && S.mode === 'online' && S.pub._skins && S.mySeat != null && S.pub._skins[S.mySeat] !== mySkin() && S.skinSent !== S.pub._gid + mySkin()) {
    S.skinSent = S.pub._gid + mySkin();
    send({ type: '_skin', skin: mySkin() });
  }
  g.render(root, { pub: S.pub, priv: S.priv, mySeat: S.mySeat, send, isHost: S.isHost, seats: S.seats, recaps: loadRecaps });
  renderPause();
  checkCoins();
}

// ---------- pause (any player can pause or resume, for everyone) ----------
const pauseLayer = document.createElement('div');
pauseLayer.id = 'pauseLayer';
document.body.appendChild(pauseLayer);
let pauseKey = '';
function renderPause() {
  const p = S.screen === 'game' ? S.pub?._pause : null;
  document.body.classList.toggle('paused', !!p);
  const btn = $app.querySelector('[data-nav=pause]');
  if (btn) { btn.textContent = p ? '▶' : '⏸'; btn.title = p ? 'Resume the game' : 'Pause the game for everyone'; }
  const who = p ? (p.by === S.mySeat ? 'You' : esc(S.seats?.[p.by]?.name || 'Someone')) : '';
  const key = p ? `${p.by}:${p.at}` : '';
  if (key === pauseKey) return;
  pauseKey = key;
  pauseLayer.innerHTML = p ? `<div class="pause-box">
      <div class="pause-icon">⏸</div>
      <h3>Game paused</h3>
      <p class="muted">${who} paused the game. Timers and bots are waiting.</p>
      <button class="btn primary big" data-resume>▶ Resume</button>
    </div>` : '';
}
pauseLayer.onclick = (e) => { if (e.target.closest('[data-resume]') && S.pub?._pause) send({ type: '_resume' }); };

async function leave() {
  if (S.mode === 'local') S.host?.stop();
  if (S.mode === 'online') {
    S.host?.stop();
    S.unsub?.();
    S.fast?.stop(); S.fast = null;
    if (S.room?.status === 'lobby' && !S.isHost) { try { await net.leaveRoom(S.code); } catch {} }
  }
  Object.assign(S, { screen: 'home', mode: null, code: null, room: null, host: null, unsub: null, pub: null, priv: null, isHost: false, mySeat: null, lobbySel: null, menu: false });
  history.replaceState(null, '', location.pathname);
  render();
  renderPause();
}

// ---------- "See the table" on results screens ----------
// Hides the results pop-up so everyone can look at the final play; a pill brings it back.
const peekPill = document.createElement('button');
peekPill.id = 'peekPill';
peekPill.className = 'btn primary';
peekPill.textContent = '📋 Show results';
document.body.appendChild(peekPill);
peekPill.onclick = () => document.body.classList.remove('peek');
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-peek]')) { e.stopPropagation(); document.body.classList.add('peek'); }
}, true);
// a new results screen (or leaving the game) always shows normally
new MutationObserver(() => { if (!document.querySelector('#game-root .modal')) document.body.classList.remove('peek'); })
  .observe(document.getElementById('app'), { childList: true, subtree: true });

// ---------- installable web app ----------
if ('serviceWorker' in navigator) {
  // When a new version is published, the new service worker takes over and we reload once to show it.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded || S.screen === 'game') return; // never interrupt a game in progress
    reloaded = true;
    location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  });
}

// ---------- boot ----------
(async function boot() {
  // coming back from an email sign-in link: let Supabase read it before anything changes the URL
  if (/access_token|error_description|type=(signup|email_change|magiclink)/.test(location.hash + location.search)) {
    try { await getNet(); } catch (e) { /* ignore */ }
    if (/error_description/.test(location.hash)) toast(decodeURIComponent((location.hash.match(/error_description=([^&]+)/) || [])[1] || 'Sign-in link expired').replace(/\+/g, ' '), 6000);
    else { try { await (await getNet()).refresh(); } catch (e) { /* ignore */ } toast('✅ Signed in! Your coins and skins are saved to your email.', 5000); }
    history.replaceState(null, '', location.pathname);
  }
  render();
  initSkinFx();
  loadWallet();
  const code = new URLSearchParams(location.search).get('room');
  if (code && S.name) await joinByCode(code.toUpperCase());
  else if (code) toast('Enter your name, then tap Join room');
})();
