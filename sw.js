/* Bump VERSION on every release: it is what triggers the update prompt. */
const VERSION = '1.0.0', PRE = 'taltal-', CACHE = PRE + VERSION;
const FILES = ['./', 'css/app.css', 'js/app.js', 'js/util.js', 'js/store.js', 'js/wig.js', 'js/ui.js', 'manifest.webmanifest',
  'fonts/fredoka-hebrew.woff2', 'fonts/fredoka-latin.woff2', 'fonts/assistant-hebrew.woff2', 'fonts/assistant-latin.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
/* other apps share this origin, so only this app's caches are touched */
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  }));
});
