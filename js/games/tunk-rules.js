// Shared Tunk helpers (used by the engine and the UI).
const VAL = { A: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, T: 10, J: 10, Q: 10, K: 10 };
const ORDER = 'A23456789TJQK';
export const val = (c) => VAL[c[0]];
export const total = (h) => h.reduce((s, c) => s + val(c), 0);
export const ord = (c) => ORDER.indexOf(c[0]) + 1; // A=1 … K=13 (ace low only)

// What kind of discard is this? 'single' | 'book' | 'run' | null (not allowed)
export function discardKind(cards, cfg = {}) {
  if (!cards || !cards.length) return null;
  if (cards.length === 1) return 'single';
  const minBook = cfg.pairs ? 2 : 3;
  if (new Set(cards.map((c) => c[0])).size === 1 && cards.length >= minBook && cards.length <= 4) return 'book';
  if (cards.length >= 3 && new Set(cards.map((c) => c[1])).size === 1) {
    const o = cards.map(ord).sort((a, b) => a - b);
    if (o.every((x, i) => i === 0 || x === o[i - 1] + 1)) return 'run';
  }
  return null;
}

// Which cards of the previous player's discard can be picked up?
// Any card of a book/single; only the two ends of a run.
export function pickable(group) {
  if (!group || !group.cards.length) return [];
  if (group.kind === 'run' && group.cards.length > 1) {
    const s = group.cards.slice().sort((a, b) => ord(a) - ord(b));
    return [s[0], s[s.length - 1]];
  }
  return group.cards.slice();
}

const SUIT_ORDER = { S: 0, H: 1, C: 2, D: 3 };
export const sortHand = (h) => h.slice().sort((a, b) => ord(a) - ord(b) || SUIT_ORDER[a[1]] - SUIT_ORDER[b[1]]);

// Every legal discard from a hand (used by bots and the UI hint).
export function allDiscards(hand, cfg = {}) {
  const out = hand.map((c) => [c]);
  const byRank = {};
  for (const c of hand) (byRank[c[0]] ||= []).push(c);
  const minBook = cfg.pairs ? 2 : 3;
  for (const cs of Object.values(byRank)) {
    if (cs.length >= minBook) {
      // all subsets of size >= minBook
      const n = cs.length;
      for (let m = 1; m < 1 << n; m++) {
        const sub = cs.filter((_, i) => m & (1 << i));
        if (sub.length >= minBook) out.push(sub);
      }
    }
  }
  const bySuit = {};
  for (const c of hand) (bySuit[c[1]] ||= []).push(c);
  for (const cs of Object.values(bySuit)) {
    const s = cs.slice().sort((a, b) => ord(a) - ord(b));
    for (let i = 0; i < s.length; i++) {
      for (let j = i + 2; j < s.length; j++) {
        const seq = s.slice(i, j + 1);
        if (discardKind(seq, cfg) === 'run') out.push(seq);
        else break;
      }
    }
  }
  return out;
}
