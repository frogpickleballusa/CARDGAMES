// LITERATURE (Fish) — engine, bot and UI.
import { SUITS, RANKS, SUIT_SYM, SUIT_NAME, suitOf, rankOf, shuffle, cardHTML, cardLabel, esc } from '../cards.js';

const LOW = ['2', '3', '4', '5', '6', '7'];
const HIGH = ['9', 'T', 'J', 'Q', 'K', 'A'];
const TEAM_NAMES = ['Team Red', 'Team Blue'];
const team = (s) => s % 2;

export function setOf(c) {
  if (c[0] === 'X' || c[0] === '8') return '8J';
  return suitOf(c) + (LOW.includes(rankOf(c)) ? 'L' : 'H');
}
function setCards(id) {
  if (id === '8J') return ['8C', '8D', '8H', '8S', 'XB', 'XR'];
  const s = id[0];
  return (id[1] === 'L' ? LOW : HIGH).map((r) => r + s);
}
function setName(id) {
  if (id === '8J') return '8s & Jokers';
  return `${id[1] === 'L' ? 'Low' : 'High'} ${SUIT_SYM[id[0]]}`;
}
function setLongName(id) {
  if (id === '8J') return '8s & Jokers';
  return `${id[1] === 'L' ? 'Low' : 'High'} ${SUIT_NAME[id[0]]} (${id[1] === 'L' ? '2–7' : '9–A'})`;
}
const ORDER_IDX = (c) => {
  const id = setOf(c);
  const sets = ['SL', 'SH', 'HL', 'HH', 'CL', 'CH', 'DL', 'DH', '8J'];
  return sets.indexOf(id) * 20 + (c[0] === 'X' ? (c[1] === 'B' ? 18 : 19) : RANKS.indexOf(rankOf(c)));
};
const sortHand = (h) => h.slice().sort((a, b) => ORDER_IDX(a) - ORDER_IDX(b));

function allSetIds(cfg) {
  const ids = [];
  for (const s of ['S', 'H', 'C', 'D']) ids.push(s + 'L', s + 'H');
  if (cfg.jokers) ids.push('8J');
  return ids;
}

// ---------- engine helpers ----------
function holderOf(f, c) {
  return f.hands.findIndex((h) => h.includes(c));
}
function fixTurn(f) {
  if (f.phase === 'over') return;
  const n = f.n;
  if (f.hands[f.turn].length > 0) { f.phase = 'play'; return; }
  const mates = [...Array(n).keys()].filter((s) => s !== f.turn && team(s) === team(f.turn) && f.hands[s].length);
  if (mates.length === 1) { f.turn = mates[0]; f.phase = 'play'; return; }
  if (mates.length > 1) { f.phase = 'pass'; return; }
  for (let k = 1; k <= n; k++) {
    const s = (f.turn + k) % n;
    if (f.hands[s].length) { f.turn = s; f.phase = 'play'; return; }
  }
}
function askable(f, seat) {
  // cards this seat may ask for
  const hand = f.hands[seat];
  const out = [];
  for (const id of f.setIds) {
    if (f.owner[id] !== null) continue;
    const cards = setCards(id);
    if (!cards.some((c) => hand.includes(c))) continue;
    for (const c of cards) if (!hand.includes(c)) out.push(c);
  }
  return out;
}
const opponentsWithCards = (f, seat) => [...Array(f.n).keys()].filter((s) => team(s) !== team(seat) && f.hands[s].length);

