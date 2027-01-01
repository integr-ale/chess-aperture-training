// Offline copy. Network first for the page and code, so updates arrive at once. Cache first for the heavy engine and assets.
const C='cat-3',F=['./','index.html','style.css','app.js','board.js','engine.js','iris.js','lib/chess.js','data/book.json','assets/pieces.svg','assets/geologica.woff2','assets/owl.svg','assets/owl-180.png','assets/owl-192.png','engine/stockfish-19-lite-single.js','engine/stockfish-19-lite-single.wasm','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('cat-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
const net=()=>fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}),hit=()=>caches.match(e.request,{ignoreSearch:true});
e.respondWith(/\/(engine|assets)\//.test(u.pathname)?hit().then(r=>r||net()):net().catch(()=>hit()))});
