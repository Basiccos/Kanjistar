/* Kanji Star service worker: works offline after the first visit. */
const VERSION='kanji-star-2026-12-19-14';
const CORE=['./','index.html','manifest.webmanifest','icon-192.png'];
const RUNTIME_HOSTS=['fonts.googleapis.com','fonts.gstatic.com','cdn.jsdelivr.net','raw.githubusercontent.com','kanjiapi.dev'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(VERSION).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('kanji-star-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.hostname.endsWith('supabase.co')||url.hostname.endsWith('supabase.in'))return;

  if(req.mode==='navigate'){
    e.respondWith(
      fetch(req).then(res=>{const copy=res.clone();caches.open(VERSION).then(c=>c.put('index.html',copy));return res})
        .catch(()=>caches.match('index.html').then(r=>r||caches.match('./')))
    );
    return;
  }

  if(url.origin===location.origin){
    e.respondWith(
      fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(VERSION).then(c=>c.put(req,copy))}return res})
        .catch(()=>caches.match(req))
    );
    return;
  }

  if(RUNTIME_HOSTS.includes(url.hostname)){
    e.respondWith(
      caches.open(VERSION).then(c=>caches.match(req).then(hit=>{
        const net=fetch(req).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(req,res.clone());return res}).catch(()=>hit);
        return hit||net;
      }))
    );
  }
});
