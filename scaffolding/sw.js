const C="scaffolding-v3",PREFIX="scaffolding-",ASSETS=["./","index.html","manifest.webmanifest","icon.svg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>Promise.allSettled(ASSETS.map(a=>c.add(a)))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const req=e.request;if(req.method!=="GET")return;const url=new URL(req.url);
if(url.origin!==self.location.origin)return;const scope=new URL(self.registration.scope).pathname;if(!url.pathname.startsWith(scope))return;
e.respondWith(fetch(req).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(req,cp)).catch(()=>{})}return r})
.catch(async()=>{const hit=await caches.match(req,{ignoreSearch:true});if(hit)return hit;
if(req.mode==="navigate"){const idx=await caches.match("index.html",{ignoreSearch:true});if(idx)return idx}return Response.error()}))});
self.addEventListener("push",e=>{let d={};try{d=e.data?e.data.json():{}}catch(err){d={body:e.data?e.data.text():""}}
e.waitUntil(self.registration.showNotification(d.title||"ScaffoldPro",{body:d.body||"",icon:"icon.svg",badge:"icon.svg",tag:d.tag||"scaffolding-alert",data:{url:"./"}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();
e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{const scope=new URL(self.registration.scope).pathname;
for(const c of list){try{if(new URL(c.url).pathname.startsWith(scope)&&"focus"in c)return c.focus()}catch(err){}}
if(clients.openWindow)return clients.openWindow("./")}))});
