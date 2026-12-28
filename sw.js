// Offline support. Raise the version whenever a file changes, so phones pick up the update.
const V = 'faster-menu-3';
const FILES = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'logo.svg', 'js/app.js', 'js/ui.js', 'js/store.js', 'js/logic.js', 'js/figures.js', 'js/data-food.js', 'js/data-gym.js', 'js/views-food.js', 'js/views-gym.js', 'js/views-more.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('faster-menu-') && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
