importScripts('js/files.js');
const V=ASSETS.v;
/* Installation : tous les fichiers de l'app sont téléchargés dans le cache (fichiers vitaux d'abord, images de démarrage ensuite). */
self.addEventListener('install',e=>{e.waitUntil((async()=>{
 const c=await caches.open(V);
 await c.addAll(ASSETS.core);
 await Promise.all(ASSETS.extra.map(u=>c.add(u).catch(()=>{})));
 await self.skipWaiting();
})())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* Hors-connexion : le cache répond d'abord ; le code est remis à jour en arrière-plan quand le réseau est là. */
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);if(u.origin!==location.origin)return;
 e.respondWith((async()=>{
  const c=await caches.open(V);
  const hit=await c.match(r,{ignoreSearch:true});
  const live=['document','script','style','manifest'].includes(r.destination)||u.pathname.endsWith('.webmanifest');
  const net=()=>fetch(r).then(x=>{if(x&&x.ok&&live)c.put(r,x.clone()).catch(()=>{});return x});
  if(hit){if(live)net().catch(()=>{});return hit}
  try{return await net()}catch(_){
   return (r.mode==='navigate'&&(await c.match('index.html')))||new Response('Hors-connexion',{status:503})
  }
 })())
});
self.addEventListener('notificationclick',e=>{
 const a=e.action;e.notification.close();
 e.waitUntil((async()=>{
  const l=await clients.matchAll({type:'window',includeUncontrolled:true});
  const msg=a==='awake'?'awake':a==='snooze'?'snooze':'focus';
  if(l.length){l.forEach(w=>w.postMessage({type:msg}));try{await l[0].focus()}catch(_){}}
  else await clients.openWindow('./');
 })())
});