const game = {
  id: 'literature',
  name: 'Literature',
  subtitle: 'a.k.a. Fish · team deduction',
  blurb: '2 teams. Ask opponents for cards and remember everything you hear. Claim the most half-suits to win.',
  seatOptions: [6, 8],
  defaultSeats: 6,
  cfgFields: [
    { key: 'jokers', label: 'Deck', options: [[false, '48 cards (no 8s) · 8 sets'], [true, '54 cards (8s + Jokers) · 9 sets']] },
    { key: 'wrongClaim', label: 'Wrong claim (cards all on your team)', options: [['void', 'Set is cancelled'], ['opponents', 'Opponents get the set']] },
    { key: 'claimAnytime', label: 'When can you claim?', options: [[false, 'Only on your turn'], [true, 'Any time']] },
  ],
  defaultCfg: () => ({ jokers: false, wrongClaim: 'void', claimAnytime: false }),
  teamOf: (s) => team(s),
  teamNames: TEAM_NAMES,
  rulesHTML: `
    <p><b>2 teams</b> (6 or 8 players), with teammates sitting in alternate seats. The 8s are removed, which leaves 8 <b>half-suits</b> of 6 cards each: Low (2–7) and High (9–A) of every suit. (In the jokers variant, the four 8s plus 2 jokers make a 9th set.)</p>
    <p><b>On your turn</b>, ask one opponent for one specific card. You must already hold another card from that half-suit, and you can't ask for a card you already have.</p>
    <ul><li>If they have it, they hand it over and <b>you go again</b>.</li><li>If not, <b>it becomes their turn</b>.</li></ul>
    <p>Everyone sees every question and answer, so pay attention! No table talk: you can't tell teammates what you're holding.</p>
    <p><b>Claiming:</b> name which teammate holds each card of a half-suit. If you get every card right, your team wins the set. If any card is with the opponents, they win it. If all the cards are on your team but you placed one wrong, the set is cancelled (or goes to the opponents, depending on settings).</p>
    <p>If you run out of cards, you pass your turn to a teammate. When every set has been claimed, the team with the most sets wins.</p>`,

  init(cfg, n, names) {
    cfg = { ...game.defaultCfg(), ...cfg };
    const setIds = allSetIds(cfg);
    const deck = shuffle(setIds.flatMap(setCards));
    const hands = Array.from({ length: n }, () => []);
    deck.forEach((c, i) => hands[i % n].push(c));
    const owner = {};
    for (const id of setIds) owner[id] = null;
    return {
      cfg, n, names, setIds, owner,
      hands: hands.map(sortHand),
      turn: Math.floor(Math.random() * n),
      phase: 'play', log: [], scores: [0, 0], winner: null,
    };
  },

  act(f, seat, a) {
    if (f.phase === 'over') throw new Error('Game over');
    if (a.type === 'ask') {
      if (f.phase !== 'play' || f.turn !== seat) throw new Error('Not your turn');
      const t = a.target;
      if (t == null || t < 0 || t >= f.n || team(t) === team(seat)) throw new Error('Ask an opponent');
      if (!f.hands[t].length) throw new Error('That player has no cards');
      if (!askable(f, seat).includes(a.card)) throw new Error('You can’t ask for that card');
      const ok = f.hands[t].includes(a.card);
      if (ok) {
        f.hands[t] = f.hands[t].filter((c) => c !== a.card);
        f.hands[seat] = sortHand([...f.hands[seat], a.card]);
      } else f.turn = t;
      f.log.push({ t: 'ask', from: seat, to: t, card: a.card, ok });
      fixTurn(f);
      return;
    }
    if (a.type === 'claim') {
      if (f.phase !== 'play' && !(f.cfg.claimAnytime)) throw new Error('Not now');
      if (!f.cfg.claimAnytime && f.turn !== seat) throw new Error('Not your turn');
      const id = a.set;
      if (!f.setIds.includes(id) || f.owner[id] !== null) throw new Error('That set is already done');
      const cards = setCards(id);
      const asg = a.assign || {};
      for (const c of cards) {
        const s = asg[c];
        if (s == null || team(s) !== team(seat)) throw new Error('Assign every card to someone on your team');
      }
      const holders = Object.fromEntries(cards.map((c) => [c, holderOf(f, c)]));
      const my = team(seat), other = 1 - my;
      let result;
      if (cards.some((c) => team(holders[c]) !== my)) result = other;
      else if (cards.every((c) => holders[c] === asg[c])) result = my;
      else result = f.cfg.wrongClaim === 'opponents' ? other : 'void';
      f.owner[id] = result;
      if (result === 0 || result === 1) f.scores[result] += 1;
      for (let s = 0; s < f.n; s++) f.hands[s] = f.hands[s].filter((c) => !cards.includes(c));
      f.log.push({ t: 'claim', by: seat, set: id, result: result === my ? 'won' : result === 'void' ? 'void' : 'lost', assign: asg, holders });
      if (f.setIds.every((x) => f.owner[x] !== null)) {
        f.phase = 'over';
        f.winner = f.scores[0] === f.scores[1] ? 'tie' : f.scores[0] > f.scores[1] ? 0 : 1;
        return;
      }
      fixTurn(f);
      return;
    }
    if (a.type === 'pass') {
      if (f.phase !== 'pass' || f.turn !== seat) throw new Error('Not now');
      if (team(a.to) !== team(seat) || !f.hands[a.to]?.length) throw new Error('Pick a teammate who has cards');
      f.turn = a.to;
      f.phase = 'play';
      f.log.push({ t: 'pass', from: seat, to: a.to });
      return;
    }
    throw new Error('Unknown action');
  },

  pending(f) {
    if (f.phase === 'play' || f.phase === 'pass') return [f.turn];
    return [];
  },
  botDelay: () => 1300,
  bot: botMove,

  publicView(f) {
    return {
      phase: f.phase, names: f.names, n: f.n, turn: f.turn,
      counts: f.hands.map((h) => h.length),
      setIds: f.setIds, owner: f.owner, scores: f.scores, winner: f.winner,
      log: f.log, cfg: f.cfg,
    };
  },
  privateView(f, seat) {
    return { hand: f.hands[seat], askable: askable(f, seat) };
  },
  render,
};
export default game;

