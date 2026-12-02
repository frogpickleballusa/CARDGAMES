// SECRET HITLER — hidden-role game. Engine, bots and UI.
// Rules: https://www.secrethitler.com (CC BY-NC-SA 4.0). This is a fan-made, non-commercial version.
import { shuffle } from '../cards.js';
import { render } from './secrethitler-ui.js';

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
  botDelay: (f) => (f.phase === 'vote' ? 500 : 1000),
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
  // final placing of each seat (1 = best) once the game is over, used for coins
  standings: (f) => (f.phase === 'over' ? f.roles.map((r) => (partyOf(r) === f.winner ? 1 : 2)) : null),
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
