const C = "taxiplaces-v5";
const PREFIX = "taxiplaces-";
const ASSETS = ["./", "index.html", "manifest.webmanifest", "icon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(C)
      .then((c) => Promise.allSettled(ASSETS.map((a) => c.add(a))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  // Only ever delete this app's own old caches. Other apps on the same
  // origin (Alazani, Μπουρμπουάρ) keep their caches untouched.
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== C).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Only handle this app's own scope; never intercept other apps.
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  e.respondWith(
    fetch(req)
      .then((r) => {
        // Cache only successful responses: a 404/error must never
        // replace a good cached version.
        if (r && r.ok) {
          const cp = r.clone();
          caches.open(C).then((c) => c.put(req, cp)).catch(() => {});
        }
        return r;
      })
      .catch(async () => {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === "navigate") {
          const index = await caches.match("index.html", { ignoreSearch: true });
          if (index) return index;
        }
        return Response.error();
      })
  );
});

// Real closed-app push arrives here once a backend server (VAPID) sends it.
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; }
  catch (err) { d = { body: e.data ? e.data.text() : "" }; }
  const title = d.title || "Ταξί Μέρη";
  let url = "./";
  try {
    const u = new URL(d.url || "./", self.registration.scope);
    if (u.origin === self.location.origin && u.pathname.startsWith(new URL(self.registration.scope).pathname)) url = u.href;
  } catch (err) {}
  const opts = { body: d.body || "", icon: "icon.svg", badge: "icon.svg", tag: d.tag || "taxiplaces-alert", data: { url } };
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const scopePath = new URL(self.registration.scope).pathname;
    for (const c of list) {
      try { if (new URL(c.url).pathname.startsWith(scopePath) && "focus" in c) return c.focus(); } catch (err) {}
    }
    if (clients.openWindow) return clients.openWindow(url);
  }));
});
