// Network first, so a new version or catalogue shows up straight away; the cache only covers being offline.
const CACHE = 'food-scanner-v30';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon.svg', 'vendor/zxing-library-0.21.3.min.js',
  'vendor/three-r128.min.js', 'demo/moves.js', 'demo/body.js', 'demo/engine.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('food-scanner-')).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
