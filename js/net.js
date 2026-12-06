// Supabase networking layer.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const AS = (() => { try { return (new URLSearchParams(location.search).get('as') || '').replace(/\W/g, '').slice(0, 8); } catch (e) { return ''; } })();
export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  // ?as=2 gives a tab its own player identity (handy for testing two players in one browser)
  auth: { persistSession: true, storageKey: 'cg-auth' + AS },
});

let user = null;
// keep the current player in sync (e.g. after opening an email sign-in link)
sb.auth.onAuthStateChange((_e, session) => { if (session?.user) user = session.user; });
// One sign-in at a time: two parts of the app asking at once used to create two anonymous players on
// one device, so the seat was taken as one player and moves were sent as the other (and ignored).
let authing = null;
export async function ensureAuth() {
  if (user) return user;
  return (authing ||= (async () => {
    const { data } = await sb.auth.getSession();
    if (data.session) user = data.session.user;
    else {
      const r = await sb.auth.signInAnonymously();
      if (r.error) throw r.error;
      user = r.data.user;
    }
    return user;
  })().finally(() => { authing = null; }));
}

const friendly = (e) => {
  const m = e?.message || String(e);
  if (m.includes('room_not_found')) return 'No room with that code.';
  if (m.includes('room_full')) return 'That room is full.';
  if (m.includes('seat_taken')) return 'Someone is already sitting there.';
  if (m.includes('game_already_started')) return 'That game already started.';
  if (m.includes('duplicate key')) return 'Room code taken — try again.';
  if (m.includes('not_enough_coins')) return 'Not enough coins yet — play a game to earn more!';
  if (m.includes('all_owned')) return 'You already own every skin! 🎉';
  if (m.includes('not_owned')) return 'You don’t own that skin yet.';
  if (m.includes('sign_in_required')) return 'Sign in with your email first (🪙 button on the home screen).';
  return m;
};
const check = (r) => {
  if (r.error) throw new Error(friendly(r.error));
  return r.data;
};

export async function createRoom(code, game, cfg, seats) {
  return check(await sb.rpc('cg_create_room', { p_code: code, p_game: game, p_cfg: cfg, p_seats: seats }));
}
export async function joinRoom(code, name) {
  return check(await sb.rpc('cg_join_room', { p_code: code, p_name: name }));
}
export async function pickSeat(code, seat) {
  return check(await sb.rpc('cg_pick_seat', { p_code: code, p_seat: seat }));
}
export async function leaveRoom(code) {
  return check(await sb.rpc('cg_leave_room', { p_code: code }));
}
export async function fetchRoom(code) {
  return check(await sb.from('cg_rooms').select('*').eq('code', code).maybeSingle());
}
export async function fetchMyView(code) {
  const rows = check(await sb.from('cg_hands').select('seat,view').eq('code', code).eq('uid', user.id));
  return rows?.[0] || null;
}
export async function fetchPrivate(code) {
  const r = check(await sb.from('cg_private').select('full_state').eq('code', code).maybeSingle());
  return r?.full_state || null;
}
export async function fetchActions(code, afterId) {
  return check(await sb.from('cg_actions').select('*').eq('code', code).gt('id', afterId || 0).order('id'));
}
export async function sendAction(code, action) {
  return check(await sb.from('cg_actions').insert({ code, uid: user.id, action }));
}
export async function hostSave({ code, ver = null, seats = null, cfg = null, status = null, pub = null, full = null, hands = null, clear = false }) {
  const v = check(await sb.rpc('cg_host_save', {
    p_code: code, p_ver: ver, p_seats: seats, p_cfg: cfg, p_status: status,
    p_pub: pub, p_full: full, p_hands: hands, p_clear_hands: clear,
  }));
  return v;
}

// Finished-hand recaps (Guandan): the host saves each one; anyone in the room can read them.
export async function saveRecap(code, gid, hand, data) {
  check(await sb.from('cg_recaps').upsert({ code, gid, hand, data }));
}
export async function fetchRecaps(code, gid) {
  const rows = check(await sb.from('cg_recaps').select('hand,data').eq('code', code).eq('gid', gid).order('hand'));
  return (rows || []).map((r) => r.data);
}

// Subscribe to room/hand/action changes. Returns an unsubscribe function.
export function subscribe(code, { onRoom, onView, onAction }) {
  const ch = sb.channel('cg-' + code + '-' + Math.random().toString(36).slice(2, 7));
  ch.on('postgres_changes', { event: '*', schema: 'public', table: 'cg_rooms', filter: `code=eq.${code}` }, (p) => p.new && onRoom?.(p.new));
  ch.on('postgres_changes', { event: '*', schema: 'public', table: 'cg_hands', filter: `code=eq.${code}` }, (p) => p.new && p.new.uid === user.id && onView?.(p.new));
  if (onAction) ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'cg_actions', filter: `code=eq.${code}` }, (p) => onAction(p.new));
  ch.subscribe();
  return () => sb.removeChannel(ch);
}

// ---------- coins, skins & account ----------
export const wallet = async () => check(await sb.rpc('cg_wallet'));
export const roll = async () => check(await sb.rpc('cg_roll'));
export const equip = async (skin) => check(await sb.rpc('cg_equip', { p_skin: skin }));
export const claim = async (code) => check(await sb.rpc('cg_claim', { p_code: code }));
export const claimPractice = async (rank, worst) => check(await sb.rpc('cg_claim_practice2', { p_rank: rank, p_worst: worst ?? null }));

export function account() {
  return { email: user?.email || null, anon: !user || user.is_anonymous || !user.email };
}
const back = () => location.origin + location.pathname;
// Save this player's coins to an email. A brand-new email is attached to the current player
// (same coins); an email that already has an account gets a sign-in link instead.
export async function signInEmail(email) {
  await ensureAuth();
  if (account().anon) {
    const r = await sb.auth.updateUser({ email }, { emailRedirectTo: back() });
    if (!r.error) return 'linked';
    if (!/already|registered|exists/i.test(r.error.message)) throw new Error(r.error.message);
  }
  const r2 = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: back() } });
  if (r2.error) throw new Error(r2.error.message);
  return 'signin';
}
// get a fresh sign-in token (e.g. right after adding an email, so it no longer says "guest")
export async function refresh() {
  const r = await sb.auth.refreshSession();
  if (r.data?.user) user = r.data.user;
  return user;
}
export async function signOut() {
  await sb.auth.signOut();
  user = null;
}
