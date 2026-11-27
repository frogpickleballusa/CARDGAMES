// SECRET HITLER — hidden-role game. Engine, bots and UI.
// Rules: https://www.secrethitler.com (CC BY-NC-SA 4.0). This is a fan-made, non-commercial version.
import { shuffle, esc } from '../cards.js';

const POWERS = {
  small: [null, null, 'peek', 'execute', 'execute'], // 5-6 players
  mid: [null, 'investigate', 'special', 'execute', 'execute'], // 7-8
  big: ['investigate', 'investigate', 'special', 'execute', 'execute'], // 9-10
};
const powerTrack = (n) => (n <= 6 ? POWERS.small : n <= 8 ? POWERS.mid : POWERS.big);
const POWER_LABEL = { peek: 'Peek', investigate: 'Investigate', special: 'Special Election', execute: 'Execution' };
const POWER_ICON = { peek: '👁', investigate: '🔍', special: '🎩', execute: '💀' };
const PARTY_NAME = { L: 'Liberal', F: 'Fascist' };
const ROLE_NAME = { liberal: 'Liberal', fascist: 'Fascist', hitler: 'Hitler' };
const partyOf = (role) => (role === 'liberal' ? 'L' : 'F');

// ---------- engine helpers ----------
const alive = (f) => [...Array(f.n).keys()].filter((s) => f.alive[s]);
function nextAlive(f, s) {
  for (let k = 1; k <= f.n; k++) {
    const x = (s + k) % f.n;
    if (f.alive[x]) return x;
  }
  return s;
}
function ensureDeck(f) {
  if (f.deck.length < 3) {
    f.deck = shuffle([...f.deck, ...f.discard]);
    f.discard = [];
    f.log.push({ t: 'shuffle' });
  }
}
function eligibleChancellors(f) {
  const nAlive = alive(f).length;
  return alive(f).filter((s) => s !== f.pres && s !== f.lastChan && !(nAlive > 5 && s === f.lastPres));
}
function startRound(f, special = null) {
  if (special != null) f.pres = special;
  else { f.rotation = nextAlive(f, f.rotation); f.pres = f.rotation; }
  f.nominee = null;
  f.chan = null;
  f.votes = {};
  f.phase = 'nominate';
  f.round += 1;
  f.hand = null;
  f.vetoAsked = false;
  f.power = null;
}
function win(f, team, reason) {
  f.phase = 'over';
  f.winner = team;
  f.reason = reason;
  f.log.push({ t: 'win', team, reason });
}
function enact(f, policy, byChaos) {
  if (policy === 'L') f.libs += 1; else f.fascs += 1;
  f.tracker = 0;
  f.log.push({ t: 'enact', policy, chaos: byChaos, pres: byChaos ? null : f.pres, chan: byChaos ? null : f.chan });
  if (f.libs >= 5) return win(f, 'L', '5 Liberal policies were enacted'), true;
  if (f.fascs >= 6) return win(f, 'F', '6 Fascist policies were enacted'), true;
  ensureDeck(f);
  return false;
}
function failElection(f) {
  f.tracker += 1;
  if (f.tracker >= 3) {
    const top = f.deck.shift();
    f.log.push({ t: 'chaos' });
    f.lastPres = f.lastChan = null;
    if (enact(f, top, true)) return;
  }
  startRound(f);
}
function afterEnact(f, policy) {
  if (policy === 'F') {
    const p = powerTrack(f.n)[f.fascs - 1];
    if (p) {
      f.phase = 'power';
      f.power = p;
      if (p === 'peek') f.peek = f.deck.slice(0, 3);
      return;
    }
  }
  startRound(f);
}

