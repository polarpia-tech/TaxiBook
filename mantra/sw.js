const C="mantra-v15";
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(["./","index.html","manifest.webmanifest","icon.svg"])).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request)));});
// Real closed-app push arrives here once a backend server (VAPID) sends it.
self.addEventListener("push",e=>{
  let d={};
  try{d=e.data?e.data.json():{};}catch(err){d={body:e.data?e.data.text():""};}
  const title=d.title||"Bavarian Auto";
  const opts={body:d.body||"",icon:"icon.svg",badge:"icon.svg",tag:d.tag||"mantra-alert",data:{url:d.url||"./"}};
  e.waitUntil(self.registration.showNotification(title,opts));
});
self.addEventListener("notificationclick",e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||"./";
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
    for(const c of list){if("focus" in c)return c.focus();}
    if(clients.openWindow)return clients.openWindow(url);
  }));
});
