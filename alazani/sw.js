/* Alazani demo service worker.
   Cache-first for same-origin GETs (query strings ignored, so offline
   deep-links like ?x=1 still hit the precache). Only successful (200)
   same-origin responses are cached — never 404s/errors/opaque replies.
   Update safety: the new worker precaches with cache:'reload' (no stale
   HTTP-cache mix of old/new files) and only activates once every asset
   is in; if precaching fails, install fails and the old worker keeps
   serving. Activation deletes only this app's own old caches. */
const CACHE = 'alazani-v77';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './style1.css', './style2.css', './theme.css',
  './app0.js', './app1.js', './app2.js', './app3.js', './app4.js', './app5.js',
  './app6.js', './app7.js', './app8.js', './app9.js', './i18n.js', './modules.js', './modules.css', './feast.js', './icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' }))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((k) => k.startsWith('alazani-') && k !== CACHE)
      .map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // fonts etc.: network, uncached
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        const cache = await caches.open(CACHE);
        await cache.put(req, copy);
      }
      return res;
    } catch (err) {
      if (req.mode === 'navigate') {
        const shell = await caches.match('./index.html', { ignoreSearch: true });
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
