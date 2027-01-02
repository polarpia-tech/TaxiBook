// SchichtKlar pilot v3.1 service worker: push + offline shell (API always network; app shows stale cache truthfully)
const CACHE='schichtklar-v3-1';
const SHELL=['/admin','/manager','/employee','/app.html','/app.js?v=6','/styles.css?v=6','/api/icon','/manifest-admin.json','/manifest-manager.json','/manifest-employee.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>clients.claim()));});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.pathname.startsWith('/api/'))return;
  e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});return r;})
    .catch(()=>caches.match(e.request).then(hit=>hit||caches.match('/app.html'))));
});
self.addEventListener('push',e=>{
  let d={title:'SchichtKlar',body:'',url:'/employee'};
  try{d={...d,...e.data.json()};}catch(_){}
  e.waitUntil(self.registration.showNotification(d.title,{body:d.body,tag:d.tag||'schichtklar',renotify:true,silent:false,requireInteraction:true,timestamp:Date.now(),vibrate:[350,120,350,120,350],actions:[{action:'open',title:'Open'}],icon:'/api/icon',badge:'/api/icon',data:{url:d.url||'/employee'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close(); const url=(e.notification.data&&e.notification.data.url)||'/employee';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async cs=>{
    for(const c of cs){if('navigate' in c&&'focus' in c){try{await c.navigate(url);}catch(_){}return c.focus();}}
    return clients.openWindow(url);
  }));
});
