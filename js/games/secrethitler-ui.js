// Secret Hitler — board-game style UI with animations.
import { esc } from '../cards.js';

const PARTY_NAME = { L: 'Liberal', F: 'Fascist' };
const ROLE_NAME = { liberal: 'Liberal', fascist: 'Fascist', hitler: 'Hitler' };
const POWER_INFO = {
  peek: { icon: 'eye', short: 'Peek', long: 'The President looks at the top 3 policies' },
  investigate: { icon: 'mag', short: 'Investigate', long: 'The President sees one player’s party' },
  special: { icon: 'ballot', short: 'Special election', long: 'The President picks the next President' },
  execute: { icon: 'bullet', short: 'Execution', long: 'The President must kill a player' },
};

// ---------- original SVG icons ----------
const ICONS = {
  dove: '<svg viewBox="0 0 32 32"><path d="M4 19c4.5.4 8-.8 10.6-3.6C16 11 19 8 23 8l3.5-3 1 4.3c-.8 4.6-3.8 7.7-8.3 8.6l5.6 4.3c-5.2 1.9-10.7 1-14-2.1-2 1.3-4.6 1.2-6.8-.1z"/><circle cx="24" cy="9.6" r=".9" fill="var(--paper)"/></svg>',
  skull: '<svg viewBox="0 0 32 32"><path d="M16 3C9.4 3 5 7.6 5 13.6c0 3.5 1.6 6 4 7.4V25c0 1 .8 1.8 1.8 1.8H13v-2.6h2V27h2v-2.8h2v2.6h2.2c1 0 1.8-.8 1.8-1.8v-4c2.4-1.4 4-3.9 4-7.4C27 7.6 22.6 3 16 3z"/><circle cx="11.6" cy="14.2" r="2.9" fill="var(--paper)"/><circle cx="20.4" cy="14.2" r="2.9" fill="var(--paper)"/><path d="M16 17.6l-1.6 2.8h3.2z" fill="var(--paper)"/></svg>',
  eye: '<svg viewBox="0 0 32 32"><path d="M2 16s5.5-9 14-9 14 9 14 9-5.5 9-14 9S2 16 2 16z" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="16" cy="16" r="4.6"/></svg>',
  mag: '<svg viewBox="0 0 32 32"><circle cx="13" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="3"/><path d="M19 19l8 8" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>',
  ballot: '<svg viewBox="0 0 32 32"><path d="M9 4h12l3 3v9H9z" fill="var(--paper)" stroke="currentColor" stroke-width="2"/><path d="M12 9h8M12 12h6" stroke="currentColor" stroke-width="1.6"/><path d="M4 16h24v12H4z"/><path d="M9 19h14" stroke="var(--paper)" stroke-width="2"/></svg>',
  bullet: '<svg viewBox="0 0 32 32"><path d="M12 12c0-5 2-9 4-10 2 1 4 5 4 10z"/><path d="M12 13h8v13h-8z"/><path d="M11 27h10v3H11z"/></svg>',
  star: '<svg viewBox="0 0 32 32"><path d="M16 2l4.2 9 9.8 1.1-7.3 6.6 2 9.7L16 23.5l-8.7 4.9 2-9.7L2 12.1 11.8 11z"/></svg>',
  laurel: '<svg viewBox="0 0 48 48"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M14 40C6 33 5 20 12 10"/><path d="M34 40c8-7 9-20 2-30"/></g><g><ellipse cx="9" cy="30" rx="2.4" ry="4.5" transform="rotate(-35 9 30)"/><ellipse cx="8" cy="22" rx="2.4" ry="4.5" transform="rotate(-10 8 22)"/><ellipse cx="10" cy="14" rx="2.4" ry="4.5" transform="rotate(20 10 14)"/><ellipse cx="39" cy="30" rx="2.4" ry="4.5" transform="rotate(35 39 30)"/><ellipse cx="40" cy="22" rx="2.4" ry="4.5" transform="rotate(10 40 22)"/><ellipse cx="38" cy="14" rx="2.4" ry="4.5" transform="rotate(-20 38 14)"/></g></svg>',
  hat: '<svg viewBox="0 0 32 32"><path d="M9 7h14v13H9z"/><path d="M3 21h26v3H3z"/><path d="M9 16h14v2.6H9z" fill="var(--paper)"/></svg>',
};
const icon = (n) => ICONS[n] || '';