// ---------- bot ----------
// Builds knowledge purely from the public log + the bot's own hand (no peeking).
function knowledge(pub, seat, hand) {
  const n = pub.n;
  const known = new Map(); // card -> seat
  const notHas = Array.from({ length: n }, () => new Set());
  const showsSet = Array.from({ length: n }, () => new Set());
  for (const e of pub.log) {
    if (e.t === 'ask') {
      showsSet[e.from].add(setOf(e.card));
      notHas[e.from].add(e.card);
      if (e.ok) { known.set(e.card, e.from); notHas[e.to].add(e.card); notHas[e.from].delete(e.card); }
      else notHas[e.to].add(e.card);
    }
  }
  for (const c of hand) known.set(c, seat);
  for (const [c, s] of [...known]) if (s !== seat && hand.includes(c)) known.delete(c);
  const where = (c) => {
    if (hand.includes(c)) return [seat];
    if (known.has(c) && known.get(c) !== seat && pub.counts[known.get(c)] > 0) return [known.get(c)];
    const cands = [];
    for (let s = 0; s < n; s++) if (s !== seat && pub.counts[s] > 0 && !notHas[s].has(c)) cands.push(s);
    return cands;
  };
  return { where, showsSet };
}

function botMove(f, seat) {
  const pub = game.publicView(f);
  const hand = f.hands[seat];
  const n = f.n;
  if (f.phase === 'pass') {
    const mates = [...Array(n).keys()].filter((s) => s !== seat && team(s) === team(seat) && f.hands[s].length);
    mates.sort((a, b) => f.hands[b].length - f.hands[a].length);
    return { type: 'pass', to: mates[0] };
  }
  const K = knowledge(pub, seat, hand);
  const myTeam = team(seat);
  const active = f.setIds.filter((id) => f.owner[id] === null);

  // 1. certain claims
  for (const id of active) {
    const cards = setCards(id);
    const locs = cards.map((c) => K.where(c));
    if (locs.every((l) => l.length === 1 && team(l[0]) === myTeam) && cards.some((c) => hand.includes(c))) {
      return { type: 'claim', set: id, assign: Object.fromEntries(cards.map((c, i) => [c, locs[i][0]])) };
    }
  }
  // 2. asks
  const opps = opponentsWithCards(f, seat);
  let best = null, bestScore = -Infinity;
  for (const c of askable(f, seat)) {
    const l = K.where(c);
    if (l.length === 1 && team(l[0]) === myTeam) continue; // teammate has it
    const mine = setCards(setOf(c)).filter((x) => hand.includes(x)).length;
    for (const o of opps) {
      if (!l.includes(o)) continue;
      let score = l.length === 1 ? 1000 : 10 + mine * 3 + f.hands[o].length;
      if (K.showsSet[o].has(setOf(c))) score += 25;
      score += Math.random() * 4;
      if (score > bestScore) { bestScore = score; best = { type: 'ask', target: o, card: c }; }
    }
  }
  if (best && bestScore >= 1000) return best;
  // 3. near-certain claim: every card is either known on my team, or only teammates are candidates
  for (const id of active) {
    const cards = setCards(id);
    if (!cards.some((c) => hand.includes(c))) continue;
    const locs = cards.map((c) => K.where(c));
    if (locs.every((l) => l.length && l.every((s) => team(s) === myTeam)) && locs.filter((l) => l.length > 1).length <= (best ? 0 : 6)) {
      return { type: 'claim', set: id, assign: Object.fromEntries(cards.map((c, i) => [c, locs[i][0]])) };
    }
  }
  if (best) return best;
  // 4. forced claim (no legal asks): best guess
  const mates = [...Array(n).keys()].filter((s) => team(s) === myTeam);
  const id = active.find((x) => setCards(x).some((c) => hand.includes(c))) || active[0];
  const cards = setCards(id);
  const assign = {};
  for (const c of cards) {
    const l = K.where(c).filter((s) => team(s) === myTeam);
    assign[c] = l[0] ?? mates.sort((a, b) => f.hands[b].length - f.hands[a].length)[0];
  }
  return { type: 'claim', set: id, assign };
}

