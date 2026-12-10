// TERRA 2030 : mise en cache pour un usage hors ligne
const V='terra2030-v1';
const CORE=['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-180.png',
  'img/fukushima.webp','img/osmose.webp','img/tokyo.webp','img/maglev.webp','img/ocean.webp','img/okinawa.webp','video/entretien-fukuoka.jpg',
  'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js','https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js','https://cdn.jsdelivr.net/npm/@studio-freight/lenis@1.0.42/dist/lenis.min.js'];
const VIDEO='video/entretien-fukuoka.mp4';
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
    // la vidéo (18 Mo) est mise de côté en arrière-plan, sans bloquer l'installation
    .then(()=>{caches.open(V).then(c=>c.match(VIDEO).then(r=>r||c.add(VIDEO))).catch(()=>{})}));
});
const ranged=async(req,res)=>{
  const h=req.headers.get('range'),m=h&&/bytes=(\d+)-(\d*)/.exec(h);if(!m)return res;
  const buf=await res.arrayBuffer(),start=+m[1],end=m[2]?Math.min(+m[2],buf.byteLength-1):buf.byteLength-1;
  return new Response(buf.slice(start,end+1),{status:206,statusText:'Partial Content',headers:{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Range':`bytes ${start}-${end}/${buf.byteLength}`,'Content-Length':String(end-start+1)}});
};
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.pathname.endsWith('.mp4')){
    e.respondWith(caches.open(V).then(c=>c.match(VIDEO)).then(r=>r?ranged(req,r):fetch(req)));return;
  }
  if(req.mode==='navigate'){
    // la page : réseau d'abord pour avoir la dernière version, sinon la copie gardée
    e.respondWith(fetch(req).then(r=>{const k=r.clone();caches.open(V).then(c=>c.put('index.html',k));return r}).catch(()=>caches.match('index.html')));return;
  }
  e.respondWith(caches.match(req,{ignoreSearch:url.origin===location.origin}).then(r=>r||fetch(req).then(n=>{if(n.ok||n.type==='opaque'){const k=n.clone();caches.open(V).then(c=>c.put(req,k))}return n})));
});
