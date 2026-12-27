self.addEventListener('install',e=>{e.waitUntil(caches.open('alazani-v4').then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./style1.css','./style2.css','./app0.js','./app1.js','./app2.js','./app3.js','./app4.js','./app5.js','./app6.js','./feast.js','./icon.svg'])));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(clients.claim());});
self.addEventListener('fetch',e=>{e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));});
