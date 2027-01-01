
self.addEventListener('push', e => {
  let d={title:'🚖 Θέλω ταξί!',body:'Νέα κλήση ταξί',url:'/driver'};
  try{ d={...d,...e.data.json()}; }catch(_){}
  e.waitUntil(self.registration.showNotification(d.title,{
    body:d.body, tag:d.tag||'taxi', renotify:true, requireInteraction:true,
    vibrate:[300,100,300,100,500], icon:'/icon.svg', badge:'/icon.svg',
    data:{url:d.url||'/driver'}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||'/driver';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){ if('focus' in c){ c.navigate(url); return c.focus(); } }
    return clients.openWindow(url);
  }));
});
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
