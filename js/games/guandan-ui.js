// Guandan UI — 掼蛋 means "throw eggs", so: egg players, a nest for a table,
// bombs that crack eggs, and players who hatch into chicks when they go out.
import { esc } from '../cards.js';
import { fx, mark, active, flyBetween, popAt } from '../fx.js';

const GD = () => globalThis.GD;
const RK = (r) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r] || String(r));
const SY = { S: '♠', H: '♥', C: '♣', D: '♦' };
const NAMES = { 1: 'Single', 2: 'Pair', 3: 'Triple', fh: 'Full house', st: 'Straight', tube: 'Tube', plate: 'Plate', bomb: 'Bomb', sf: 'Straight flush', kb: 'Joker bomb' };
const PLACE = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const MEDAL = ['🥇', '🥈', '🥉'];
const TEAM = ['Team Yolk', 'Team Robin'];
const EGG = [ // fill, speckle, outline per team
  ['#fff3c4', '#f4b942', '#e9b949'],
  ['#c9f0f7', '#5fb7cc', '#7fc8d8'],
];

let ui = { sel: new Set(), groups: {}, bySuit: false, prePass: false, queue: [], rects: {}, prev: null, autoSent: null };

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
      ui.queue.push({ t: 'play', seat: ev.seat, ids: ev.ids });
      if (ev.c && ev.c.p) { ui.queue.push({ t: 'bomb', kb: ev.c.t === 'kb' }); mark('shake'); }
    }
    if (ev.t === 'pass') ui.queue.push({ t: 'pass', seat: ev.seat });
    if (ev.t === 'deal') mark('deal');
  }
  if (P) {
    // players hatch when they go out; no pop-ups for the leftover places filled in at the end of the hand
    (pub.out || []).forEach((s, i) => { if (!(P.out || []).includes(s)) { mark('hatch' + s); if (pub.phase === 'play') ui.queue.push({ t: 'hatch', seat: s, place: i }); } });
    if (pub.phase === 'done' && P.phase !== 'done') mark('results');
    if (pub.phase === 'over' && P.phase !== 'over') mark('results');
    if (pub.levels[0] !== P.levels[0]) { ui.lvFrom0 = P.levels[0]; mark('lv0'); }
    if (pub.levels[1] !== P.levels[1]) { ui.lvFrom1 = P.levels[1]; mark('lv1'); }
    if (pub.phase === 'play' && pub.turn === me && (P.turn !== me || P.phase !== 'play')) mark('myturn');
  } else if (priv?.hand?.length >= 27) mark('deal');
  if (ui.handNo !== pub.hand) { ui.handNo = pub.hand; ui.sel = new Set(); ui.prePass = false; }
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
      const from = e.seat === me && ui.rects[e.ids[0]] ? ui.rects[e.ids[0]] : seatEl(e.seat);
      const L = ui.L;
      const html = `<div class="fly-gfan">${e.ids.slice(0, 8).map((id) => card(id, L, { cls: 'sm' })).join('')}</div>`;
      later(() => flyBetween(from, nest, html, { duration: 600, arc: -40 }));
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
    } else if (e.t === 'hatch') {
      later(() => popAt(seatEl(e.seat), `<span class="hatch-pop">🐣 ${PLACE[e.place]}!</span>`, { duration: 1800, offsetY: -36 }), 500);
    }
  });
}

function levelTrack(pub, t) {
  const lv = pub.levels[t];
  const ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  const from = t === 0 ? ui.lvFrom0 : ui.lvFrom1;
  const a = fx('lv' + t, 'a-hopto', 900);
  const pct = (r) => ((ranks.indexOf(r) + 0.5) / ranks.length) * 100;
  return `<div class="lv-row ${pub.decl === t ? 'playing' : ''}">
    <span class="lv-name"><span class="lv-egg">${eggSVG(t)}</span>${TEAM[t].replace('Team ', '')}</span>
    <div class="lv-track">${ranks.map((r) => `<span class="lv-slot ${r <= lv ? 'done' : ''} ${r === 14 ? 'goal' : ''}">${RK(r)}</span>`).join('')}
      <span class="lv-marker ${a.c}" style="${a.s}--from:${from != null ? pct(from) : pct(lv)}%;left:${pct(lv)}%">${eggSVG(t)}</span></div>
    ${pub.decl === t ? '<span class="lv-tag">playing</span>' : ''}
  </div>`;
}

