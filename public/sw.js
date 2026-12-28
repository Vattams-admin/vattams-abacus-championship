const CACHE_NAME = "vattams-abacus-shell-v1";
const APP_SHELL = ["/", "/manifest.webmanifest", "/icons/icon.svg"];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener("fetch", event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => { if (response.ok) { const copy = response.clone(); void caches.open(CACHE_NAME).then(cache => cache.put("/", copy)); } return response; }).catch(() => caches.match("/").then(cached => cached || new Response("VATTAMS Abacus is offline. Reconnect to continue.", {status:503,headers:{"Content-Type":"text/plain;charset=utf-8"}}))));
    return;
  }
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest") event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => { if(response.ok){const copy=response.clone();void caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));}return response;})));
});
self.addEventListener("push", event => {
  let payload={}; try{payload=event.data?event.data.json():{};}catch{payload={body:event.data?event.data.text():"You have a new VATTAMS update."};}
  event.waitUntil(self.registration.showNotification(payload.title||"VATTAMS Abacus",{body:payload.body||"You have a new update.",icon:"/icons/icon.svg",badge:"/icons/icon.svg",tag:payload.tag||"vattams-abacus-update",renotify:true,data:{url:payload.url||"/"}}));
});
self.addEventListener("notificationclick", event => {
  event.notification.close(); const target=new URL(event.notification.data?.url||"/",self.location.origin).href;
  event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{for(const client of list)if(client.url.startsWith(self.location.origin)&&"focus"in client){void client.navigate(target);return client.focus();}return clients.openWindow(target);}));
});
