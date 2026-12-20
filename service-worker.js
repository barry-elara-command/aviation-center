// ELARA app shell. Network first; only publicly served static shell assets are cached.
const CACHE='elara-app-shell-v1';
const ROOT=new URL('./',self.location.href);
const INDEX=new URL('index.html',ROOT).href;
const ASSETS=['manifest.webmanifest','icons/elara-icon-180.png','icons/elara-icon-192.png','icons/elara-icon-512.png'].map(p=>new URL(p,ROOT).href);
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll([INDEX,...ASSETS]);await self.skipWaiting()})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('elara-app-shell-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})())});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==ROOT.origin)return;
 // Never intercept live radar, weather, external APIs, local records, or arbitrary uploads.
 if(req.mode==='navigate'&&(url.pathname===ROOT.pathname||url.pathname===new URL(INDEX).pathname)){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);
   try{const res=await fetch(req,{cache:'no-store'});if(res.ok&&res.headers.get('content-type')?.includes('text/html'))try{await cache.put(INDEX,res.clone())}catch{}return res}
   catch{const cached=await cache.match(INDEX);if(!cached)return new Response('ELARA çevrimdışı. İlk açılış için internet bağlantısı gereklidir.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    const html=(await cached.text()).replace('</head>','<script>window.__ELARA_OFFLINE_SHELL__=true;<\/script></head>');return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})}
  })());return;
 }
 if(ASSETS.includes(url.href))event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const res=await fetch(req);if(res.ok)try{await cache.put(req,res.clone())}catch{}return res}catch{return (await cache.match(req))||new Response('',{status:503})}})());
});