const game = {
  id: 'secrethitler',
  name: 'Secret Hitler',
  subtitle: 'hidden roles · 5–10 players',
  blurb: 'Liberals vs. secret Fascists. Elect governments, pass policies, and find Hitler before it’s too late.',
  seatOptions: [5, 6, 7, 8, 9, 10],
  defaultSeats: 7,
  cfgFields: [],
  defaultCfg: () => ({}),
  teamOf: () => null,
  rulesHTML: `
    <p><b>Teams:</b> the Liberals are the majority, but nobody knows who's who. The Fascists know each other and know who Hitler is. In 5–6 player games Hitler also knows the Fascists; with 7+ players, Hitler doesn't know who anyone is.</p>
    <p><b>Each round:</b> the President (this moves clockwise) nominates a Chancellor. The last elected President and Chancellor can't be nominated (with 5 or fewer players alive, only the last Chancellor). Everyone votes <b>Ja</b> or <b>Nein</b>. It needs more than half to pass, so a tie fails.</p>
    <ul>
      <li>If the vote fails, the election tracker moves up one. After 3 failed elections in a row, the top policy is enacted automatically, with no power.</li>
      <li>If it passes and 3+ Fascist policies are already out, and the new Chancellor is <b>Hitler</b>, the Fascists win.</li>
      <li>Otherwise the President draws 3 policies and discards 1, then the Chancellor discards 1 of the 2 left and <b>enacts</b> the other. Either of them may lie about what they saw!</li>
    </ul>
    <p><b>Powers:</b> some Fascist policies give the President a power: Investigate (see one player's party), Special Election (pick the next President), Peek (see the top 3 policies) or Execution (kill a player). After 5 Fascist policies, the Chancellor can propose a <b>veto</b>, and if the President agrees both policies are thrown out.</p>
    <p><b>Liberals win</b> with 5 Liberal policies, or by executing Hitler. <b>Fascists win</b> with 6 Fascist policies, or by electing Hitler Chancellor after 3 Fascist policies.</p>
    <p class="muted sm">Fan-made, non-commercial version. Secret Hitler is by Goat, Wolf, &amp; Cabbage (CC BY-NC-SA 4.0).</p>`,

  init(cfg, n, names) {
    const nF = n <= 6 ? 1 : n <= 8 ? 2 : 3;
    const roles = shuffle(['hitler', ...Array(nF).fill('fascist'), ...Array(n - nF - 1).fill('liberal')]);
    const f = {
      cfg, n, names, roles,
      alive: Array(n).fill(true),
      deck: shuffle([...Array(6).fill('L'), ...Array(11).fill('F')]),
      discard: [],
      libs: 0, fascs: 0, tracker: 0,
      rotation: Math.floor(Math.random() * n) - 1,
      pres: null, nominee: null, chan: null, lastPres: null, lastChan: null,
      votes: {}, lastVote: null, round: 0, phase: 'nominate',
      hand: null, peek: null, power: null, vetoAsked: false,
      investigated: [], invResults: {}, // invResults[pres] = [{target, party}]
      claimable: {}, // seat -> {kind, ...}
      legRecord: null, // truth of last session, for bots' claims
      log: [], chat: [], winner: null, reason: null,
    };
    if (f.rotation < 0) f.rotation = n - 1;
    startRound(f);
    return f;
  },

  act(f, seat, a) {
    if (a.type === 'chat') {
      const text = String(a.text || '').trim().slice(0, 200);
      if (!text) return;
      f.chat.push({ s: seat, text, at: Date.now() });
      if (f.chat.length > 120) f.chat.splice(0, f.chat.length - 120);
      return;
    }
    if (a.type === 'claim') {
      const c = f.claimable[seat];
      if (!c || c.kind !== a.kind) throw new Error('Nothing to claim');
      const allowed = {
        pres3: ['LLL', 'LLF', 'LFF', 'FFF'], chan2: ['LL', 'LF', 'FF'], peek3: ['LLL', 'LLF', 'LFF', 'FFF'], inv: ['L', 'F'],
      }[c.kind];
      if (!allowed.includes(a.value)) throw new Error('Bad claim');
      f.log.push({ t: 'claim', seat, kind: c.kind, value: a.value, target: c.target });
      delete f.claimable[seat];
      return;
    }
    if (f.phase === 'over') throw new Error('Game over');
    if (!f.alive[seat]) throw new Error('You’ve been executed');

    if (a.type === 'nominate') {
      if (f.phase !== 'nominate' || seat !== f.pres) throw new Error('Only the President nominates');
      if (!eligibleChancellors(f).includes(a.target)) throw new Error('That player can’t be Chancellor');
      f.nominee = a.target;
      f.votes = {};
      f.phase = 'vote';
      f.log.push({ t: 'nominate', pres: f.pres, chan: a.target });
      return;
    }
    if (a.type === 'vote') {
      if (f.phase !== 'vote') throw new Error('No vote right now');
      f.votes[seat] = !!a.ja;
      const voters = alive(f);
      if (voters.some((s) => f.votes[s] === undefined)) return;
      const ja = voters.filter((s) => f.votes[s]).length;
      const passed = ja > voters.length / 2;
      f.lastVote = { pres: f.pres, chan: f.nominee, votes: { ...f.votes }, passed, round: f.round };
      f.log.push({ t: 'vote', pres: f.pres, chan: f.nominee, passed, ja, nein: voters.length - ja });
      if (!passed) { failElection(f); return; }
      f.chan = f.nominee;
      f.lastPres = f.pres;
      f.lastChan = f.chan;
      f.tracker = 0;
      if (f.fascs >= 3 && f.roles[f.chan] === 'hitler') return win(f, 'F', 'Hitler was elected Chancellor');
      if (f.fascs >= 3) f.log.push({ t: 'notHitler', seat: f.chan });
      ensureDeck(f);
      f.hand = f.deck.splice(0, 3);
      f.legRecord = { pres: f.pres, chan: f.chan, drew: f.hand.slice().sort().reverse().join('') };
      f.phase = 'legPres';
      return;
    }
    if (a.type === 'discard') {
      if (f.phase === 'legPres' && seat === f.pres) {
        const i = a.index;
        if (!(i >= 0 && i < 3)) throw new Error('Pick a policy');
        f.discard.push(f.hand.splice(i, 1)[0]);
        f.legRecord.passed = f.hand.slice().sort().reverse().join('');
        f.phase = 'legChan';
        return;
      }
      throw new Error('Not now');
    }
    if (a.type === 'enact') {
      if (f.phase !== 'legChan' || seat !== f.chan) throw new Error('Only the Chancellor enacts');
      const i = a.index;
      if (!(i >= 0 && i < 2)) throw new Error('Pick a policy');
      const policy = f.hand[i];
      f.discard.push(f.hand[1 - i]);
      f.hand = null;
      f.legRecord.enacted = policy;
      f.claimable = { [f.pres]: { kind: 'pres3' }, [f.chan]: { kind: 'chan2' } };
      if (enact(f, policy, false)) return;
      afterEnact(f, policy);
      return;
    }
    if (a.type === 'veto') {
      if (f.phase !== 'legChan' || seat !== f.chan || f.fascs < 5 || f.vetoAsked) throw new Error('Veto not available');
      f.vetoAsked = true;
      f.phase = 'veto';
      f.log.push({ t: 'vetoAsk', chan: f.chan });
      return;
    }
    if (a.type === 'vetoReply') {
      if (f.phase !== 'veto' || seat !== f.pres) throw new Error('Not now');
      f.log.push({ t: 'vetoReply', pres: f.pres, ok: !!a.ok });
      if (!a.ok) { f.phase = 'legChan'; return; }
      f.discard.push(...f.hand);
      f.hand = null;
      ensureDeck(f);
      failElection(f);
      return;
    }
    if (a.type === 'power') {
      if (f.phase !== 'power' || seat !== f.pres) throw new Error('Only the President uses the power');
      const t = a.target;
      if (f.power === 'peek') {
        f.claimable[f.pres] = { kind: 'peek3' };
        f.log.push({ t: 'power', power: 'peek', pres: seat });
        f.peek = null;
        startRound(f);
        return;
      }
      if (t == null || t === seat || !f.alive[t]) throw new Error('Pick another living player');
      if (f.power === 'investigate') {
        if (f.investigated.includes(t)) throw new Error('Already investigated');
        f.investigated.push(t);
        (f.invResults[seat] ||= []).push({ target: t, party: partyOf(f.roles[t]) });
        f.claimable[seat] = { kind: 'inv', target: t };
        f.log.push({ t: 'power', power: 'investigate', pres: seat, target: t });
        startRound(f);
        return;
      }
      if (f.power === 'special') {
        f.log.push({ t: 'power', power: 'special', pres: seat, target: t });
        startRound(f, t);
        return;
      }
      if (f.power === 'execute') {
        f.alive[t] = false;
        f.log.push({ t: 'power', power: 'execute', pres: seat, target: t });
        if (f.roles[t] === 'hitler') return win(f, 'L', 'Hitler was executed');
        startRound(f);
        return;
      }
    }
    throw new Error('Unknown action');
  },

  pending(f) {
    if (f.phase === 'nominate' || f.phase === 'legPres' || f.phase === 'veto' || f.phase === 'power') return [f.pres];
    if (f.phase === 'legChan') return [f.chan];
    if (f.phase === 'vote') return alive(f).filter((s) => f.votes[s] === undefined);
    return [];
  },
  optional(f) {
    return Object.keys(f.claimable).map(Number);
  },
  botDelay: (f) => (f.phase === 'vote' ? 700 : 1400),
  bot: botMove,

  publicView(f) {
    return {
      phase: f.phase, names: f.names, n: f.n, alive: f.alive,
      pres: f.pres, nominee: f.nominee, chan: f.chan, lastPres: f.lastPres, lastChan: f.lastChan,
      libs: f.libs, fascs: f.fascs, tracker: f.tracker, deckCount: f.deck.length, discardCount: f.discard.length,
      voted: alive(f).filter((s) => f.votes[s] !== undefined),
      lastVote: f.lastVote, power: f.power, powers: powerTrack(f.n), round: f.round,
      eligible: f.phase === 'nominate' ? eligibleChancellors(f) : [],
      investigated: f.investigated, vetoAsked: f.vetoAsked,
      log: f.log.slice(-80), chat: f.chat.slice(-80),
      winner: f.winner, reason: f.reason,
      roles: f.phase === 'over' ? f.roles : null,
    };
  },
  privateView(f, seat) {
    const role = f.roles[seat];
    const knows = role === 'fascist' || (role === 'hitler' && f.n <= 6);
    const team = knows ? f.roles.map((r, i) => (r !== 'liberal' && i !== seat ? { seat: i, role: r } : null)).filter(Boolean) : [];
    const v = { role, party: partyOf(role), team, claim: f.claimable[seat] || null, inv: f.invResults[seat] || [] };
    if (f.phase === 'legPres' && seat === f.pres) v.hand = f.hand;
    if ((f.phase === 'legChan' || f.phase === 'veto') && seat === f.chan) v.hand = f.hand;
    if (f.phase === 'veto' && seat === f.pres) v.vetoCards = f.hand;
    if (f.phase === 'power' && f.power === 'peek' && seat === f.pres) v.peek = f.peek;
    if (f.phase === 'vote' && f.votes[seat] !== undefined) v.myVote = f.votes[seat];
    return v;
  },
  render,
};
export default game;

