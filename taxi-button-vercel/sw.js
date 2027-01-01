// Taxi Button v7 service worker: push + offline shell
const CACHE = 'taxi-button-v7';
const SHELL = ['/driver', '/shop', '/api/icon', '/manifest-driver.json', '/manifest-shop.json'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.startsWith('/api/')) return; // API always network
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
    return r;
  }).catch(() => caches.match(e.request).then(hit => hit || caches.match('/shop'))));
});
self.addEventListener('push', (e) => {
  let d = { title: '🚖 Taxi Button', body: '', url: '/driver' };
  try { d = { ...d, ...e.data.json() }; } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title, {
    body: d.body, tag: d.tag || 'taxi', renotify: true, requireInteraction: true,
    vibrate: [500, 150, 500, 150, 900, 150, 500], icon: '/api/icon', badge: '/api/icon',
    data: { url: d.url || '/driver' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/driver';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (cs) => {
    for (const c of cs) {
      if ('navigate' in c && 'focus' in c) { try { await c.navigate(url); } catch (_) {} return c.focus(); }
    }
    return clients.openWindow(url);
  }));
});
