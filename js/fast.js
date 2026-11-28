// Fast lane: moves and table updates go straight between devices over a Supabase Realtime
// broadcast channel (~40 ms) instead of waiting on database writes. The database path stays
// on as the backup and the saved record, so nothing is lost if a broadcast is missed.
//
// Each player's device makes its own secret key and saves it where only that player and the
// host can read it. Everything on the channel is encrypted with AES-GCM using that key, so
// nobody else in the room can read your hand or send moves pretending to be you.
import { sb, AS } from './net.js';

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function aesFrom(secret) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode('card-night:' + secret));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function seal(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
  return { iv: b64(iv), ct: b64(ct) };
}
async function open(key, { iv, ct }) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct));
  return JSON.parse(dec.decode(pt));
}

// This device's secret for a room (kept so a reload can keep using it).
function mySecret(code) {
  const k = 'cgk' + AS + '-' + code;
  let s = null;
  try { s = localStorage.getItem(k); } catch (e) { /* private mode */ }
  if (!s) {
    s = b64(crypto.getRandomValues(new Uint8Array(32)));
    try { localStorage.setItem(k, s); } catch (e) { /* ignore */ }
  }
  return s;
}

// Strictly increasing per device, so the host can drop repeats (the same move also arrives via the database).
let lastNonce = 0;
export function nextNonce() {
  lastNonce = Math.max(lastNonce + 1, Date.now());
  return lastNonce;
}

export class Fast {
  constructor({ code, uid, isHost, onDown, onUp }) {
    Object.assign(this, { code, uid, isHost, onDown, onUp });
    this.keys = new Map(); // host: uid -> AES key
    this.myKey = null;
    this.ready = false;
    this.lastKeyFetch = 0;
  }

  async start() {
    const secret = mySecret(this.code);
    this.myKey = await aesFrom(secret);
    if (!this.isHost) {
      const r = await sb.from('cg_keys').upsert({ code: this.code, uid: this.uid, key: secret });
      if (r.error) console.warn('fast lane key', r.error.message);
    } else {
      await this.loadKeys(true);
    }
    this.ch = sb.channel('cgb-' + this.code, { config: { broadcast: { self: false, ack: false } } });
    this.ch.on('broadcast', { event: 'up' }, ({ payload }) => this.isHost && this.gotUp(payload));
    this.ch.on('broadcast', { event: 'down' }, ({ payload }) => !this.isHost && payload?.to === this.uid && this.gotDown(payload));
    await new Promise((res) => {
      const t = setTimeout(res, 4000);
      this.ch.subscribe((st) => { if (st === 'SUBSCRIBED') { this.ready = true; clearTimeout(t); res(); } });
    });
    return this;
  }

  stop() {
    if (this.ch) sb.removeChannel(this.ch);
    this.ch = null;
    this.ready = false;
  }

  // ---- host ----
  async loadKeys(force = false) {
    if (!force && Date.now() - this.lastKeyFetch < 4000) return;
    this.lastKeyFetch = Date.now();
    const r = await sb.from('cg_keys').select('uid,key').eq('code', this.code);
    if (r.error) return;
    for (const row of r.data || []) if (!this.keys.has(row.uid)) this.keys.set(row.uid, await aesFrom(row.key));
  }

  async gotUp(p) {
    if (!p?.from || p.from === this.uid) return;
    if (!this.keys.has(p.from)) await this.loadKeys();
    const key = this.keys.get(p.from);
    if (!key) return;
    let m;
    try { m = await open(key, p); } catch (e) { return; } // not really from that player
    if (m.dir !== 'up' || m.code !== this.code || !m.action) return;
    this.onUp?.(p.from, m.action);
  }

  // Send each guest its own sealed copy of the table plus its private hand.
  async sendViews(list, pub) {
    if (!this.ready) return;
    if (list.some((x) => !this.keys.has(x.uid))) this.loadKeys();
    for (const { uid, view } of list) {
      const key = this.keys.get(uid);
      if (!key) continue;
      const box = await seal(key, { dir: 'down', code: this.code, pub, view });
      this.ch.send({ type: 'broadcast', event: 'down', payload: { to: uid, ...box } });
    }
  }

  // ---- guest ----
  async sendAction(action) {
    if (!this.ready) return false;
    const box = await seal(this.myKey, { dir: 'up', code: this.code, action });
    this.ch.send({ type: 'broadcast', event: 'up', payload: { from: this.uid, ...box } });
    return true;
  }

  async gotDown(p) {
    let m;
    try { m = await open(this.myKey, p); } catch (e) { return; }
    if (m.dir !== 'down' || m.code !== this.code) return;
    this.onDown?.(m.pub, m.view);
  }
}