// ---------- bots ----------
function suspicion(f) {
  const sus = Array(f.n).fill(0);
  for (const e of f.log) {
    if (e.t === 'enact' && !e.chaos) {
      const d = e.policy === 'F' ? 2 : -1;
      sus[e.pres] += d;
      sus[e.chan] += d * 1.5;
    }
    if (e.t === 'claim' && e.kind === 'inv' && e.value === 'F') sus[e.target] += 3;
  }
  return sus;
}
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function botMove(f, seat) {
  const role = f.roles[seat];
  const fasc = role !== 'liberal';
  const knowsTeam = role === 'fascist' || (role === 'hitler' && f.n <= 6);
  const isTeam = (s) => knowsTeam && f.roles[s] !== 'liberal';
  const sus = suspicion(f);
  const others = alive(f).filter((s) => s !== seat);

  // claims (optional actions)
  if (f.claimable[seat]) {
    const c = f.claimable[seat];
    const r = f.legRecord || {};
    if (c.kind === 'pres3') {
      let v = r.drew || 'LFF';
      if (fasc && r.enacted === 'F' && v.includes('L')) v = v.replace('L', 'F');
      return { type: 'claim', kind: 'pres3', value: sortClaim(v) };
    }
    if (c.kind === 'chan2') {
      let v = r.passed || 'FF';
      if (fasc && r.enacted === 'F' && v.includes('L')) v = 'FF';
      return { type: 'claim', kind: 'chan2', value: sortClaim(v) };
    }
    if (c.kind === 'peek3') return { type: 'claim', kind: 'peek3', value: 'LFF' };
    if (c.kind === 'inv') {
      const truth = partyOf(f.roles[c.target]);
      let v = truth;
      if (fasc && isTeam(c.target)) v = 'L';
      else if (fasc && Math.random() < 0.5) v = 'F';
      return { type: 'claim', kind: 'inv', value: v };
    }
  }

  if (f.phase === 'nominate') {
    const el = eligibleChancellors(f);
    if (fasc && knowsTeam) {
      const hitler = el.find((s) => f.roles[s] === 'hitler');
      if (hitler != null && f.fascs >= 3) return { type: 'nominate', target: hitler };
      const mate = el.filter(isTeam);
      if (mate.length && Math.random() < 0.5) return { type: 'nominate', target: pick(mate) };
    }
    el.sort((a, b) => sus[a] - sus[b] + (Math.random() - 0.5));
    return { type: 'nominate', target: el[0] };
  }
  if (f.phase === 'vote') {
    const gov = [f.pres, f.nominee];
    if (gov.includes(seat)) return { type: 'vote', ja: true };
    if (fasc && knowsTeam) {
      if (f.fascs >= 3 && f.roles[f.nominee] === 'hitler') return { type: 'vote', ja: true };
      if (gov.some(isTeam)) return { type: 'vote', ja: true };
      return { type: 'vote', ja: Math.random() < 0.45 };
    }
    if (f.tracker === 2) return { type: 'vote', ja: Math.random() < 0.8 };
    if (f.fascs >= 3 && !fasc) {
      // careful: Hitler could be elected
      const risk = sus[f.nominee];
      return { type: 'vote', ja: risk <= 0 && Math.random() < 0.6 };
    }
    const s = sus[f.pres] + sus[f.nominee];
    return { type: 'vote', ja: s <= 1 ? Math.random() < 0.8 : Math.random() < 0.3 };
  }
  if (f.phase === 'legPres') {
    const h = f.hand;
    let i;
    if (!fasc) i = h.indexOf('F');
    else i = Math.random() < 0.8 ? h.indexOf('L') : h.indexOf('F');
    if (i < 0) i = 0;
    return { type: 'discard', index: i };
  }
  if (f.phase === 'legChan') {
    const h = f.hand;
    if (!fasc && h[0] === 'F' && h[1] === 'F' && f.fascs >= 5 && !f.vetoAsked) return { type: 'veto' };
    let want = fasc ? (Math.random() < 0.85 ? 'F' : 'L') : 'L';
    let i = h.indexOf(want);
    if (i < 0) i = 0;
    return { type: 'enact', index: i };
  }
  if (f.phase === 'veto') {
    const ok = !fasc && f.hand.every((p) => p === 'F');
    return { type: 'vetoReply', ok };
  }
  if (f.phase === 'power') {
    if (f.power === 'peek') return { type: 'power' };
    let cands = others;
    if (f.power === 'investigate') cands = cands.filter((s) => !f.investigated.includes(s));
    if (!cands.length) cands = others;
    let target;
    if (f.power === 'special') {
      const mates = cands.filter(isTeam);
      target = fasc && mates.length ? pick(mates) : cands.sort((a, b) => sus[a] - sus[b])[0];
    } else if (fasc && knowsTeam) {
      const nonTeam = cands.filter((s) => !isTeam(s));
      target = pick(nonTeam.length ? nonTeam : cands);
    } else {
      target = cands.sort((a, b) => sus[b] - sus[a] + (Math.random() - 0.5) * 0.5)[0];
    }
    return { type: 'power', target };
  }
  return null;
}
const sortClaim = (v) => v.split('').sort().reverse().join(''); // L's first

