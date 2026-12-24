/* Bump VERSION on every release: it is what triggers the update prompt. */
const VERSION = '1.4.0', PRE = 'taltal-', CACHE = PRE + VERSION;
const FILES = ['./', 'css/app.css', 'js/app.js', 'js/util.js', 'js/store.js', 'js/wig.js', 'js/ui.js', 'js/sync.js', 'js/plan.js', 'js/demo.js', 'preview.html', 'js/sheet-script.txt', 'manifest.webmanifest',
  'fonts/rubik-hebrew.woff2', 'fonts/rubik-latin.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
/* other apps share this origin, so only this app's caches are touched */
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/share')) return e.respondWith(shared(e.request));
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request.mode === 'navigate' && !u.pathname.endsWith('preview.html') ? './' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  }));
});
/* a contact card arriving from the phone's share menu: keep it for the page to pick up */
async function shared(req) {
  try {
    const d = await req.formData(), files = d.getAll('cards').filter(f => typeof f !== 'string' && f.size < 2e7);
    const body = { title: String(d.get('title') || ''), text: String(d.get('text') || ''), cards: await Promise.all(files.map(f => f.text())) };
    await (await caches.open('share-taltal')).put('shared', new Response(JSON.stringify(body)));
  } catch (err) { console.error(err); }
  return Response.redirect('./#/share', 303);
}
