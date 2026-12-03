// Card Night service worker: lets the app install and open offline.
// Network-first for the app's own files, so updates show up right away;
// falls back to the cached copy when offline. Supabase/fonts are not cached here.
const CACHE = 'card-night-v54';
const SHELL = ['./', './index.html', './css/style.css', './js/app.js', './js/cards.js', './js/host.js', './js/fx.js', './js/gacha.js', './js/coin.js', './js/skins.js', './js/skinfx.js', './js/skinanim.js', './css/skins.css', './js/config.js',
  './js/games/gongzhu.js', './js/games/gongzhu-ui.js', './js/games/literature.js', './js/games/literature-ui.js',
  './js/games/secrethitler.js', './js/games/secrethitler-ui.js',
  './js/games/napoleon.js', './js/games/napoleon-ui.js', './js/games/tunk.js', './js/games/tunk-ui.js', './js/games/tunk-rules.js',
  './js/games/guandan.js', './js/games/guandan-ui.js', './js/games/guandan/engine.js', './js/games/guandan/bot.js', './js/games/guandan/recap.js', './icons/icon-192.png', './icons/logo.svg', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    // 'no-cache' = always ask GitHub if the file changed (it otherwise reuses copies for up to 10 minutes)
    fetch(e.request, { cache: 'no-cache' }).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
  );
});