// ---------- UI ----------
let ui = { showRole: false, pickTarget: null, seenInv: 0, tab: 'log' };

function policyHTML(p, attrs = '', cls = '') {
  return `<div class="policy ${p === 'L' ? 'lib' : 'fas'} ${cls}" ${attrs}><span>${p === 'L' ? '🕊' : '☠'}</span><b>${PARTY_NAME[p]}</b></div>`;
}
const claimText = (v) => v.split('').map((c) => `<span class="pc ${c === 'L' ? 'lib' : 'fas'}">${c}</span>`).join('');

function describe(e, names) {
  const nm = (s) => `<b>${esc(names[s])}</b>`;
  switch (e.t) {
    case 'nominate': return `${nm(e.pres)} nominated ${nm(e.chan)} for Chancellor`;
    case 'vote': return `Vote ${e.passed ? '<span class="pos">passed</span>' : '<span class="neg">failed</span>'} (${e.ja} Ja · ${e.nein} Nein)`;
    case 'enact': return e.chaos ? `Chaos! The top policy was enacted: <b class="${e.policy === 'L' ? 'libtxt' : 'fastxt'}">${PARTY_NAME[e.policy]}</b>` : `${nm(e.pres)} & ${nm(e.chan)} enacted a <b class="${e.policy === 'L' ? 'libtxt' : 'fastxt'}">${PARTY_NAME[e.policy]}</b> policy`;
    case 'chaos': return 'Three failed elections: the country is in chaos';
    case 'shuffle': return 'The policy deck was reshuffled';
    case 'notHitler': return `${nm(e.seat)} is confirmed <b>not Hitler</b>`;
    case 'vetoAsk': return `${nm(e.chan)} proposed a veto`;
    case 'vetoReply': return `${nm(e.pres)} ${e.ok ? 'agreed to the veto — both policies discarded' : 'refused the veto'}`;
    case 'power':
      if (e.power === 'peek') return `${nm(e.pres)} peeked at the top 3 policies`;
      if (e.power === 'investigate') return `${nm(e.pres)} investigated ${nm(e.target)}`;
      if (e.power === 'special') return `${nm(e.pres)} called a special election: ${nm(e.target)} is next President`;
      if (e.power === 'execute') return `${nm(e.pres)} executed ${nm(e.target)} 💀`;
      return '';
    case 'claim': {
      const k = { pres3: 'drew', chan2: 'was handed', peek3: 'saw on top' }[e.kind];
      if (e.kind === 'inv') return `📣 ${nm(e.seat)} claims ${nm(e.target)} is <b class="${e.value === 'L' ? 'libtxt' : 'fastxt'}">${PARTY_NAME[e.value]}</b>`;
      return `📣 ${nm(e.seat)} claims they ${k} ${claimText(e.value)}`;
    }
    case 'win': return `<b>${e.team === 'L' ? 'Liberals' : 'Fascists'} win!</b> ${e.reason}`;
  }
  return '';
}

