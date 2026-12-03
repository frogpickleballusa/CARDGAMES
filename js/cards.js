// Shared card utilities. A card is a 2-char string: rank + suit.
// Ranks: 2-9, T (10), J, Q, K, A.  Suits: C D H S.  Jokers: "XB" (black), "XR" (red).
export const SUITS = ['C', 'D', 'H', 'S'];
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
export const SUIT_SYM = { C: '♣', D: '♦', H: '♥', S: '♠' };
export const SUIT_NAME = { C: 'Clubs', D: 'Diamonds', H: 'Hearts', S: 'Spades' };

export const rankOf = (c) => c[0];
export const suitOf = (c) => c[1];
export const rankVal = (c) => RANKS.indexOf(c[0]);
export const isRed = (c) => c[1] === 'H' || c[1] === 'D' || c === 'XR';

export function deck52() {
  const d = [];
  for (const s of SUITS) for (const r of RANKS) d.push(r + s);
  return d;
}

export function shuffle(a) {
  const arr = a.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const rankLabel = (r) => (r === 'T' ? '10' : r);

export function cardLabel(c) {
  if (c[0] === 'X') return c[1] === 'R' ? 'Red Joker' : 'Black Joker';
  return rankLabel(c[0]) + SUIT_SYM[c[1]];
}

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
export { esc };

// HTML for a face-up card. opts: {cls, attrs, small}
export function cardHTML(c, opts = {}) {
  const cls = ['card', isRed(c) ? 'red' : 'black', opts.small ? 'sm' : '', opts.cls || ''].join(' ');
  const attrs = opts.attrs || '';
  if (c[0] === 'X') {
    return `<div class="${cls} joker" data-c="${c}" ${attrs}><span class="cr">JKR</span><span class="cs">★</span></div>`;
  }
  return `<div class="${cls}" data-c="${c}" ${attrs}><span class="cr">${rankLabel(c[0])}<i>${SUIT_SYM[c[1]]}</i></span><span class="cs">${SUIT_SYM[c[1]]}</span></div>`;
}

// data-skin attribute for something that belongs to a seat: that player's own deck skin.
export function skinAttr(pub, seat) {
  const k = seat == null ? null : pub?._skins?.[seat] ?? (pub?._skins ? null : pub?._skin);
  return k && k !== 'classic' ? ` data-skin="${k}"` : '';
}

export function backHTML(opts = {}) {
  return `<div class="card back ${opts.small ? 'sm' : ''} ${opts.cls || ''}"></div>`;
}
