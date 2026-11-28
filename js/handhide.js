// Swipe sideways across your cards to flip them face down (and back up), like the Guandan Table site.
// While hidden, tapping a card does nothing, so nobody can peek by watching you select.
const hidden = {}; // gameId -> bool
let swallowUntil = 0;

export const isHidden = (gameId) => !!hidden[gameId];

// Call once per render, after the hand's HTML is in place.
// root: the game's root element; handSel: selector for the hand container; cardSel: selector for its cards.
export function applyHandHide(root, gameId, handSel, cardSel) {
  const hand = root.querySelector(handSel);
  if (!hand) return;
  hand.classList.add('hideable');
  hand.querySelectorAll(cardSel).forEach((el, i) => el.style.setProperty('--i', i));
  hand.classList.toggle('hand-down', !!hidden[gameId]);
  if (root._hideBound === gameId) return;
  root._hideBound = gameId;
  let sx = null, sy = 0;
  root.addEventListener('pointerdown', (e) => {
    if (!e.target.closest(handSel)) return;
    sx = e.clientX; sy = e.clientY;
  });
  root.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dy) < 45) {
      hidden[gameId] = !hidden[gameId];
      swallowUntil = Date.now() + 400;
      root.querySelector(handSel)?.classList.toggle('hand-down', hidden[gameId]);
    }
  });
  root.addEventListener('pointercancel', () => { sx = null; });
  // block card taps while hidden (or right after a swipe), before the game's own click handler sees them
  root.addEventListener('click', (e) => {
    if (!e.target.closest(handSel)) return;
    if (hidden[gameId] || Date.now() < swallowUntil) { e.stopPropagation(); e.preventDefault(); }
  }, true);
}