export function render(root, ctx) {
  const { pub, priv, mySeat, send, isHost, seats } = ctx;
  const me = mySeat ?? 0;
  const n = pub.n;
  const L = pub.L;
  ui.L = L;
  const names = pub.names;
  const hand = priv?.hand || [];
  if (root.querySelector('.gd-hand')) {
    ui.rects = {};
    root.querySelectorAll('.gd-hand [data-id]').forEach((el) => { ui.rects[el.dataset.id] = el.getBoundingClientRect(); });
  }
  detect(pub, priv, me);
  for (const id of [...ui.sel]) if (!hand.includes(id)) ui.sel.delete(id);
  const team = (s) => s % 2;
  const playing = pub.phase === 'play';
  const myTurn = playing && pub.turn === me;

  // pre-pass: pass automatically when my turn comes and there's something to beat
  if (ui.prePass && myTurn && pub.last && ui.autoSent !== pub.lastEvent?.k) {
    ui.autoSent = pub.lastEvent?.k;
    ui.prePass = false;
    setTimeout(() => send({ type: 'pass' }), 350);
  }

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
      <div class="gs-name">${esc(names[s])}${s === me ? ' <small>(you)</small>' : ''}${seats?.[s]?.bot ? ' 🤖' : ''}</div>
      ${passed ? `<div class="gs-note">${auto ? 'auto-pass' : 'pass'}</div>` : ''}${pay ? '<div class="gs-note">picking tribute…</div>' : ''}${back ? '<div class="gs-note">giving back…</div>' : ''}
    </div>`;
  }).join('');

  // ---------- nest (middle of the table) ----------
  let nestIn = '';
  const shake = fx('shake', 'a-shake', 600, 450);
  if (pub.phase === 'return') nestIn = '<div class="nest-who">🎁 Tribute time</div><div class="nest-sub">best card to the winners,<br>one card back</div>';
  else if (playing && pub.last) {
    const ids = pub.last.ids;
    nestIn = `<div class="nest-cards" style="--k:${ids.length}">${ids.map((id) => card(id, L, { cls: 'md' })).join('')}</div>
      <div class="nest-who"><b>${pub.last.seat === me ? 'You' : esc(names[pub.last.seat])}</b> · ${comboText(pub.last.c)}</div>`;
  } else if (playing) nestIn = `<div class="nest-who">${pub.turn === me ? '<b>You</b> lead' : `<b>${esc(names[pub.turn])}</b> leads`}</div><div class="nest-sub">play anything!</div>`;
  else if (pub.phase === 'done' || pub.phase === 'over') nestIn = '<div class="nest-who">Hand over!</div>';

  // ---------- status + controls ----------
  const sel = [...ui.sel];
  const table = pub.last ? pub.last.c : null;
  let preview = '';
  if (sel.length && playing) {
    const all = GD().analyze(sel, L, n);
    const ok = GD().choose(sel, L, myTurn ? table : null, n);
    if (!all.length) preview = '<span class="pv bad">Not a valid combination</span>';
    else if (myTurn && !ok) preview = `<span class="pv bad">${comboText(all[0])} doesn’t beat the table</span>`;
    else preview = `<span class="pv ok">✓ ${comboText((ok || all[0]))}</span>`;
  }
  let controls = '';
  let status = '';
  if (pub.phase === 'return') {
    if (priv?.payOpts) status = '🎁 <b>Pay tribute:</b> tap one of your highest cards (outlined) to give it away.';
    else if (priv?.returnable) status = '🎁 <b>Give a card back:</b> tap a card of 10 or lower (no jokers or wilds).';
    else status = 'Waiting for the tribute to finish…';
  } else if (playing) {
    if (myTurn) status = pub.last ? `<b class="gold">Your turn!</b> Beat the ${comboText(pub.last.c).toLowerCase()} or pass.` : '<b class="gold">Your lead!</b> Play any combination.';
    else if (pub.out.includes(me)) status = `You’re out (${PLACE[pub.out.indexOf(me)]})! Cheer on your team 🐣`;
    else status = `Waiting for <b>${esc(names[pub.turn])}</b>…`;
    const canPass = myTurn && !!pub.last;
    controls = `<div class="gd-controls">
      <button class="btn primary" data-act="play" ${myTurn && sel.length ? '' : 'disabled'}>Play</button>
      <button class="btn" data-act="pass" ${canPass ? '' : 'disabled'}>Pass</button>
      ${!myTurn && !pub.out.includes(me) ? `<button class="btn ${ui.prePass ? 'on' : ''}" data-act="prepass" title="Pass automatically when your turn comes">${ui.prePass ? '✓ Pre-pass on' : 'Pre-pass'}</button>` : ''}
      <button class="btn ghost" data-act="clear" ${sel.length ? '' : 'disabled'}>Clear</button>
      <button class="btn ghost" data-act="group" ${sel.length > 1 ? '' : 'disabled'}>Group</button>
      <button class="btn ghost" data-act="ungroup">Ungroup</button>
      <button class="btn ghost" data-act="sort">${ui.bySuit ? 'Sort: suit' : 'Sort: rank'}</button>
    </div>`;
  }

  // ---------- my hand ----------
  const sortIds = (ids) => {
    const s = GD().sortHand(ids, L);
    if (!ui.bySuit) return s;
    const O = 'JHSDC';
    return s.sort((a, b) => {
      const A = GD().P(a), B = GD().P(b);
      const ka = A.s === 'J' || GD().isWild(A, L) ? -1 : O.indexOf(A.s), kb = B.s === 'J' || GD().isWild(B, L) ? -1 : O.indexOf(B.s);
      return ka - kb || (ka === -1 ? 0 : B.r - A.r);
    });
  };
  const gkey = `h${pub.hand}`;
  const groups = (ui.groups[gkey] || []).map((g) => g.filter((id) => hand.includes(id))).filter((g) => g.length);
  ui.groups[gkey] = groups;
  const grouped = new Set(groups.flat());
  const loose = sortIds(hand.filter((id) => !grouped.has(id)));
  const payOpts = priv?.payOpts || null;
  const retOK = priv?.returnable ? new Set(priv.returnable) : null;
  const optMatch = (id) => payOpts && payOpts.some((o) => { const a = GD().P(o), b = GD().P(id); return a.s === b.s && a.r === b.r; });
  const dealing = fx('deal', 'x', 1600).c;
  let idx = 0;
  const cardIn = (id) => {
    const i = idx++;
    const d = dealing ? fx('deal', 'a-deal', 450, Math.min(i * 35, 900)) : { c: '', s: '' };
    let cls = ui.sel.has(id) ? 'sel' : '';
    if (pub.phase === 'return') cls = optMatch(id) || (retOK && retOK.has(id)) ? 'opt' : 'dim';
    return `<div class="gh-slot ${d.c}" style="${d.s}">${card(id, L, { cls })}</div>`;
  };
  const handHTML = groups.map((g) => `<div class="grp">${sortIds(g).map(cardIn).join('')}</div>`).join('') + loose.map(cardIn).join('');

  // ---------- history ----------
  const hist = (pub.log || []).slice().reverse().map((e) => `<li><b>${e.seat === me ? 'You' : esc(names[e.seat])}</b>: ${comboText(e.c)} <span class="hist-cards">${e.ids.map((id) => shortCard(id, L)).join(' ')}</span></li>`).join('');

  // ---------- modals ----------
  let modal = '';
  if ((pub.phase === 'done' || pub.phase === 'over') && pub.result) {
    const r = pub.result;
    const m = fx('results', 'a-pop', 500);
    const rows = r.out.map((s, i) => { const a = fx('results', 'a-slide', 450, 250 + i * 110); return `<li class="${a.c} team${team(s)}" style="${a.s}"><span class="rp">${MEDAL[i] || PLACE[i]}</span><span class="r-egg">${chickSVG(team(s))}</span><b>${esc(names[s])}</b><span class="muted">${TEAM[team(s)]}</span></li>`; }).join('');
    const over = pub.phase === 'over';
    const winTeam = over ? pub.winner : r.T;
    modal = `<div class="modal"><div class="modal-box gd-modal ${m.c}" style="${m.s}">
      <div class="gd-win-eggs">${[0, 1, 2].map((i) => `<span style="--d:${i * 0.15}s">${over ? chickSVG(winTeam) : eggSVG(winTeam)}</span>`).join('')}</div>
      <h3>${over ? `🏆 ${TEAM[winTeam]} wins the game!` : `${TEAM[r.T]} wins hand ${pub.hand}!`}</h3>
      <p class="center">${over ? 'They won a hand at level A. Egg-cellent!' : `Level ${RK(r.before)} → <b>${RK(r.after)}</b> (+${r.up})${r.T === 0 ? ' 🟡' : ' 🔵'}`}</p>
      <ol class="finish">${rows}</ol>
      ${over ? (isHost ? '<button class="btn primary" data-act="restart">Play again</button>' : '<p class="muted center">Waiting for the host to start a new game.</p>') : '<button class="btn primary" data-act="next">Deal next hand</button>'}
    </div></div>`;
  }

  if (!root.querySelector('.gd-body')) root.innerHTML = '<div class="gd"><div class="gd-body"></div><div class="gd-modal-host"></div></div>';
  root.querySelector('.gd-body').innerHTML = `
    <div class="gd-top"><span>Hand ${pub.hand} · playing <b>${RK(L)}s</b> · wild <b class="wildtxt">♥${RK(L)}</b></span><span class="muted">${n} players · ${n / 2} decks</span></div>
    <div class="levels">${levelTrack(pub, 0)}${levelTrack(pub, 1)}</div>
    <div class="gd-table n${n}">
      <div class="nest ${shake.c}" style="${shake.s}"><div class="nest-inner">${nestIn}</div></div>
      ${seatHTML}
    </div>
    <div class="gd-status">${status}</div>
    ${preview ? `<div class="gd-preview">${preview}</div>` : ''}
    ${controls}
    <div class="gd-hand ${myTurn ? 'my-turn' : ''}">${handHTML}</div>
    ${hist ? `<details class="gd-hist"><summary>Recent plays</summary><ul>${hist}</ul></details>` : ''}`;
  const host = root.querySelector('.gd-modal-host');
  if (host._html !== modal) { host.innerHTML = modal; host._html = modal; }
  runQueue(root, me);

  root.onclick = (e) => {
    const cardEl = e.target.closest('.gd-hand [data-id]');
    if (cardEl) {
      const id = cardEl.dataset.id;
      if (pub.phase === 'return') {
        if (payOpts && optMatch(id)) send({ type: 'pay', id });
        else if (retOK && retOK.has(id)) send({ type: 'giveBack', id });
        return;
      }
      const g = groups.find((x) => x.includes(id));
      const ids = g || [id];
      const on = !ui.sel.has(id);
      ids.forEach((x) => (on ? ui.sel.add(x) : ui.sel.delete(x)));
      render(root, ctx);
      return;
    }
    const t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    const a = t.dataset.act;
    if (a === 'play') { const ids = [...ui.sel]; ui.sel = new Set(); send({ type: 'play', ids }); }
    else if (a === 'pass') { ui.sel = new Set(); send({ type: 'pass' }); }
    else if (a === 'prepass') { ui.prePass = !ui.prePass; render(root, ctx); }
    else if (a === 'clear') { ui.sel = new Set(); render(root, ctx); }
    else if (a === 'group') { const ids = [...ui.sel]; ui.groups[gkey] = [...groups.map((g) => g.filter((x) => !ui.sel.has(x))).filter((g) => g.length), ids]; ui.sel = new Set(); render(root, ctx); }
    else if (a === 'ungroup') { ui.groups[gkey] = ui.sel.size ? groups.filter((g) => !g.some((x) => ui.sel.has(x))) : []; ui.sel = new Set(); render(root, ctx); }
    else if (a === 'sort') { ui.bySuit = !ui.bySuit; render(root, ctx); }
    else if (a === 'next') send({ type: 'next' });
    else if (a === 'restart') send({ type: 'restart' });
  };
}
