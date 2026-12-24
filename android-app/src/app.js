/* VITRA Android: painel original, atualização discreta e consulta offline. */
(()=>{
"use strict";
const REPO="M0dustudy/acompanhamento-areas";
const BASE_SHA="30df5191b2f669cee2f411d28dd22e4d326e9963";
const SNAPSHOT_SCHEMA=2;
const BUILD_AT=window.VITRA_NATIVE_BUILD_AT||"2026-12-03T16:36:00Z";
const CSS=["vitra-access.css","vitra-labels-smart.css","vitra-areas.css"];
const JS=["vitra-access-config.js","vitra-access.js","vitra-areas.js","vitra-labels-smart.js"];
const FILES=["index.html",...CSS,...JS];
const FRAME=document.querySelector("#view");
const STATUS=document.querySelector("#sync-status");
const STATUS_LABEL=document.querySelector("#sync-label");
const POLL_MS=90000; // a cada 90 segundos, e imediatamente ao puxar para baixo
let snapshot=null,pending=null,mode="dashboard",syncing=false,lastCheck=0;
let statusTimer=0,noticeToken=0,formObserver=null;
function suppressStatusForForms(){try{STATUS.toggleAttribute("data-form-open",!!FRAME.contentDocument?.querySelector("#va-management-modal.vf-dialog[open]"));}catch{STATUS.removeAttribute("data-form-open");}}
const dbPromise=new Promise((resolve,reject)=>{
 const req=indexedDB.open("vitra-mobile-snapshot-v1",1);
 req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("app"))req.result.createObjectStore("app")};
 req.onsuccess=()=>resolve(req.result);
 req.onerror=()=>reject(req.error);
});
async function getSaved(){
 const db=await dbPromise;
 return new Promise((resolve,reject)=>{
  const req=db.transaction("app","readonly").objectStore("app").get("latest");
  req.onsuccess=()=>resolve(req.result||null);
  req.onerror=()=>reject(req.error);
 });
}
async function saveSnapshot(value){
 const db=await dbPromise;
 return new Promise((resolve,reject)=>{
  const tx=db.transaction("app","readwrite");
  tx.objectStore("app").put(value,"latest");
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });
}
function indicator(message,hold=0){
 suppressStatusForForms();
 clearTimeout(statusTimer);
 const token=++noticeToken;
 const state=message==="Sincronizando..."?"loading":message==="Atualizado"?"success":message?"notice":"";
 STATUS.dataset.mode=state;
 STATUS_LABEL.textContent=state==="loading"?"":state==="success"?"Sincronizado":message;
 STATUS.classList.toggle("visible",!!state);
 if(hold>0)statusTimer=setTimeout(()=>{
  if(token===noticeToken){STATUS.classList.remove("visible");STATUS.dataset.mode="";}
 },hold);
}
function isModalOpen(){
 try{return !!FRAME.contentDocument?.querySelector("#va-area-modal,#va-management-modal")}catch{return false}
}
function canApplyAutomatically(){
 if(mode!=="dashboard"||isModalOpen())return false;
 try{
  const doc=FRAME.contentDocument;
  if(!doc)return false;
  if(doc.querySelector("input:focus,textarea:focus,select:focus,[contenteditable=true]:focus"))return false;
  if(doc.querySelector("#panel .workspace-title,#panel .stockpanel,#panel .vl-module"))return false;
  return true;
 }catch{return false}
}
function navigateDashboard(){
 mode="dashboard";
 if(pending){snapshot=pending;pending=null}
 if(snapshot?.html){
  FRAME.removeAttribute("src");
  FRAME.srcdoc=snapshot.html;
 }else{
  FRAME.removeAttribute("srcdoc");
  FRAME.src="./dashboard.html";
 }
}
function openPdf(href){
 const url=new URL(href,location.href);
 if(url.origin!==location.origin||!url.pathname.endsWith("/visualizador.html"))return;
 mode="pdf";
 FRAME.removeAttribute("srcdoc");
 FRAME.src="./visualizador.html"+url.search;
}
function atTop(element,doc){
 let node=element;
 while(node&&node!==doc.body&&node!==doc.documentElement){
  if(node.scrollHeight>node.clientHeight+6&&node.scrollTop>5)return false;
  node=node.parentElement;
 }
 return (doc.scrollingElement?.scrollTop||0)<5;
}
function installFrameHandlers(){
 formObserver?.disconnect();formObserver=null;
 const doc=FRAME.contentDocument;
 suppressStatusForForms();
 if(!doc)return;
 if(doc.body){formObserver=new MutationObserver(suppressStatusForForms);formObserver.observe(doc.body,{childList:true});}
 doc.addEventListener("click",event=>{
  const a=event.target.closest?.("a[href]");
  if(!a)return;
  let url;try{url=new URL(a.href,location.href)}catch{return}
  if(url.origin!==location.origin)return;
  if(url.pathname.endsWith("/visualizador.html")){
   event.preventDefault();openPdf(url.href);
  }else if(mode==="pdf"&&["/","/index.html","/dashboard.html"].includes(url.pathname)){
   event.preventDefault();navigateDashboard();
  }
 },true);
 if(mode!=="dashboard")return;
 let touchStart=null;
 doc.addEventListener("touchcancel",()=>touchStart=null,{passive:true});
 doc.addEventListener("touchstart",event=>{
  touchStart=null;
  if(event.touches.length!==1)return;
  const target=event.target;
  if(target.closest?.("input,textarea,select,[contenteditable=true],.va-area-modal,.vf-dialog"))return;
  if(atTop(target,doc))touchStart={x:event.touches[0].clientX,y:event.touches[0].clientY};
 },{passive:true});
 doc.addEventListener("touchend",event=>{
  if(!touchStart||event.changedTouches.length!==1)return;
  const dx=event.changedTouches[0].clientX-touchStart.x;
  const dy=event.changedTouches[0].clientY-touchStart.y;
  touchStart=null;
  if(dy>75&&Math.abs(dx)<75)check(true);
 },{passive:true});
 try{FRAME.contentWindow.VitraUpdates={check:()=>check(true)}}catch{}
 if(pending&&canApplyAutomatically())applyPending(false);
}
FRAME.addEventListener("load",installFrameHandlers);
function assemble(fetched){
 let html=fetched["index.html"];
 if(typeof html!=="string"||!html.includes("const A=")||!html.includes("const stockData=")||!html.includes("const titulacaoRuas="))throw Error("Publicação incompleta");
 const cssFound=new Set(),jsFound=new Set();
 html=html.replace(/<link\b[^>]*rel="stylesheet"[^>]*href="\.\/([^"?]+)(?:\?[^"]*)?"[^>]*>/gi,(tag,name)=>{
  if(!CSS.includes(name))return tag;
  cssFound.add(name);
  return '<style data-vitra-mobile="'+name+'">'+fetched[name].replace(/<\/style/gi,"<\\/style")+"</style>";
 });
 html=html.replace(/<script\b[^>]*src="\.\/([^"?]+)(?:\?[^"]*)?"[^>]*><\/script>/gi,(tag,name)=>{
  if(["vitra-auto-update.js","vitra-offline.js"].includes(name))return "";
  if(!JS.includes(name))return tag;
  jsFound.add(name);
  return "";
 });
 if(cssFound.size!==CSS.length||jsFound.size!==JS.length)throw Error("Recursos do site não correspondem à versão atual. Dados anteriores mantidos.");
 const close="</scr"+"ipt>";
 const inline=JS.map(name=>{
  let source=fetched[name];
  // A autenticação oficial já implementa autorização offline persistente.
  // Nunca depender de trechos literais de implementação ou desativar validação.
  if(name==="vitra-access.js"&&(!source.includes("vitra_offline_access_v1")||!source.includes("vitra_access_device_session_v1")))throw Error("Versão sem autorização offline compatível");
  return '<script data-vitra-mobile="'+name+'">'+source.replace(/<\/script/gi,"<\\/script")+close;
 }).join("\n");
 html=html.replace(/<head>/i,'<head><base href="'+location.origin+'/"><style>#va-update-data{display:none!important}html{overscroll-behavior-y:contain}</style>');
 if(!html.includes("</body>"))throw Error("Página VITRA incompleta");
 return html.replace(/<\/body>/i,inline+"</body>");
}
async function boundedFetch(url){
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),20000);
 try{return await fetch(url,{cache:"no-store",signal:c.signal})}finally{clearTimeout(timer)}
}
async function fetchText(path,sha){
 const url="https://raw.githubusercontent.com/"+REPO+"/"+sha+"/"+path+(sha==="main"?"?_vitra="+Date.now():"");
 const r=await boundedFetch(url);
 if(!r.ok)throw Error("Recurso temporariamente indisponível: "+path);
 return r.text();
}
async function applyPending(manual,operational=false){
 if(!pending||mode!=="dashboard"||isModalOpen())return false;
 snapshot=pending;pending=null;
 const target=snapshot.html;
 await new Promise(resolve=>{
  let finished=false;
  const done=()=>{if(finished)return;finished=true;FRAME.removeEventListener("load",done);resolve()};
  FRAME.addEventListener("load",done);
  FRAME.removeAttribute("src");
  FRAME.srcdoc=target;
  setTimeout(done,12000);
 });
 if(manual)syncNotice(operational);
 return true;
}
async function refreshAreaEvents(){
 try{return (await FRAME.contentWindow?.VitraAreas?.refresh?.())===true}catch{return false}
}
function syncNotice(operational){indicator(operational?"Atualizado":"Dados salvos · movimentações pendentes",1800)}

