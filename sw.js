/* EDHPod: önce ağ, internet yoksa son açılan hali. /tara/ ve /api/ dokunulmaz. */
const V='edhpod-1',IMG='edhpod-img';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>Promise.allSettled(['/app/','/koleksiyon/','/kartlar/','/takas/','/can/','/assets/edhpod.css','/assets/shell.css?v=2','/assets/shell.js?v=2','/assets/lib.js?v=2','/assets/logo-128.png'].map(u=>c.add(u)))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==IMG&&x.startsWith('edhpod-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.hostname==='cards.scryfall.io'){e.respondWith(caches.open(IMG).then(async c=>{const h=await c.match(u.href);if(h)return h;let n;try{n=await fetch(u.href,{mode:'cors',credentials:'omit'})}catch(x){return fetch(r)}if(n.ok)c.put(u.href,n.clone()).then(()=>c.keys()).then(k=>{if(k.length>700)k.slice(0,60).forEach(x=>c.delete(x))}).catch(()=>{});return n}));return}
  if(u.origin!==location.origin||/^\/(tara|api|test)\b/.test(u.pathname))return;
  e.respondWith(fetch(r).then(n=>{if(n.ok&&n.status===200){const c=n.clone();caches.open(V).then(x=>x.put(r,c))}return n}).catch(async()=>{const h=await caches.match(r,{ignoreSearch:r.mode==='navigate'});if(h)return h;throw new Error('offline')}))});
