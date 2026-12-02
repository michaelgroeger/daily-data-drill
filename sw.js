// Bump VERSION whenever you change index.html or questions.js so phones pick up the update.
const VERSION = 'lakedrill-v2';
const ASSETS = ['./', './index.html', './questions.js', './questions-pg.js', './questions-py.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Stale-while-revalidate: answer from cache instantly (works offline), refresh the cache in the background.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const key = req.mode === 'navigate' ? './index.html' : req;
    const hit = await cache.match(key, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok && req.mode !== 'navigate') cache.put(req, res.clone()); if (res.ok && req.mode === 'navigate') cache.put('./index.html', res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
