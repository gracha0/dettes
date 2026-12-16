const C='debtless-fd6ff48d',F=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('debtless-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
const garde=n=>{if(n.ok){const x=n.clone();caches.open(C).then(c=>c.put(q.mode==='navigate'?'./':q,x))}return n},copie=()=>caches.open(C).then(c=>c.match(q.mode==='navigate'?'./':q,{ignoreSearch:true}));
if(q.mode==='navigate')e.respondWith(new Promise(ok=>{const t=setTimeout(()=>copie().then(r=>r&&ok(r)),3000);fetch(q,{cache:'no-cache'}).then(n=>{clearTimeout(t);ok(garde(n))}).catch(()=>{clearTimeout(t);copie().then(r=>ok(r||Response.error()))})}));
else e.respondWith(copie().then(r=>r||fetch(q).then(garde)))});
