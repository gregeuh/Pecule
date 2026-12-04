importScripts("/offline-version.js");
const CACHE="pecule-static-"+self.PECULE_OFFLINE_VERSION;
const ASSETS=["/offline-capture.js","/offline.css","/fonts/dm-sans-latin.woff2","/fonts/manrope-latin.woff2","/fonts/inter-latin.woff2","/fonts/nunito-latin.woff2","/offline.html","/favicon.svg","/icons/icon-192.png","/icons/icon-512.png"];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)));self.skipWaiting();});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(url.origin!==self.location.origin || event.request.method!=="GET") return;
 // Personal pages and API responses are never stored in the browser cache.
 if(event.request.mode==="navigate") {event.respondWith(fetch(event.request).catch(()=>caches.match("/offline.html")));return;}
 if(ASSETS.includes(url.pathname)) event.respondWith(caches.match(event.request).then(cached=>cached || fetch(event.request)));
});

const pushTags={'pecule-reminder-test':'/?daily-review=1','pecule-daily-review':'/?daily-review=1','pecule-big-debit':'/'};
self.addEventListener('push',event=>{let data={};try{data=event.data?.json()??{};}catch{}const tag=Object.hasOwn(pushTags,data.tag)?data.tag:'pecule-daily-review';const title=typeof data.title==='string'&&data.title.length<=120?data.title:'Pécule';event.waitUntil(self.registration.showNotification(title,{body:typeof data.body==='string'?data.body.slice(0,240):'Un moment pour faire le point sur votre journée ?',icon:'/icons/icon-192.png',badge:'/icons/icon-192.png',tag,data:{url:pushTags[tag]}}));});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const path=Object.values(pushTags).includes(event.notification.data?.url)?event.notification.data.url:'/?daily-review=1';const url=new URL(path,self.location.origin).href;const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const client of clients)if(new URL(client.url).origin===self.location.origin){await client.navigate(url);await client.focus();return;}await self.clients.openWindow(url);})());});
