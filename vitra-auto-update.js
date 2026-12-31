/* VITRA: compara a versão realmente carregada com a publicação online.
   A consulta ao GitHub Pages é independente da autenticação e das movimentações. */
(()=>{
 "use strict";
 if(!/^https?:$/.test(location.protocol)||typeof fetch!=="function")return;
 const PERIOD=120000,IDLE=12000,RETRY=30000;
 const canonical=new URL("./index.html",location.href);
 const dirty=new Set();
 let running=null,pending=false,lastCheck=0,lastUse=Date.now(),remoteTag=null,knownCurrent=false,manualNotice=false,snapshotReady=false,preparing=null;
 const clean=new URL(location.href);
 if(clean.searchParams.has("_vitra_verificacao")||clean.searchParams.has("_vitra_atualizado")){
  clean.searchParams.delete("_vitra_verificacao");clean.searchParams.delete("_vitra_atualizado");history.replaceState(history.state,"",clean.href);
 }
 // O texto do script principal contém os dados originais, não as alterações do DOM em execução.
 const signature=doc=>{
  const main=Array.from(doc.querySelectorAll("script:not([src])")).find(x=>x.textContent.includes("const stockData=")&&x.textContent.includes("const A="));
  if(!main)throw Error("Publicação incompleta");
  const resources=Array.from(doc.querySelectorAll("script[src],link[rel~='stylesheet'][href]")).map(x=>x.getAttribute("src")||x.getAttribute("href"));
  return main.textContent+"\n"+JSON.stringify(resources);
 };
 const loaded=signature(document);
 const probe=()=>{const u=new URL(canonical.href);u.searchParams.set("_vitra_verificacao",String(Date.now()));return u.href};
 const tag=r=>r.headers.get("etag")||r.headers.get("last-modified")||null;
 async function request(method){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{const r=await fetch(probe(),{method,cache:"no-store",signal:controller.signal,credentials:"same-origin"});if(!r.ok)throw Error("Publicação indisponível");return r}finally{clearTimeout(timer)}
 }
 function note(message){
  let el=document.getElementById("vitra-update-notice");
  if(!el){el=document.createElement("div");el.id="vitra-update-notice";el.setAttribute("role","status");el.style.cssText="position:fixed;bottom:16px;right:12px;max-width:calc(100% - 24px);z-index:9999;padding:12px 16px;border-radius:14px;background:#fff;color:#164b35;border:1px solid #d5e5dc;box-shadow:0 4px 18px #0002;font:600 13px system-ui";document.body.append(el)}
  el.textContent=message;clearTimeout(note.timer);note.timer=setTimeout(()=>el.remove(),4500);
 }
 function safeToReload(){
  for(const field of dirty)if(!field.isConnected)dirty.delete(field);
  return !document.hidden&&!document.documentElement.classList.contains("va-locked")&&!document.querySelector("#va-area-modal,#va-management-modal,#panel .vl-module")&&![...document.querySelectorAll('[data-vitra-report-draft]')].some(el=>typeof el.vitraReportHasUnsavedChanges!=='function'||el.vitraReportHasUnsavedChanges())&&dirty.size===0&&!document.activeElement?.matches("textarea,[contenteditable='true']");
 }
 function reload(force=false){
  if(!pending||!snapshotReady||!navigator.onLine||!safeToReload()||(!force&&Date.now()-lastUse<IDLE))return false;
  // A página antiga só é substituída após verificar que há uma versão válida online.
  let last=0;try{last=Number(sessionStorage.getItem("vitra_last_reload")||0)}catch{}
  if(!force&&Date.now()-last<RETRY)return false;
  try{sessionStorage.setItem("vitra_last_reload",String(Date.now()))}catch{}
  const u=new URL(canonical.href);u.searchParams.set("_vitra_verificacao",String(Date.now()));
  location.replace(u.href);return true;
 }
 // A detecção de versão não depende do cache. O cache continua atômico e
 // somente autoriza a recarga automática quando todos os recursos estão prontos.
 function prepareSnapshot(){
  if(preparing)return preparing;
  const expectedTag=remoteTag;
  preparing=(async()=>{
   await Promise.resolve();
   try{
    if(window.VitraOffline&&!(await window.VitraOffline.sync()))return false;
    // A consulta pode ter descoberto outra publicação enquanto a cópia era preparada.
    if(remoteTag!==expectedTag)return false;
    return snapshotReady=true;
   }catch{return false}
   finally{preparing=null}
  })();
  return preparing;
 }
 async function check(force=false,forReport=false){
  if(!navigator.onLine){if(force)note("Sem internet. Consulta local preservada.");return false}
  if(running)return running;
  if(!force&&document.hidden)return false;
  if(force){manualNotice=true;note("Verificando atualização dos dados…")}
  lastCheck=Date.now();
  running=(async()=>{
   try{
    // Nunca usar o primeiro HEAD online como prova de que o HTML local é atual.
    if(!force&&!forReport&&snapshotReady&&knownCurrent&&remoteTag){
     try{const h=await request("HEAD");if(tag(h)===remoteTag)return true}catch{}
    }
    const r=await request("GET"),body=await r.text(),remote=new DOMParser().parseFromString(body,"text/html");
    const current=signature(remote)===loaded;
    const nextTag=tag(r);
    if(!nextTag||remoteTag!==nextTag||pending===current)snapshotReady=false;
    // Registre a publicação imediatamente; uma falha de cache nunca torna um relatório antigo atual.
    knownCurrent=current;remoteTag=nextTag;pending=!current;
    if(forReport){
     if(!snapshotReady)prepareSnapshot();
     return current;
    }
    if(!(await prepareSnapshot())){
     if(force)note(pending?"Nova versão disponível; cópia offline ainda pendente. Dados locais preservados.":"Cópia offline não confirmada. Última versão local preservada.");
     return current;
    }
    if(pending){if(!reload(force))note("Atualização disponível. Salve sua edição antes de voltar ao menu.")}
    else if(force){
     const events=window.VitraAreas?.refresh?await window.VitraAreas.refresh().catch(()=>false):true;
     note(events===false?"Dados publicados salvos; sincronização de movimentações pendente.":window.VitraOffline?"Dados atualizados e salvos para consulta offline.":"Dados publicados atualizados.");
     if(events===false)return false;
    }
    return current;
   }catch(e){if(manualNotice)note("Rede ou publicação indisponível. Dados locais preservados.");return false}
   finally{running=null;manualNotice=false}
  })();return running;
 }
 function tick(){if(document.hidden||!navigator.onLine)return;if(pending){if(!reload()&&Date.now()-lastCheck>=RETRY)check();return}if(Date.now()-lastCheck>=PERIOD)check()}
 ["pointerdown","keydown","scroll"].forEach(e=>document.addEventListener(e,()=>lastUse=Date.now(),{passive:true,capture:true}));
 document.addEventListener("input",e=>{lastUse=Date.now();const f=e.target;if(f instanceof Element&&f.matches("input,textarea,select,[contenteditable]")&&!f.matches('input[type="search"],.searchbar')&&!f.closest(".workspace-search,.searchwrap,#vitra-access-root"))dirty.add(f)},true);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)check()});
 window.addEventListener("focus",()=>{if(Date.now()-lastCheck>RETRY)check()});
 window.addEventListener("online",()=>check());
 window.addEventListener("vitra:authenticated",()=>{if(pending)reload();else if(Date.now()-lastCheck>RETRY)check()});
 navigator.serviceWorker?.addEventListener("controllerchange",()=>check());
 setInterval(tick,5000);
 async function ensureReportCurrent(){
  if(navigator.onLine)await check(false,true);
  if(pending)throw Error(!navigator.onLine?"Novo modelo de relatório disponível. Reconecte o Vitra para atualizar. Sua avaliação permanece preservada.":snapshotReady?"Novo modelo de relatório disponível. Salve a avaliação, volte ao menu e reabra o Vitra com internet. Depois abra a avaliação no Histórico.":"Novo modelo de relatório disponível. Sua avaliação está preservada. A atualização ainda não foi concluída; mantenha o Vitra conectado, salve e reabra a avaliação pelo Histórico.");
  return true;
 }
 window.VitraUpdates={check,ensureReportCurrent};
 check();
})();