// ---------- animation clock ----------
// Each effect remembers when it started, so if the screen redraws mid-animation
// the new element continues from the same point (negative animation-delay).
const fxStart = {};
const mark = (k) => { fxStart[k] = performance.now(); };
function fx(key, cls, dur, delay = 0) {
  const st = fxStart[key];
  if (st == null) return { c: '', s: '' };
  const el = performance.now() - st;
  if (el > dur + delay + 50) { delete fxStart[key]; return { c: '', s: '' }; }
  return { c: cls, s: `animation-delay:${Math.round(delay - el)}ms;` };
}

let ui = { showRole: false, pickTarget: null, seenInv: 0, tab: 'log', prev: null };

export function policyCard(p, { cls = '', style = '', attrs = '' } = {}) {
  const lib = p === 'L';
  return `<div class="pol ${lib ? 'lib' : 'fas'} ${cls}" style="${style}" ${attrs}><div class="pol-in">
    <i class="pol-ic">${icon(lib ? 'dove' : 'skull')}</i><b>${lib ? 'LIBERAL' : 'FASCIST'}</b><small>POLICY</small><span class="pol-lines"></span></div></div>`;
}
const backCard = (cls = '', style = '') => `<div class="pol back ${cls}" style="${style}"><div class="pol-in"><i class="pol-ic">${icon('star')}</i></div></div>`;
const claimText = (v) => v.split('').map((c) => `<span class="ctok ${c === 'L' ? 'lib' : 'fas'}">${c}</span>`).join('');
const initials = (n) => n.replace(/bot$/i, '').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';

function describe(e, names) {
  const nm = (s) => `<b>${esc(names[s])}</b>`;
  switch (e.t) {
    case 'nominate': return `${nm(e.pres)} nominated ${nm(e.chan)} for Chancellor`;
    case 'vote': return `The vote ${e.passed ? '<span class="pos">passed</span>' : '<span class="neg">failed</span>'} · ${e.ja} Ja, ${e.nein} Nein`;
    case 'enact': return e.chaos ? `Chaos! The top policy was enacted: <b class="${e.policy === 'L' ? 'libtxt' : 'fastxt'}">${PARTY_NAME[e.policy]}</b>` : `${nm(e.pres)} & ${nm(e.chan)} enacted a <b class="${e.policy === 'L' ? 'libtxt' : 'fastxt'}">${PARTY_NAME[e.policy]}</b> policy`;
    case 'chaos': return 'Three failed elections: the country is thrown into chaos';
    case 'shuffle': return 'The policy deck was reshuffled';
    case 'notHitler': return `${nm(e.seat)} is confirmed <b>not Hitler</b>`;
    case 'vetoAsk': return `${nm(e.chan)} proposed a veto`;
    case 'vetoReply': return `${nm(e.pres)} ${e.ok ? 'agreed to the veto. Both policies are discarded' : 'refused the veto'}`;
    case 'power':
      if (e.power === 'peek') return `${nm(e.pres)} peeked at the top 3 policies`;
      if (e.power === 'investigate') return `${nm(e.pres)} investigated ${nm(e.target)}`;
      if (e.power === 'special') return `${nm(e.pres)} called a special election. ${nm(e.target)} is the next President`;
      if (e.power === 'execute') return `${nm(e.pres)} executed ${nm(e.target)}`;
      return '';
    case 'claim': {
      if (e.kind === 'inv') return `📣 ${nm(e.seat)} claims ${nm(e.target)} is <b class="${e.value === 'L' ? 'libtxt' : 'fastxt'}">${PARTY_NAME[e.value]}</b>`;
      const k = { pres3: 'drew', chan2: 'were handed', peek3: 'saw on top' }[e.kind];
      return `📣 ${nm(e.seat)} claims they ${k} ${claimText(e.value)}`;
    }
    case 'win': return `<b>${e.team === 'L' ? 'Liberals' : 'Fascists'} win!</b> ${e.reason}`;
  }
  return '';
}

