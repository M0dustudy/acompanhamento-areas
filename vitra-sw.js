/* VITRA — cópia offline completa; PDFs somente sob demanda. */
const SHELL="vitra-shell-20261209-23", META="vitra-snapshot-meta-v1", PREFIX="vitra-snapshot-v1-", ENGINE="vitra-engine-v1";
const BASE=new URL("./",self.location.href),abs=x=>new URL(x,BASE).href;
const CORE=["./visualizador.html","./manifest.webmanifest?v=2","./imagens/vitra-app-v2.svg","./imagens/vitra-app-192-v2.png","./imagens/vitra-app-180-v2.png","./imagens/vitra-app-512-v2.png","./imagens/vitra-app-maskable-512-v2.png","./vitra-preview.html","./imagens/variedades/svg/arra-15.svg","./imagens/variedades/svg/arra-cherry.svg","./imagens/variedades/svg/autumn-crisp.svg","./imagens/variedades/svg/brs-isis.svg","./imagens/variedades/svg/brs-vitoria.svg","./imagens/variedades/svg/itum-9.svg","./imagens/variedades/svg/sugar-crisp.svg","./imagens/variedades/svg/sweet-globe.svg","./vitra-label-ai-worker.js"];
const CDN="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/";
const engineNames={"vitra-pdf.min.mjs":"pdf.min.mjs","vitra-pdf.worker.min.mjs":"pdf.worker.min.mjs"};
const POINTER=abs("./__vitra_snapshot_pointer__");
let syncing=null;
async function active(){
 const meta=await caches.open(META),r=await meta.match(POINTER);
 if(r){const p=await r.json();if(p.cache?.startsWith(PREFIX)&&(await caches.has(p.cache)))return p}
 return {cache:SHELL,at:null};
}
async function get(url){
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),15000);
 try{const r=await fetch(url,{cache:"no-store",signal:ctl.signal});if(!r.ok)throw Error("Recurso indisponível: "+url);return r}finally{clearTimeout(timer)}
}
function resources(html){
 const urls=new Set(CORE.map(abs));
 for(const m of html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"[^>]*>/gi)){
  const u=new URL(m[1],BASE);if(u.origin===BASE.origin&&u.pathname.startsWith(BASE.pathname)&&!u.pathname.includes("/relatorios/")&&!/\.pdf$/i.test(u.pathname))urls.add(u.href);
 }
 return [...urls];
}
function sync(){
 if(syncing)return syncing;
 syncing=(async()=>{
  const previous=await active(),prior=await caches.open(previous.cache);
  const response=await get(abs("./index.html")),html=await response.clone().text();
  if(!html.includes("const A=")||!html.includes("const stockData=")||!html.includes("const titulacaoRuas=")||!html.includes("</html>"))throw Error("Publicação incompleta");
  const required=resources(html),old=await prior.match(abs("./index.html"));
  if(previous.at&&old&&await old.text()===html&&(await Promise.all(required.map(x=>prior.match(x)))).every(Boolean))return previous;
  const name=PREFIX+Date.now()+"-"+Math.random().toString(36).slice(2),stage=await caches.open(name);
  try{
   // Cache.addAll é atômico: todos os recursos da revisão, antes de apontar para ela.
   await stage.addAll(required.map(x=>new Request(x,{cache:"reload"})));
   await stage.put(abs("./index.html"),response.clone());
   const ready={cache:name,at:new Date().toISOString()};
   const meta=await caches.open(META);await meta.put(POINTER,new Response(JSON.stringify(ready),{headers:{"Content-Type":"application/json"}}));
   // Mantém a revisão anterior como reserva; não toca nos PDFs nem nas sessões.
   for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==name&&key!==previous.cache)await caches.delete(key).catch(()=>{});
   return ready;
  }catch(e){await caches.delete(name).catch(()=>{});throw e}
 })().finally(()=>{syncing=null});return syncing;
}
self.addEventListener("install",e=>e.waitUntil((async()=>{await sync();await self.skipWaiting()})()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("message",e=>{
 if(e.data?.type!=="VITRA_SYNC_SNAPSHOT"||!e.ports?.[0])return;
 const port=e.ports[0];e.waitUntil(sync().then(p=>port.postMessage({ok:true,at:p.at}),()=>port.postMessage({ok:false})));
});
async function engine(name){
 const c=await caches.open(ENGINE),key=abs(name),hit=await c.match(key);if(hit)return hit;
 const r=await get(CDN+engineNames[name]);const local=new Response(await r.arrayBuffer(),{headers:{"Content-Type":"text/javascript; charset=utf-8"}});
 await c.put(key,local.clone());return local;
}
async function navigation(req,key){
 if(key===abs("./index.html")&&self.navigator.onLine!==false)try{await sync()}catch{}
 const p=await active(),c=await caches.open(p.cache),saved=await c.match(key);
 if(saved)return saved;
 try{return await get(req)}catch{return new Response("Abra o VITRA com internet uma vez para preparar o modo offline.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}})}
}
self.addEventListener("fetch",e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=="GET"||u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname)||(u.searchParams.has("_vitra_verificacao")&&req.mode!=="navigate"))return;
 const name=u.pathname.slice(BASE.pathname.length);
 if(engineNames[name]){e.respondWith(engine(name));return}
 if(/\.pdf$/i.test(name)||name.startsWith("relatorios/"))return;
 if(req.mode==="navigate"&&(name===""||name==="index.html"||name==="visualizador.html")){e.respondWith(navigation(req,abs(name==="visualizador.html"?"visualizador.html":"index.html")));return}
 if(!/\.(?:js|mjs|css|png|svg|webmanifest|html)$/i.test(name))return;
 e.respondWith((async()=>{const p=await active(),c=await caches.open(p.cache),hit=await c.match(req);if(hit)return hit;try{const r=await get(req);await c.put(req,r.clone()).catch(()=>{});return r}catch{return Response.error()}})());
});
