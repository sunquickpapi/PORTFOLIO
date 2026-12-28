/* DearSkin booth: keeps a copy of the page on the iPad so it opens without internet */
const CACHE = 'dearskin-booth-2b9e3fdf';
const FILES = ['index.html', 'montserrat.woff2', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dearskin-booth-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    /* newest page when online, saved page when offline or slow */
    e.respondWith((async () => {
      const saved = await caches.match('index.html');
      const fresh = fetch(e.request).then(async r => { if (r.ok && !r.redirected) (await caches.open(CACHE)).put('index.html', r.clone()); return r; });
      if (!saved) return fresh;
      return Promise.race([fresh.then(r => (r.ok ? r : saved)), new Promise(ok => setTimeout(() => ok(saved), 3000))]).catch(() => saved);
    })());
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