function render(root, ctx) {
  const { pub, priv, mySeat, send, isHost, seats } = ctx;
  const me = mySeat ?? 0;
  const names = pub.names;
  if (ui.lastRound != null && pub.round < ui.lastRound) ui = { showRole: false, pickTarget: null, seenInv: 0, tab: 'log' };
  ui.lastRound = pub.round;
  const amAlive = pub.alive[me];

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

  // boards
  const libSlots = Array.from({ length: 5 }, (_, i) => `<div class="slot lib ${i < pub.libs ? 'on' : ''}">${i < pub.libs ? '🕊' : i === 4 ? '🏆' : ''}</div>`).join('');
  const fasSlots = Array.from({ length: 6 }, (_, i) => {
    const p = pub.powers[i];
    return `<div class="slot fas ${i < pub.fascs ? 'on' : ''}" title="${p ? POWER_LABEL[p] : ''}">${i < pub.fascs ? '☠' : i === 5 ? '🏆' : p ? `<small>${POWER_ICON[p]}</small>` : ''}${i >= 2 && i < 5 && i >= pub.fascs ? '<i class="hz"></i>' : ''}</div>`;
  }).join('');
  const tracker = [0, 1, 2].map((i) => `<span class="dot ${i < pub.tracker ? 'on' : ''}"></span>`).join('');

  // players
  const lv = pub.phase !== 'vote' && pub.lastVote && pub.lastVote.round >= pub.round - 1 ? pub.lastVote : null;
  const pickable = new Set();
  let pickAction = null;
  if (amAlive && pub.pres === me && pub.phase === 'nominate') { pub.eligible.forEach((s) => pickable.add(s)); pickAction = 'nominate'; }
  if (amAlive && pub.pres === me && pub.phase === 'power' && pub.power !== 'peek') {
    pub.alive.forEach((a, s) => { if (a && s !== me && !(pub.power === 'investigate' && pub.investigated.includes(s))) pickable.add(s); });
    pickAction = 'power';
  }
  const teamMap = Object.fromEntries((priv?.team || []).map((t) => [t.seat, t.role]));
  const playerChip = (s) => {
    const badges = [];
    if (s === pub.pres) badges.push('<span class="badge pres">President</span>');
    if (pub.phase === 'vote' && s === pub.nominee) badges.push('<span class="badge chan">Nominee</span>');
    if (s === pub.chan && ['legPres', 'legChan', 'veto'].includes(pub.phase)) badges.push('<span class="badge chan">Chancellor</span>');
    if (pub.phase === 'nominate' && (s === pub.lastChan || (s === pub.lastPres && pub.alive.filter(Boolean).length > 5)) && s !== pub.pres) badges.push('<span class="badge tl">term-limited</span>');
    let voteMark = '';
    if (pub.phase === 'vote') voteMark = pub.voted.includes(s) ? '<span class="vm done">✓ voted</span>' : pub.alive[s] ? '<span class="vm">…</span>' : '';
    else if (lv && lv.votes[s] !== undefined) voteMark = `<span class="vm ${lv.votes[s] ? 'ja' : 'nein'}">${lv.votes[s] ? 'Ja!' : 'Nein'}</span>`;
    const roleTag = pub.roles ? `<span class="rtag ${pub.roles[s]}">${ROLE_NAME[pub.roles[s]]}</span>` : teamMap[s] && ui.showRole ? `<span class="rtag ${teamMap[s]}">${ROLE_NAME[teamMap[s]]}</span>` : '';
    return `<div class="sh-player ${pub.alive[s] ? '' : 'dead'} ${pickable.has(s) ? 'clickable' : ''} ${ui.pickTarget === s ? 'sel' : ''}" ${pickable.has(s) ? `data-pick="${s}"` : ''}>
      <div class="seat-name">${pub.alive[s] ? '' : '💀 '}${esc(names[s])}${s === me ? ' (you)' : ''}${seats?.[s]?.bot ? ' <span class="tag bot">BOT</span>' : ''}</div>
      <div class="badges">${badges.join('')}${roleTag}</div>${voteMark}
    </div>`;
  };

  // role card
  const role = priv?.role;
  const roleCard = role ? `<div class="role-card ${ui.showRole ? role : 'hidden'}" data-act="toggleRole">
    ${ui.showRole ? `<div><div class="muted sm">Your secret role</div><div class="role-name">${ROLE_NAME[role]}</div>
      <div class="sm">Party: <b>${PARTY_NAME[priv.party]}</b></div>
      ${priv.team.length ? `<div class="sm">Your team: ${priv.team.map((t) => `${esc(names[t.seat])} (${ROLE_NAME[t.role]})`).join(', ')}</div>` : role === 'hitler' ? '<div class="sm muted">You don’t know who the Fascists are.</div>' : ''}
      ${priv.inv.length ? `<div class="sm">Investigations: ${priv.inv.map((r) => `${esc(names[r.target])} is <b class="${r.party === 'L' ? 'libtxt' : 'fastxt'}">${PARTY_NAME[r.party]}</b>`).join('; ')}</div>` : ''}
      <div class="muted sm">Tap to hide</div></div>` : '<div>🔒 Tap to see your secret role <span class="muted sm">(cover your screen!)</span></div>'}
  </div>` : '';

  // action panel
  let panel = '';
  let status = '';
  const P = (s) => esc(names[s]);
  if (pub.phase === 'nominate') {
    if (pub.pres === me) {
      panel = `<div class="sh-panel"><b>You’re President.</b> Tap a player to nominate as Chancellor.
        ${ui.pickTarget != null && pickable.has(ui.pickTarget) ? `<button class="btn primary" data-act="nominate">Nominate ${P(ui.pickTarget)}</button>` : ''}</div>`;
    } else status = `${P(pub.pres)} (President) is choosing a Chancellor…`;
  } else if (pub.phase === 'vote') {
    const mv = priv?.myVote;
    if (amAlive) {
      panel = `<div class="sh-panel"><div>Vote on <b>President ${P(pub.pres)}</b> + <b>Chancellor ${P(pub.nominee)}</b></div>
        <div class="row center-row"><button class="vote-btn ja ${mv === true ? 'sel' : ''}" data-vote="1">Ja!</button><button class="vote-btn nein ${mv === false ? 'sel' : ''}" data-vote="0">Nein</button></div>
        <div class="muted sm">${pub.voted.length}/${pub.alive.filter(Boolean).length} voted${mv !== undefined ? ' · you can change your vote until everyone has voted' : ''}</div></div>`;
    } else status = 'Voting in progress…';
  } else if (pub.phase === 'legPres') {
    if (pub.pres === me && priv?.hand) {
      panel = `<div class="sh-panel"><b>Legislative session.</b> Tap a policy to <b>discard</b>. The other two go to ${P(pub.chan)}.
        <div class="row center-row">${priv.hand.map((p, i) => policyHTML(p, `data-discard="${i}"`, 'clickable')).join('')}</div></div>`;
    } else status = `President ${P(pub.pres)} is choosing a policy to discard…`;
  } else if (pub.phase === 'legChan') {
    if (pub.chan === me && priv?.hand) {
      const veto = pub.fascs >= 5 && !pub.vetoAsked;
      panel = `<div class="sh-panel"><b>You’re Chancellor.</b> Tap the policy to <b>enact</b>.
        <div class="row center-row">${priv.hand.map((p, i) => policyHTML(p, `data-enact="${i}"`, 'clickable')).join('')}</div>
        ${veto ? '<button class="btn" data-act="veto">Propose veto</button>' : pub.vetoAsked ? '<div class="muted sm">The President refused the veto. You must enact one.</div>' : ''}</div>`;
    } else status = `Chancellor ${P(pub.chan)} is choosing a policy to enact…`;
  } else if (pub.phase === 'veto') {
    if (pub.pres === me) {
      panel = `<div class="sh-panel"><b>${P(pub.chan)} proposes a veto.</b> Discard both policies?
        <div class="row center-row">${(priv?.vetoCards || []).map((p) => policyHTML(p)).join('')}</div>
        <div class="row center-row"><button class="btn primary" data-veto="1">Agree to veto</button><button class="btn" data-veto="0">Refuse</button></div></div>`;
    } else status = `President ${P(pub.pres)} is deciding on the veto…`;
  } else if (pub.phase === 'power') {
    const label = POWER_LABEL[pub.power];
    if (pub.pres === me) {
      if (pub.power === 'peek') {
        panel = `<div class="sh-panel"><b>Presidential power: Peek.</b> These are the next 3 policies (top first):
          <div class="row center-row">${(priv?.peek || []).map((p) => policyHTML(p)).join('')}</div>
          <button class="btn primary" data-act="peekDone">Done</button></div>`;
      } else {
        const verb = { investigate: 'Investigate', special: 'Make President', execute: 'Execute' }[pub.power];
        const help = { investigate: 'Tap a player to secretly see their party.', special: 'Tap a player to make them the next President.', execute: 'Tap a player to execute them. If it’s Hitler, Liberals win.' }[pub.power];
        panel = `<div class="sh-panel"><b>Presidential power: ${label}.</b> ${help}
          ${ui.pickTarget != null && pickable.has(ui.pickTarget) ? `<button class="btn ${pub.power === 'execute' ? 'danger' : 'primary'}" data-act="power">${verb} ${P(ui.pickTarget)}</button>` : ''}</div>`;
      }
    } else status = `President ${P(pub.pres)} is using a power: ${label}…`;
  }

  // claim panel
  let claimPanel = '';
  const c = priv?.claim;
  if (c) {
    const opts = { pres3: ['LLL', 'LLF', 'LFF', 'FFF'], chan2: ['LL', 'LF', 'FF'], peek3: ['LLL', 'LLF', 'LFF', 'FFF'], inv: ['L', 'F'] }[c.kind];
    const q = { pres3: 'What did you draw?', chan2: 'What were you handed?', peek3: 'What did you see on top?', inv: `What is ${P(c.target)}?` }[c.kind];
    claimPanel = `<div class="sh-claim"><span class="muted sm">📣 Post a claim (optional): ${q}</span>
      <div class="row wrap">${opts.map((o) => `<button class="btn xs" data-claim="${c.kind}:${o}">${c.kind === 'inv' ? PARTY_NAME[o] : claimText(o)}</button>`).join('')}</div></div>`;
  }

  // investigation result popup
  let modal = '';
  if (priv?.inv?.length > ui.seenInv) {
    const r = priv.inv[priv.inv.length - 1];
    modal = `<div class="modal"><div class="modal-box center"><h3>Investigation result</h3>
      <p>${P(r.target)} is a member of the</p><div class="role-name ${r.party === 'L' ? 'libtxt' : 'fastxt'}">${PARTY_NAME[r.party]} Party</div>
      <p class="muted sm">Only you can see this. You can claim whatever you want.</p>
      <button class="btn primary" data-act="seenInv">Got it</button></div></div>`;
  }
  if (pub.phase === 'over') {
    const myTeamWon = priv && priv.party === pub.winner;
    modal = `<div class="modal"><div class="modal-box"><h3>${pub.winner === 'L' ? '🕊 Liberals win!' : '☠ Fascists win!'}</h3>
      <p>${esc(pub.reason)}.${priv ? ` ${myTeamWon ? 'Your team won 🎉' : 'Your team lost.'}` : ''}</p>
      <div class="reveal">${names.map((n, s) => `<div class="rv ${pub.roles[s]}"><b>${esc(n)}</b> ${ROLE_NAME[pub.roles[s]]}${pub.alive[s] ? '' : ' 💀'}</div>`).join('')}</div>
      ${isHost ? '<button class="btn primary" data-act="restart">Play again (new roles)</button>' : '<p class="muted">Waiting for the host to start a new game.</p>'}
      <button class="btn" data-act="closeOver">View the board</button></div></div>`;
    if (ui.closedOver) modal = '';
  } else ui.closedOver = false;

  const logHTML = pub.log.slice().reverse().map((e) => `<li>${describe(e, names)}</li>`).join('');
  const chatHTML = pub.chat.slice().reverse().map((m) => `<li><b>${esc(names[m.s])}:</b> ${esc(m.text)}</li>`).join('') || '<li class="muted">No messages yet</li>';
  const lastEvent = pub.log.length ? describe(pub.log[pub.log.length - 1], names) : 'The game has begun. Check your secret role!';

  main.innerHTML = `
    <div class="boards">
      <div class="board lib"><div class="bl">Liberal</div><div class="slots">${libSlots}</div></div>
      <div class="board fas"><div class="bl">Fascist</div><div class="slots">${fasSlots}</div></div>
      <div class="board-meta"><span>Election tracker ${tracker}</span><span>Deck ${pub.deckCount}</span><span>Discard ${pub.discardCount}</span></div>
    </div>
    ${roleCard}
    <div class="sh-players">${pub.names.map((_, s) => playerChip(s)).join('')}</div>
    <div class="banner">${lastEvent}</div>
    ${status ? `<div class="gz-status">${status}</div>` : ''}
    ${amAlive ? panel : '<div class="sh-panel muted">You’ve been executed. You can still watch and chat, but stay quiet about your role!</div>'}
    ${claimPanel}
    <div class="sh-tabs"><button class="btn xs ${ui.tab === 'log' ? 'on' : ''}" data-tab="log">Game log</button><button class="btn xs ${ui.tab === 'chat' ? 'on' : ''}" data-tab="chat">Chat (${pub.chat.length})</button></div>
    <ul class="sh-feed">${ui.tab === 'log' ? logHTML : chatHTML}</ul>
    ${modal}`;

  root.onclick = (e) => {
    const t = e.target.closest('[data-act],[data-pick],[data-vote],[data-discard],[data-enact],[data-veto],[data-claim],[data-tab]');
    if (!t) return;
    const d = t.dataset;
    if (d.pick != null) { ui.pickTarget = +d.pick; }
    else if (d.vote != null) { send({ type: 'vote', ja: d.vote === '1' }); return; }
    else if (d.discard != null) { send({ type: 'discard', index: +d.discard }); return; }
    else if (d.enact != null) { send({ type: 'enact', index: +d.enact }); return; }
    else if (d.veto != null) { send({ type: 'vetoReply', ok: d.veto === '1' }); return; }
    else if (d.claim) { const [kind, value] = d.claim.split(':'); send({ type: 'claim', kind, value }); return; }
    else if (d.tab) ui.tab = d.tab;
    else if (d.act === 'toggleRole') ui.showRole = !ui.showRole;
    else if (d.act === 'nominate') { send({ type: 'nominate', target: ui.pickTarget }); ui.pickTarget = null; return; }
    else if (d.act === 'power') { send({ type: 'power', target: ui.pickTarget }); ui.pickTarget = null; return; }
    else if (d.act === 'peekDone') { send({ type: 'power' }); return; }
    else if (d.act === 'veto') { send({ type: 'veto' }); return; }
    else if (d.act === 'seenInv') ui.seenInv = priv.inv.length;
    else if (d.act === 'restart') { ui = { showRole: false, pickTarget: null, seenInv: 0, tab: 'log' }; send({ type: 'restart' }); return; }
    else if (d.act === 'closeOver') ui.closedOver = true;
    render(root, ctx);
  };
}