// ---------- UI ----------
let ui = { mode: null, target: null, card: null, claimSet: null, assign: {}, logOpen: false };
const resetUI = () => { ui = { mode: null, target: null, card: null, claimSet: null, assign: {}, logOpen: ui.logOpen }; };

function describe(e, names, me) {
  const nm = (s) => (s === me ? 'You' : esc(names[s]));
  if (e.t === 'ask') return `${nm(e.from)} asked ${e.to === me ? 'you' : esc(names[e.to])} for <b>${cardLabel(e.card)}</b> — ${e.ok ? '<span class="pos">got it</span>' : '<span class="neg">no</span>'}`;
  if (e.t === 'pass') return `${nm(e.from)} passed the turn to ${e.to === me ? 'you' : esc(names[e.to])}`;
  if (e.t === 'claim') {
    const r = e.result === 'won' ? '<span class="pos">correct!</span>' : e.result === 'void' ? '<span class="neg">wrong — set cancelled</span>' : '<span class="neg">wrong — opponents get it</span>';
    return `${nm(e.by)} claimed <b>${setName(e.set)}</b> — ${r}`;
  }
  return '';
}

function render(root, ctx) {
  const { pub, priv, mySeat, send, isHost, seats } = ctx;
  const me = mySeat ?? 0;
  const n = pub.n;
  const names = pub.names;
  const hand = priv?.hand || [];
  const askableCards = priv?.askable || [];
  const myTurn = pub.turn === me;
  const myTeam = team(me);
  if (!myTurn && ui.mode && !(ui.mode === 'claim' && pub.cfg.claimAnytime)) resetUI();
  if (ui.claimSet && pub.owner[ui.claimSet] !== null) resetUI();

  // seat order starting from me
  const order = [...Array(n).keys()].map((k) => (me + k) % n);
  const seatChip = (s) => {
    const isOpp = team(s) !== myTeam;
    const selectable = myTurn && pub.phase === 'play' && ui.mode === 'ask' && isOpp && pub.counts[s] > 0;
    const passable = myTurn && pub.phase === 'pass' && !isOpp && s !== me && pub.counts[s] > 0;
    return `<div class="lit-seat team${team(s)} ${pub.turn === s && pub.phase !== 'over' ? 'turn' : ''} ${ui.target === s ? 'sel' : ''} ${selectable || passable ? 'clickable' : ''}" ${selectable ? `data-target="${s}"` : ''} ${passable ? `data-pass="${s}"` : ''}>
      <div class="seat-name">${esc(names[s])}${s === me ? ' (you)' : ''}${seats?.[s]?.bot ? ' <span class="tag bot">BOT</span>' : ''}</div>
      <div class="seat-stats">${pub.counts[s]} card${pub.counts[s] === 1 ? '' : 's'}</div>
    </div>`;
  };

  const setsHTML = pub.setIds.map((id) => {
    const o = pub.owner[id];
    const cls = o === null ? 'open' : o === 'void' ? 'void' : `team${o}`;
    return `<span class="set-chip ${cls}" title="${setLongName(id)}">${setName(id)}</span>`;
  }).join('');

  const last = pub.log[pub.log.length - 1];
  const banner = last ? describe(last, names, me) : `${pub.turn === me ? 'You go' : esc(names[pub.turn]) + ' goes'} first`;
  let status = '';
  if (pub.phase === 'over') status = '';
  else if (myTurn && pub.phase === 'pass') status = '<b>You’re out of cards.</b> Tap a teammate to give them the turn.';
  else if (myTurn) status = '<b>Your turn</b> — ask an opponent for a card, or claim a set.';
  else status = `Waiting for ${esc(names[pub.turn])}…`;

  // action panel
  let panel = '';
  if (pub.phase === 'play' && (myTurn || (pub.cfg.claimAnytime && hand.length))) {
    const canAsk = myTurn && askableCards.length && order.some((s) => team(s) !== myTeam && pub.counts[s] > 0);
    if (!ui.mode) {
      panel = `<div class="lit-actions">
        ${canAsk ? '<button class="btn primary" data-act="ask">Ask for a card</button>' : ''}
        <button class="btn" data-act="claim">Claim a set</button>
      </div>`;
    } else if (ui.mode === 'ask') {
      const groups = {};
      for (const c of askableCards) (groups[setOf(c)] ||= []).push(c);
      panel = `<div class="lit-panel">
        <div class="panel-head"><b>Ask</b> ${ui.target != null ? esc(names[ui.target]) : '<span class="muted">tap an opponent above</span>'} for ${ui.card ? `<b>${cardLabel(ui.card)}</b>` : '<span class="muted">pick a card</span>'}</div>
        <div class="ask-groups">${Object.entries(groups).map(([id, cs]) => `<div class="ask-group"><div class="muted sm">${setName(id)}</div><div class="row">${cs.map((c) => cardHTML(c, { small: true, cls: `selectable ${ui.card === c ? 'sel' : ''}`, attrs: `data-card="${c}"` })).join('')}</div></div>`).join('')}</div>
        <div class="row"><button class="btn" data-act="cancel">Cancel</button><button class="btn primary" data-act="doAsk" ${ui.target != null && ui.card ? '' : 'disabled'}>Ask</button></div>
      </div>`;
    } else if (ui.mode === 'claim') {
      const open = pub.setIds.filter((id) => pub.owner[id] === null);
      const mates = order.filter((s) => team(s) === myTeam);
      let body = '';
      if (!ui.claimSet) {
        body = `<div class="row wrap">${open.map((id) => `<button class="btn sm" data-claimset="${id}">${setName(id)}</button>`).join('')}</div>`;
      } else {
        const cards = setCards(ui.claimSet);
        body = `<div class="claim-grid">${cards.map((c) => {
          const mine = hand.includes(c);
          if (mine) ui.assign[c] = me;
          return `<div class="claim-row">${cardHTML(c, { small: true })}<div class="row wrap">${mates.map((s) => `<button class="btn xs ${ui.assign[c] === s ? 'on' : ''}" ${mine ? 'disabled' : `data-asg="${c}:${s}"`}>${s === me ? 'Me' : esc(names[s])}</button>`).join('')}</div></div>`;
        }).join('')}</div>`;
      }
      const ready = ui.claimSet && setCards(ui.claimSet).every((c) => ui.assign[c] != null);
      panel = `<div class="lit-panel">
        <div class="panel-head"><b>Claim</b> ${ui.claimSet ? setLongName(ui.claimSet) + ' — who has each card?' : 'which set?'}</div>
        ${body}
        <div class="row"><button class="btn" data-act="cancel">Cancel</button>${ui.claimSet ? `<button class="btn primary" data-act="doClaim" ${ready ? '' : 'disabled'}>Claim it</button>` : ''}</div>
      </div>`;
    }
  }

  // hand grouped by set
  const groups = {};
  for (const c of hand) (groups[setOf(c)] ||= []).push(c);
  const handHTML = Object.entries(groups).map(([id, cs]) => `<div class="hand-group"><div class="muted sm">${setName(id)}</div><div class="row">${cs.map((c) => cardHTML(c)).join('')}</div></div>`).join('') || '<span class="muted">No cards left</span>';

  const logHTML = pub.log.slice(-40).reverse().map((e) => `<li>${describe(e, names, me)}</li>`).join('');

  let modal = '';
  if (pub.phase === 'over') {
    const w = pub.winner;
    const myResult = w === 'tie' ? 'It’s a tie!' : w === myTeam ? 'Your team wins! 🎉' : 'Your team lost';
    modal = `<div class="modal"><div class="modal-box">
      <h3>${myResult}</h3>
      <p><span class="team0txt">${TEAM_NAMES[0]}</span> ${pub.scores[0]} – ${pub.scores[1]} <span class="team1txt">${TEAM_NAMES[1]}</span></p>
      <div class="sets">${setsHTML}</div>
      ${isHost ? '<button class="btn primary" data-act="restart">Play again</button>' : '<p class="muted">Waiting for the host to start a new game.</p>'}
    </div></div>`;
  }

  root.innerHTML = `<div class="lit">
    <div class="lit-score"><span class="team0txt">${TEAM_NAMES[0]} <b>${pub.scores[0]}</b></span><div class="sets">${setsHTML}</div><span class="team1txt"><b>${pub.scores[1]}</b> ${TEAM_NAMES[1]}</span></div>
    <div class="lit-seats">${order.map(seatChip).join('')}</div>
    <div class="banner">${banner}</div>
    <div class="gz-status">${status}</div>
    ${panel}
    <div class="lit-hand">${handHTML}</div>
    <details class="lit-log" ${ui.logOpen ? 'open' : ''}><summary data-log="1">Game log (${pub.log.length})</summary><ul>${logHTML}</ul></details>
    ${modal}
  </div>`;

  root.onclick = (e) => {
    if (e.target.closest('[data-log]')) { ui.logOpen = !ui.logOpen; return; }
    const t = e.target.closest('[data-act],[data-target],[data-card],[data-claimset],[data-asg],[data-pass]');
    if (!t || t.disabled) return;
    const d = t.dataset;
    if (d.target) ui.target = +d.target;
    else if (d.pass) { send({ type: 'pass', to: +d.pass }); return; }
    else if (d.card) ui.card = d.card;
    else if (d.claimset) { ui.claimSet = d.claimset; ui.assign = {}; }
    else if (d.asg) { const [c, s] = d.asg.split(':'); ui.assign[c] = +s; }
    else if (d.act === 'ask') { resetUI(); ui.mode = 'ask'; }
    else if (d.act === 'claim') { resetUI(); ui.mode = 'claim'; }
    else if (d.act === 'cancel') resetUI();
    else if (d.act === 'doAsk') { send({ type: 'ask', target: ui.target, card: ui.card }); resetUI(); }
    else if (d.act === 'doClaim') { send({ type: 'claim', set: ui.claimSet, assign: { ...ui.assign } }); resetUI(); }
    else if (d.act === 'restart') { send({ type: 'restart' }); return; }
    render(root, ctx);
  };
}