function detectChanges(pub, priv) {
  const P = ui.prev;
  const lastLog = pub.log.length ? JSON.stringify(pub.log[pub.log.length - 1]) : '';
  const vk = pub.lastVote ? `${pub.lastVote.round}:${pub.lastVote.pres}:${pub.lastVote.chan}` : null;
  if (P) {
    if (pub.libs > P.libs) mark('enactL' + (pub.libs - 1));
    if (pub.fascs > P.fascs) mark('enactF' + (pub.fascs - 1));
    if (pub.tracker !== P.tracker) { ui.trackFrom = P.tracker; mark('track'); }
    if (vk && vk !== P.vk) mark('votes');
    if (lastLog !== P.lastLog) mark('banner');
    pub.alive.forEach((a, i) => { if (!a && P.alive[i]) mark('die' + i); });
    if (pub.deckCount !== P.deck) mark('deck');
    if (pub.discardCount !== P.discard) mark('discard');
    if (pub.phase === 'over' && P.phase !== 'over') mark('win');
    if (pub.pres !== P.pres) mark('pres');
    if (pub.phase === 'vote' && P.phase !== 'vote') mark('voteOpen');
  }
  const handKey = priv?.hand ? `${pub.phase}${pub.round}${priv.hand.length}` : null;
  if (handKey && handKey !== ui.handKey) mark('deal');
  ui.handKey = handKey;
  const peekKey = priv?.peek ? `peek${pub.round}` : null;
  if (peekKey && peekKey !== ui.peekKey) mark('peek');
  ui.peekKey = peekKey;
  ui.prev = { libs: pub.libs, fascs: pub.fascs, tracker: pub.tracker, vk, lastLog, alive: pub.alive.slice(), deck: pub.deckCount, discard: pub.discardCount, phase: pub.phase, pres: pub.pres };
}

