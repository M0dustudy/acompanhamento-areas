/* VITRA: cache de interface separado dos PDFs abertos pelo usuário. */
const SHELL="vitra-shell-20261204-14", ENGINE="vitra-engine-v1";
const BASE=new URL("./",self.location.href);
const CORE=["./index.html","./visualizador.html","./manifest.webmanifest?v=2","./imagens/vitra-app-v2.svg","./imagens/vitra-app-192-v2.png","./imagens/vitra-app-180-v2.png","./imagens/vitra-app-512-v2.png","./imagens/vitra-app-maskable-512-v2.png","./vitra-areas.css?v=20261124adm1","./vitra-access.css?v=20261116permissions5","./vitra-labels-smart.css?v=20261126documentalV6","./vitra-access-config.js?v=20261113r2","./vitra-access.js?v=20261203sync4","./vitra-areas.js?v=20261203sync4","./vitra-labels-smart.js?v=20261126cadernoV1","./vitra-auto-update.js?v=20261203sync4","./vitra-offline.js?v=20261203offline3","./vitra-preview.html","./imagens/variedades/svg/arra-15.svg","./imagens/variedades/svg/arra-cherry.svg","./imagens/variedades/svg/autumn-crisp.svg","./imagens/variedades/svg/brs-isis.svg","./imagens/variedades/svg/brs-vitoria.svg","./imagens/variedades/svg/itum-9.svg","./imagens/variedades/svg/sugar-crisp.svg","./imagens/variedades/svg/sweet-globe.svg"];
const CDN="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/";
const engineNames={"vitra-pdf.min.mjs":"pdf.min.mjs","vitra-pdf.worker.min.mjs":"pdf.worker.min.mjs"};
const abs=x=>new URL(x,BASE).href;
self.addEventListener("install",e=>e.waitUntil((async()=>{
 const c=await caches.open(SHELL);
 await c.addAll(CORE.map(x=>new Request(abs(x),{cache:"reload"})));
 await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 await self.clients.claim();
 for(const k of await caches.keys())if(k.startsWith("vitra-shell-")&&k!==SHELL)await caches.delete(k);
})()));
async function engine(name){
 const c=await caches.open(ENGINE), key=abs(name);
 const hit=await c.match(key);if(hit)return hit;
 const r=await fetch(CDN+engineNames[name]);if(!r.ok)throw Error("PDF.js indisponível");
 const local=new Response(await r.arrayBuffer(),{headers:{"Content-Type":"text/javascript; charset=utf-8"}});
 await c.put(key,local.clone());return local;
}
async function navigation(req,key){
 const c=await caches.open(SHELL),saved=await c.match(key);
 if(saved&&self.navigator.onLine===false)return saved;
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),10000);
 try{const r=await fetch(req,{signal:controller.signal,cache:"no-store"});if(r.ok){try{await c.put(key,r.clone())}catch{}return r}}catch{}finally{clearTimeout(timer)}
 return saved||new Response("Abra o VITRA com internet uma vez para preparar o modo offline.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
}
self.addEventListener("fetch",e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=="GET"||u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname)||(u.searchParams.has("_vitra_verificacao")&&req.mode!=="navigate"))return;
 const name=u.pathname.slice(BASE.pathname.length);
 if(engineNames[name]){e.respondWith(engine(name));return}
 if(/\.pdf$/i.test(name)||name.startsWith("relatorios/"))return;
 if(req.mode==="navigate"&&(name===""||name==="index.html"||name==="visualizador.html")){
  e.respondWith(navigation(req,abs(name==="visualizador.html"?"visualizador.html":"index.html")));return;
 }
 if(!/\.(?:js|mjs|css|png|svg|webmanifest|html)$/i.test(name))return;
 e.respondWith((async()=>{const c=await caches.open(SHELL),hit=await c.match(req);if(hit)return hit;try{const r=await fetch(req,{cache:"no-store"});if(r.ok)try{await c.put(req,r.clone())}catch{}return r}catch{return Response.error()}})());
});
