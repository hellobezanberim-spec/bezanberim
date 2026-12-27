const C="bb-v12";
const CORE=["./","index.html"];
const MORE=["manifest.webmanifest","three.min.js","vazirmatn.woff2","icon-180.png","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(async c=>{await c.addAll(CORE);await Promise.allSettled(MORE.map(f=>c.add(f)))}))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("bb-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const q=e.request;if(q.method!=="GET")return;
 if(new URL(q.url).origin!==self.location.origin)return; /* سرور و نقشه هرگز کش نمی‌شوند */
 const net=fetch(q).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(q,k)))}return r});
 const cached=()=>caches.match(q,{ignoreSearch:true});
 /* اینترنت ضعیف: بعد از ۴ ثانیه نسخه‌ی ذخیره‌شده */
 const slow=new Promise(res=>setTimeout(()=>cached().then(r=>r&&res(r)),4000));
 e.respondWith(Promise.race([net,slow]).catch(()=>cached().then(r=>r||Response.error())));
 e.waitUntil(net.then(()=>{},()=>{}))});