async function check(manual=false){
 if(syncing)return;
 if(!navigator.onLine){
  if(manual)indicator("Sem internet · consulta local",1800);
  return;
 }
 syncing=true;lastCheck=Date.now();
 if(manual)indicator("Sincronizando...");
 try{
  // A API de commits pode limitar requisições anônimas. Se falhar,
  // conferir diretamente os arquivos oficiais de main sem apagar a cópia local.
  let sha=null;
  try{
   const r=await boundedFetch("https://api.github.com/repos/"+REPO+"/commits/main");
   if(r.ok){const value=(await r.json()).sha;if(/^[a-f0-9]{40}$/.test(value))sha=value}
  }catch{}
  const operational=await refreshAreaEvents();
  const current=pending?.sha||snapshot?.sha||BASE_SHA;
  if(sha&&sha===current){
   if(pending&&(manual||canApplyAutomatically()))await applyPending(manual,operational);
   else if(manual)syncNotice(operational);
   return;
  }
  const revision=sha||"main";
  const fetched=Object.fromEntries(await Promise.all(FILES.map(async name=>[name,await fetchText(name,revision)])));
  // Sem SHA fixo, reler o HTML para detectar uma publicação concorrente.
  if(!sha&&await fetchText("index.html","main")!==fetched["index.html"])throw Error("Publicação em atualização");
  const newHtml=assemble(fetched);
  if(snapshot?.html===newHtml||pending?.html===newHtml){
   if(pending&&(manual||canApplyAutomatically()))await applyPending(manual,operational);
   else if(manual)syncNotice(operational);
   return;
  }
  const candidate={schema:SNAPSHOT_SCHEMA,sha:sha||"main",html:newHtml,at:new Date().toISOString()};
  await saveSnapshot(candidate);
  pending=candidate;
  if(manual||canApplyAutomatically()){
   const applied=await applyPending(manual,operational);
   if(!applied&&manual)indicator("Atualização pronta · termine a edição",2000);
  }else if(manual)indicator("",0);
 }catch(error){
  console.warn("VITRA: sincronização sem perda de histórico",error);
  if(manual)indicator("Sincronização indisponível · dados locais preservados",2200);
 }finally{syncing=false}
}
window.addEventListener("online",()=>check(false));
document.addEventListener("visibilitychange",()=>{
 if(!document.hidden){
  if(pending&&canApplyAutomatically())applyPending(false);
  if(Date.now()-lastCheck>45000)check(false);
 }
});
setInterval(()=>{
 if(!document.hidden&&Date.now()-lastCheck>=POLL_MS)check(false);
},15000);
getSaved().then(saved=>{
 if(saved?.html&&saved.schema===SNAPSHOT_SCHEMA&&(saved.sha==="main"||/^[a-f0-9]{40}$/.test(saved.sha))&&Date.parse(saved.at)>=Date.parse(BUILD_AT)){
  snapshot=saved;navigateDashboard();
 }
}).catch(error=>console.warn("VITRA: dados locais preservados",error)).finally(()=>{
 if(navigator.onLine)check(false);
});
// Native PDF channel belongs to the top-level trusted app shell, never iframe messages.
const pdfPending=new Map();
let pdfSeq=0;
function pdfChannel(){
 const c=window.VitraPdfChannel;
 return c&&typeof c.postMessage==="function"?c:null;
}
function saveNativePdf(args,pick=false){
 const c=pdfChannel();
 if(!c)return Promise.reject(new Error("Canal nativo indisponível."));
 return new Promise((resolve,reject)=>{
  const id="pdf-"+Date.now()+"-"+(++pdfSeq),timer=setTimeout(()=>{
   pdfPending.delete(id);reject(new Error(pick?"O seletor de arquivos não respondeu.":"O Android não confirmou o salvamento."));
  },pick?180000:20000);
  pdfPending.set(id,{resolve,reject,timer});
  c.onmessage=e=>{
   let r;try{r=JSON.parse(e.data);}catch{return;}
   const p=pdfPending.get(r?.id);if(!p)return;
   clearTimeout(p.timer);pdfPending.delete(r.id);p.resolve(r);
  };
  try{c.postMessage(JSON.stringify({id,mode:pick?"picker":"download",filename:args.filename,base64:args.base64}));}
  catch(e){clearTimeout(timer);pdfPending.delete(id);reject(e);}
 });
}
window.VitraNative={sync:()=>check(true),hasPdfChannel:()=>!!pdfChannel(),savePdf:saveNativePdf};
})();