function boardsHTML(pub) {
  // piles
  const pile = (label, count, key) => {
    const a = fx(key, 'a-bump', 450);
    const stack = Array.from({ length: Math.min(3, Math.ceil(count / 4)) }, (_, i) => backCard('stacked', `--i:${i}`)).join('');
    return `<div class="pile"><div class="pile-cards ${a.c}" style="${a.s}">${stack || '<div class="pol empty-pile"></div>'}</div><b>${count}</b><label>${label}</label></div>`;
  };
  // liberal track
  const lslots = Array.from({ length: 5 }, (_, i) => {
    if (i < pub.libs) {
      const a = fx('enactL' + i, 'a-enact', 1100);
      return `<div class="bslot">${policyCard('L', { cls: a.c, style: a.s })}</div>`;
    }
    return `<div class="bslot empty">${i === 4 ? `<div class="slot-win">${icon('dove')}<span>Liberals win</span></div>` : ''}</div>`;
  }).join('');
  // tracker
  const pos = (t) => Math.min(t, 3) * 33.333;
  const ta = fx('track', 'a-track', 700);
  const from = ui.trackFrom != null ? pos(ui.trackFrom) : pos(pub.tracker);
  const tracker = `<div class="tracker"><span class="tk-label">Election<br>tracker</span><div class="tk-track">
    ${[0, 1, 2, 3].map((i) => `<span class="tk-c ${i === 3 ? 'last' : ''}" style="left:${pos(i)}%"></span>${i < 3 ? `<span class="tk-fail" style="left:${pos(i) + 16.66}%">FAIL ›</span>` : ''}`).join('')}
    <span class="tk-token ${ta.c}" style="${ta.s}--from:${from}%;left:${pos(pub.tracker)}%"></span>
  </div><span class="tk-label right">3 fails:<br>top policy enacted</span></div>`;

  // fascist track
  const fslots = Array.from({ length: 6 }, (_, i) => {
    if (i < pub.fascs) {
      const a = fx('enactF' + i, 'a-enact', 1100);
      return `<div class="bslot">${policyCard('F', { cls: a.c, style: a.s })}</div>`;
    }
    if (i === 5) return `<div class="bslot empty"><div class="slot-win fas">${icon('skull')}<span>Fascists win</span></div></div>`;
    const p = pub.powers[i];
    const info = p ? POWER_INFO[p] : null;
    return `<div class="bslot empty ${p ? 'power' : ''} ${pub.phase === 'power' && pub.fascs === i + 1 ? 'active' : ''}" title="${info ? info.long : ''}">
      ${info ? `<i class="pw-ic">${icon(info.icon)}</i><span class="pw-txt">${info.short}</span>` : ''}${i === 4 ? '<span class="veto-tag">+ veto</span>' : ''}</div>`;
  }).join('');
  const nF = pub.n <= 6 ? 1 : pub.n <= 8 ? 2 : 3;
  const foot = `${pub.n} players: ${nF} Fascist${nF > 1 ? 's' : ''} + Hitler. ${pub.n <= 6 ? 'Hitler knows who the Fascist is.' : 'Hitler doesn’t know who the Fascists are.'}`;

  return `<div class="boards2">
    <div class="bd bd-lib">
      <div class="bd-head"><span class="bd-rule"></span><h2>Liberal</h2><span class="bd-rule"></span></div>
      <div class="bd-row">${pile('Draw', pub.deckCount, 'deck')}<div class="bd-slots five">${lslots}</div>${pile('Discard', pub.discardCount, 'discard')}</div>
      ${tracker}
    </div>
    <div class="bd bd-fas">
      <div class="bd-head"><span class="bd-rule"></span><h2>Fascist</h2><span class="bd-rule"></span></div>
      <div class="bd-slots six">
        <div class="hz-band ${pub.fascs >= 3 ? 'live' : ''}">If Hitler is elected Chancellor, Fascists win</div>
        ${fslots}
      </div>
      <div class="bd-foot">${foot}</div>
    </div>
  </div>`;
}

