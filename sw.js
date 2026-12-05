/* FIT-OS offline cache. Keeps the app's own files so it opens with no signal.
   Online: always fetch fresh (3 s limit), then refresh the cached copy. Offline or slow: use the cached copy.
   Workout data is not touched here; it stays in localStorage. */
const CACHE = 'fitos-v3';
const FILES = ['./', 'index.html', 'IronLog.html', 'cali.js', 'cali-core.js', 'cali-ui.js', 'coach.html', 'apple-touch-icon.png', 'manifest.webmanifest', 'fitos-body.bin'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fitos-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // fonts, CDN and anything else go straight to the network
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(req).then(res => {
      if (res.ok) cache.put(new Request(url.origin + url.pathname), res.clone()); // one copy per file; cali.js adds ?v=time
      return res;
    });
    net.catch(() => {}); // a late failure after the cache answered is fine
    const slow = new Promise(r => setTimeout(r, 3000));
    try {
      const res = await Promise.race([net, slow.then(() => { throw new Error('slow'); })]);
      return res;
    } catch (_) {
      const hit = await cache.match(url.origin + url.pathname) || (req.mode === 'navigate' && await cache.match(url.origin + url.pathname.replace(/[^/]*$/, '') + 'IronLog.html'));
      if (hit) return hit;
      return net; // nothing cached: keep waiting for the network
    }
  })());
});
