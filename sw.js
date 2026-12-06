// VERSION is stamped by `npm run build` (app version + build id); do not edit by hand.
const VERSION = 'datadrill-0.9.0-2894a51b';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './content/manifest.json', './content/units.json'];
self.addEventListener('install', e => {
  // Precache the shell plus every content file listed in content/manifest.json, so all decks work offline.
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    const man = await (await fetch('./content/manifest.json', { cache: 'reload' })).json();
    await c.addAll([...ASSETS, ...man.files.map(f => './content/' + f.path)]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^(datadrill|lakedrill)-/.test(k) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Stale-while-revalidate: answer from cache instantly (works offline), refresh the cache in the background.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Content: network first (the app compares manifests and checks sha256), cache only as the offline fallback.
  if (new URL(req.url).pathname.includes('/content/')) {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.open(VERSION).then(c => c.match(req, { ignoreSearch: true })).then(hit => hit || Response.error())));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async cache => {
    const key = req.mode === 'navigate' ? './index.html' : req;
    const hit = await cache.match(key, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok && req.mode !== 'navigate') cache.put(req, res.clone()); if (res.ok && req.mode === 'navigate') cache.put('./index.html', res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