export function render(root, ctx) {
  const { pub, priv, mySeat, send, isHost, seats } = ctx;
  const me = mySeat ?? 0;
  const names = pub.names;
  if (ui.lastRound != null && pub.round < ui.lastRound) ui = { showRole: false, pickTarget: null, seenInv: 0, tab: 'log', prev: null };
  ui.lastRound = pub.round;
  const amAlive = pub.alive[me];
  detectChanges(pub, priv);

  if (!root.querySelector('.sh-main')) {
    root.innerHTML = `<div class="sh"><div class="sh-main"></div>
      <form class="sh-chatbar"><input class="sh-chat-in" maxlength="200" placeholder="Message everyone…" autocomplete="off"><button class="btn sm primary">Send</button></form></div>`;
    root.querySelector('.sh-chatbar').onsubmit = (e) => {
      e.preventDefault();
      const inp = root.querySelector('.sh-chat-in');
      const text = inp.value.trim();
      if (!text) return;
      root._send?.({ type: 'chat', text });
      inp.value = '';
    };
  }
  root._send = send;
  const main = root.querySelector('.sh-main');

  // ---- players ----
  const pickable = new Set();
  if (amAlive && pub.pres === me && pub.phase === 'nominate') pub.eligible.forEach((s) => pickable.add(s));
  if (amAlive && pub.pres === me && pub.phase === 'power' && pub.power !== 'peek') {
    pub.alive.forEach((a, s) => { if (a && s !== me && !(pub.power === 'investigate' && pub.investigated.includes(s))) pickable.add(s); });
  }
  const teamMap = Object.fromEntries((priv?.team || []).map((t) => [t.seat, t.role]));
  const lv = pub.phase !== 'vote' && pub.lastVote && pub.lastVote.round >= pub.round - 1 ? pub.lastVote : null;
  let voteIdx = 0;
  const playerCard = (s) => {
    let plaque = '';
    if (s === pub.pres) { const a = fx('pres', 'a-plaque', 600); plaque = `<div class="plaque pres ${a.c}" style="${a.s}">President</div>`; }
    else if (pub.phase === 'vote' && s === pub.nominee) plaque = '<div class="plaque chan nominee">Nominee</div>';
    else if (s === pub.chan && ['legPres', 'legChan', 'veto'].includes(pub.phase)) plaque = '<div class="plaque chan">Chancellor</div>';
    else if (pub.phase === 'nominate' && (s === pub.lastChan || (s === pub.lastPres && pub.alive.filter(Boolean).length > 5))) plaque = '<div class="plaque tl">Term-limited</div>';
    let ballot = '';
    if (pub.phase === 'vote' && pub.alive[s]) {
      ballot = pub.voted.includes(s) ? '<span class="mini-ballot back a-pop"></span>' : '<span class="mini-ballot waiting"></span>';
    } else if (lv && lv.votes[s] !== undefined) {
      const a = fx('votes', 'a-flip', 600, 120 * voteIdx++);
      ballot = `<span class="mini-ballot ${lv.votes[s] ? 'ja' : 'nein'} ${a.c}" style="${a.s}">${lv.votes[s] ? 'JA!' : 'NEIN'}</span>`;
    }
    const role = pub.roles ? pub.roles[s] : ui.showRole ? teamMap[s] : null;
    const ribbon = role ? `<span class="ribbon ${role}">${ROLE_NAME[role]}</span>` : '';
    const die = fx('die' + s, 'a-die', 900);
    const party = pub.roles ? pub.roles[s] : '';
    return `<div class="pc ${pub.alive[s] ? '' : 'dead'} ${pickable.has(s) ? 'clickable' : ''} ${ui.pickTarget === s ? 'sel' : ''} ${s === me ? 'me' : ''} ${die.c}" style="${die.s}" ${pickable.has(s) ? `data-pick="${s}"` : ''}>
      <div class="pc-card ${party}"><span class="pc-mono">${esc(initials(names[s]))}</span>${ribbon}${ballot}${pub.alive[s] ? '' : '<span class="pc-x"></span>'}</div>
      <div class="pc-name">${esc(names[s])}${seats?.[s]?.bot ? ' <span class="bot-dot" title="bot">🤖</span>' : ''}</div>
      ${plaque}
    </div>`;
  };

  // ---- role card ----
  const role = priv?.role;
  let roleCard = '';
  if (role) {
    const a = fx('roleflip', 'a-reveal', 450);
    if (ui.showRole) {
      roleCard = `<div class="role2 open ${role} ${a.c}" style="${a.s}" data-act="toggleRole">
        <div class="role-ic">${icon(role === 'liberal' ? 'dove' : role === 'hitler' ? 'hat' : 'skull')}</div>
        <div class="role-txt"><small>Your secret role</small><div class="role-title">${ROLE_NAME[role]}</div>
        <div class="role-party">Party membership: <b>${PARTY_NAME[priv.party]}</b></div>
        ${priv.team.length ? `<div class="role-team">Your team: ${priv.team.map((t) => `<b>${esc(names[t.seat])}</b> (${ROLE_NAME[t.role]})`).join(', ')}</div>` : role === 'hitler' ? '<div class="role-team">You don’t know who the Fascists are.</div>' : ''}
        ${priv.inv.length ? `<div class="role-team">Investigated: ${priv.inv.map((r) => `${esc(names[r.target])} is <b class="${r.party === 'L' ? 'libtxt' : 'fastxt'}">${PARTY_NAME[r.party]}</b>`).join('; ')}</div>` : ''}
        <small class="muted">Tap to hide</small></div></div>`;
    } else {
      roleCard = `<div class="role2 sealed ${a.c}" style="${a.s}" data-act="toggleRole"><div class="seal">${icon('star')}</div><div><b>Secret role</b><br><small>Tap to open. Cover your screen first!</small></div></div>`;
    }
  }

  // ---- action panel ----
  let panel = '';
  let status = '';
  const P = (s) => esc(names[s]);
  const deal = (i) => fx('deal', 'a-deal', 600, i * 140);
  if (pub.phase === 'nominate') {
    if (pub.pres === me) {
      panel = `<div class="desk"><div class="desk-title">You are the President</div><p>Tap a player to nominate them as Chancellor.</p>
        ${ui.pickTarget != null && pickable.has(ui.pickTarget) ? `<button class="btn primary big-ish" data-act="nominate">Nominate ${P(ui.pickTarget)}</button>` : ''}</div>`;
    } else status = `President <b>${P(pub.pres)}</b> is choosing a Chancellor…`;
  } else if (pub.phase === 'vote') {
    const mv = priv?.myVote;
    const a = fx('voteOpen', 'a-deal', 600);
    const b = fx('voteOpen', 'a-deal', 600, 140);
    if (amAlive) {
      panel = `<div class="desk"><div class="desk-title">Election</div><p>President <b>${P(pub.pres)}</b> + Chancellor <b>${P(pub.nominee)}</b></p>
        <div class="ballots"><button class="ballot-big ja ${mv === true ? 'sel' : ''} ${a.c}" style="${a.s}" data-vote="1"><span>JA!</span></button>
        <button class="ballot-big nein ${mv === false ? 'sel' : ''} ${b.c}" style="${b.s}" data-vote="0"><span>NEIN</span></button></div>
        <small class="muted">${pub.voted.length}/${pub.alive.filter(Boolean).length} voted${mv !== undefined ? ' · you can change your vote until everyone has voted' : ''}</small></div>`;
    } else status = 'Voting in progress…';
  } else if (pub.phase === 'legPres') {
    if (pub.pres === me && priv?.hand) {
      panel = `<div class="desk"><div class="desk-title">Legislative session</div><p>Tap one policy to <b>discard</b>. The other two go to Chancellor ${P(pub.chan)}.</p>
        <div class="hand3">${priv.hand.map((p, i) => { const a = deal(i); return policyCard(p, { cls: `big clickable ${a.c}`, style: a.s, attrs: `data-discard="${i}"` }); }).join('')}</div></div>`;
    } else status = `President <b>${P(pub.pres)}</b> is choosing a policy to discard…`;
  } else if (pub.phase === 'legChan') {
    if (pub.chan === me && priv?.hand) {
      const veto = pub.fascs >= 5 && !pub.vetoAsked;
      panel = `<div class="desk"><div class="desk-title">You are the Chancellor</div><p>Tap the policy to <b>enact</b>.</p>
        <div class="hand3">${priv.hand.map((p, i) => { const a = deal(i); return policyCard(p, { cls: `big clickable ${a.c}`, style: a.s, attrs: `data-enact="${i}"` }); }).join('')}</div>
        ${veto ? '<button class="btn" data-act="veto">Propose a veto</button>' : pub.vetoAsked ? '<small class="muted">The President refused the veto, so you must enact one.</small>' : ''}</div>`;
    } else status = `Chancellor <b>${P(pub.chan)}</b> is choosing a policy to enact…`;
  } else if (pub.phase === 'veto') {
    if (pub.pres === me) {
      panel = `<div class="desk"><div class="desk-title">Veto proposed</div><p>${P(pub.chan)} wants to discard both policies.</p>
        <div class="hand3">${(priv?.vetoCards || []).map((p) => policyCard(p, { cls: 'big' })).join('')}</div>
        <div class="row center-row"><button class="btn primary" data-veto="1">Agree to veto</button><button class="btn" data-veto="0">Refuse</button></div></div>`;
    } else status = `President <b>${P(pub.pres)}</b> is deciding on the veto…`;
  } else if (pub.phase === 'power') {
    const info = POWER_INFO[pub.power];
    if (pub.pres === me) {
      if (pub.power === 'peek') {
        panel = `<div class="desk"><div class="desk-title">${icon('eye')} Policy peek</div><p>These are the next 3 policies (top first):</p>
          <div class="hand3">${(priv?.peek || []).map((p, i) => { const a = fx('peek', 'a-deal', 600, i * 140); return policyCard(p, { cls: `big ${a.c}`, style: a.s }); }).join('')}</div>
          <button class="btn primary" data-act="peekDone">Done</button></div>`;
      } else {
        const verb = { investigate: 'Investigate', special: 'Make President', execute: 'Execute' }[pub.power];
        const help = { investigate: 'Tap a player to secretly see their party.', special: 'Tap a player to make them the next President.', execute: 'Tap a player to execute them. If it’s Hitler, the Liberals win.' }[pub.power];
        panel = `<div class="desk power"><div class="desk-title"><i class="pw-ic">${icon(info.icon)}</i> ${info.short}</div><p>${help}</p>
          ${ui.pickTarget != null && pickable.has(ui.pickTarget) ? `<button class="btn ${pub.power === 'execute' ? 'danger' : 'primary'} big-ish" data-act="power">${verb} ${P(ui.pickTarget)}</button>` : ''}</div>`;
      }
    } else status = `President <b>${P(pub.pres)}</b> is using a power: ${info.short}…`;
  }

  // ---- claim ----
  let claimPanel = '';
  const c = priv?.claim;
  if (c) {
    const opts = { pres3: ['LLL', 'LLF', 'LFF', 'FFF'], chan2: ['LL', 'LF', 'FF'], peek3: ['LLL', 'LLF', 'LFF', 'FFF'], inv: ['L', 'F'] }[c.kind];
    const q = { pres3: 'What did you draw?', chan2: 'What were you handed?', peek3: 'What did you see on top?', inv: `What is ${P(c.target)}?` }[c.kind];
    claimPanel = `<div class="sh-claim"><span>📣 <b>Post a claim</b> <span class="muted">(optional, and you can lie)</span>: ${q}</span>
      <div class="row wrap">${opts.map((o) => `<button class="btn xs" data-claim="${c.kind}:${o}">${c.kind === 'inv' ? PARTY_NAME[o] : claimText(o)}</button>`).join('')}</div></div>`;
  }

  // ---- modals ----
  let modal = '';
  if (priv?.inv?.length > ui.seenInv) {
    const r = priv.inv[priv.inv.length - 1];
    if (ui.invAnimFor !== priv.inv.length) { ui.invAnimFor = priv.inv.length; mark('inv'); }
    const ia = fx('inv', 'a-reveal', 450);
    modal = `<div class="modal"><div class="modal-box center sh-modal"><h3>Investigation result</h3>
      <div class="member-card ${r.party === 'L' ? 'lib' : 'fas'} ${ia.c}" style="${ia.s}"><i>${icon(r.party === 'L' ? 'dove' : 'skull')}</i><small>Party membership</small><b>${PARTY_NAME[r.party]}</b><span>${P(r.target)}</span></div>
      <p class="muted sm">Only you can see this. You can claim whatever you want.</p>
      <button class="btn primary" data-act="seenInv">Got it</button></div></div>`;
  }
  if (pub.phase === 'over' && !ui.closedOver) {
    const myTeamWon = priv && priv.party === pub.winner;
    const w = fx('win', 'a-pop', 700);
    modal = `<div class="modal"><div class="modal-box sh-modal win-${pub.winner} ${w.c}" style="${w.s}">
      <div class="win-ic">${icon(pub.winner === 'L' ? 'dove' : 'skull')}</div>
      <h3 class="win-title">${pub.winner === 'L' ? 'Liberals win!' : 'Fascists win!'}</h3>
      <p class="center">${esc(pub.reason)}.${priv ? ` ${myTeamWon ? 'Your team won 🎉' : 'Your team lost.'}` : ''}</p>
      <div class="reveal2">${names.map((n, s) => { const a = fx('win', 'a-flip', 600, 300 + s * 110); return `<div class="rv2 ${pub.roles[s]} ${a.c}" style="${a.s}"><i>${icon(pub.roles[s] === 'liberal' ? 'dove' : pub.roles[s] === 'hitler' ? 'hat' : 'skull')}</i><b>${esc(n)}</b><small>${ROLE_NAME[pub.roles[s]]}${pub.alive[s] ? '' : ' · executed'}</small></div>`; }).join('')}</div>
      ${isHost ? '<button class="btn primary" data-act="restart">Play again (new roles)</button>' : '<p class="muted center">Waiting for the host to start a new game.</p>'}
      <button class="btn" data-act="closeOver">View the board</button></div></div>`;
  }
  if (pub.phase !== 'over') ui.closedOver = false;

  const logHTML = pub.log.slice().reverse().map((e) => `<li>${describe(e, names)}</li>`).join('');
  const chatHTML = pub.chat.slice().reverse().map((m) => `<li><b>${esc(names[m.s])}:</b> ${esc(m.text)}</li>`).join('') || '<li class="muted">No messages yet</li>';
  const lastEvent = pub.log.length ? describe(pub.log[pub.log.length - 1], names) : 'The game has begun. Open your secret role!';
  const ban = fx('banner', 'a-banner', 500);

  main.innerHTML = `
    ${boardsHTML(pub)}
    <div class="news ${ban.c}" style="${ban.s}">${lastEvent}</div>
    <div class="pl-row n${pub.n}">${pub.names.map((_, s) => playerCard(s)).join('')}</div>
    ${roleCard}
    ${status ? `<div class="sh-status">${status}</div>` : ''}
    ${amAlive ? panel : '<div class="desk muted">You’ve been executed. You can still watch and chat, but don’t reveal your role!</div>'}
    ${claimPanel}
    <div class="sh-tabs"><button class="btn xs ${ui.tab === 'log' ? 'on' : ''}" data-tab="log">Game log</button><button class="btn xs ${ui.tab === 'chat' ? 'on' : ''}" data-tab="chat">Chat (${pub.chat.length})</button></div>
    <ul class="sh-feed">${ui.tab === 'log' ? logHTML : chatHTML}</ul>
    ${modal}`;

  root.onclick = (e) => {
    const t = e.target.closest('[data-act],[data-pick],[data-vote],[data-discard],[data-enact],[data-veto],[data-claim],[data-tab]');
    if (!t) return;
    const d = t.dataset;
    if (d.pick != null) ui.pickTarget = +d.pick;
    else if (d.vote != null) { send({ type: 'vote', ja: d.vote === '1' }); return; }
    else if (d.discard != null) { t.classList.add('a-out'); setTimeout(() => send({ type: 'discard', index: +d.discard }), 250); return; }
    else if (d.enact != null) { t.classList.add('a-lift'); setTimeout(() => send({ type: 'enact', index: +d.enact }), 250); return; }
    else if (d.veto != null) { send({ type: 'vetoReply', ok: d.veto === '1' }); return; }
    else if (d.claim) { const [kind, value] = d.claim.split(':'); send({ type: 'claim', kind, value }); return; }
    else if (d.tab) ui.tab = d.tab;
    else if (d.act === 'toggleRole') { ui.showRole = !ui.showRole; mark('roleflip'); }
    else if (d.act === 'nominate') { send({ type: 'nominate', target: ui.pickTarget }); ui.pickTarget = null; return; }
    else if (d.act === 'power') { send({ type: 'power', target: ui.pickTarget }); ui.pickTarget = null; return; }
    else if (d.act === 'peekDone') { send({ type: 'power' }); return; }
    else if (d.act === 'veto') { send({ type: 'veto' }); return; }
    else if (d.act === 'seenInv') ui.seenInv = priv.inv.length;
    else if (d.act === 'restart') { send({ type: 'restart' }); return; }
    else if (d.act === 'closeOver') ui.closedOver = true;
    render(root, ctx);
  };
}
