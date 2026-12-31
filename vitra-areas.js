/* VITRA: movimentos administrativos de colheita, com registro no servidor. */
(()=>{
"use strict";
const CFG=window.VITRA_ACCESS_CONFIG||{},API=String(CFG.url||"")+"/functions/v1/vitra-areas",CACHE="vitra_area_events_v1";
let role=null,busy=false,localOnly=false,refreshing=null,retryTimer=null,retryDelay=5000,epoch=0,delegated=false,refreshGeneration=-1;
const applied=new Set();
const base=typeof vitraAreaLastAppliedEvent==="number"?vitraAreaLastAppliedEvent:0;
const q=(s,p=document)=>p.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pt=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||"")?s.slice(8)+"/"+s.slice(5,7)+"/"+s.slice(0,4):s;
const today=()=>{
 const x=new Intl.DateTimeFormat("en-US",{timeZone:"America/Recife",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const p=Object.fromEntries(x.filter(z=>z.type!=="literal").map(z=>[z.type,z.value]));
 return p.year+"-"+p.month+"-"+p.day;
};
const groupOf=code=>Object.keys(groups).find(key=>groups[key].includes(code));
function updateCounters(){
 // Os seis indicadores da tela inicial são criados uma vez e precisam refletir os movimentos.
 for(const [key,areas] of Object.entries(groups)){
   const size=key==="fim"&&typeof vitraFinishedCodes==="function"?vitraFinishedCodes().length:areas.length;
   const count=String(size);
   document.querySelectorAll('#vitraKpis .vitra-kpi[data-section="'+key+'"] strong').forEach(el=>{
     if(el.textContent!==count)el.textContent=count;
     const label=el.nextElementSibling;
     if(label?.tagName==="SPAN"){const unit=size===1?"área":"áreas";if(label.textContent!==unit)label.textContent=unit;}
   });
   document.querySelectorAll('#cards [data-main="'+key+'"] .n').forEach(el=>{
     if(el.textContent!==count)el.textContent=count;
   });
 }
}

function note(area,text){
 A[area].note=(String(A[area].note||"").includes(text)?A[area].note:(String(A[area].note||"")+" "+text).trim());
}
function apply(events){
 let changed=false;
 for(const event of events){
  if(!Number.isSafeInteger(event.id)||event.id<=base||applied.has(event.id))continue;
  const code=event.area,area=A[code];
  if(!area||!/^\d{3}[AB]$/.test(code))continue;
  const current=groupOf(code),date=pt(event.effective_date);
  if(current!==event.from_status&&current!==event.to_status){
    console.warn("VITRA: divergência no estado da área",code);continue;
  }
  if(event.action==="start"&&area.harvestStartDate&&area.harvestStartDate!==date){
    console.warn("VITRA: data de início divergente",code);continue;
  }
  if(event.action==="finish"&&area.finalizedDate&&area.finalizedDate!==date){
    console.warn("VITRA: data de finalização divergente",code);continue;
  }
  if(current===event.from_status){
    groups[event.from_status]=groups[event.from_status].filter(x=>x!==code);
    if(!groups[event.to_status].includes(code))groups[event.to_status].push(code);
    groups[event.to_status].sort((a,b)=>a.localeCompare(b,"pt-BR",{numeric:true}));
    changed=true;
  }
  const historyKind=event.action==="resume"&&!area.harvestStartDate?"inicio":event.action==="pause"&&event.from_status==="acomp"?"pausa_acomp":({start:"inicio",pause:"pausa",resume:"retomada",finish:"fim"})[event.action];
  if(event.action==="start"){
    if(!area.harvestStartDate){area.harvestStartDate=date;changed=true}
    note(code,"Colheita iniciada em "+date+".");
  }else if(event.action==="pause"){
    area.lastPauseDate=date;
    note(code,(event.from_status==="acomp"?"Acompanhamento pausado":"Colheita pausada")+" em "+date+".");
  }else if(event.action==="resume"){
    area.lastResumeDate=date;
    if(!area.harvestStartDate){
      area.harvestStartDate=date;
      note(code,"Colheita iniciada em "+date+".");
    }else note(code,"Colheita retomada em "+date+".");
  }else if(event.action==="finish"){
    if(!area.finalizedDate){area.finalizedDate=date;changed=true}
    note(code,"Colheita finalizada em "+date+".");
  }
  (area.vitraMovementEvents??=[]).push({id:event.id,action:event.action,kind:historyKind,date,from_status:event.from_status,to_status:event.to_status});changed=true;
  applied.add(event.id);
 }
 updateCounters();
 if(changed&&typeof render==="function"&&typeof st!=="undefined"&&st)render();
}
async function request(action,payload={}){
 if(!navigator.onLine||localOnly)throw Error("Conecte-se à internet para salvar ou sincronizar.");
 if(typeof window.VITRA_AREA_REQUEST!=="function")throw Error("Entre novamente para sincronizar.");
 return window.VITRA_AREA_REQUEST({action,...payload});
}
function cancelRetry(){clearTimeout(retryTimer);retryTimer=null}
function retry(){if(!role||localOnly||!navigator.onLine||document.hidden||retryTimer)return;retryTimer=setTimeout(()=>{retryTimer=null;refresh()},retryDelay);retryDelay=Math.min(retryDelay*2,60000)}
function refresh(){
 if(!role||localOnly||!navigator.onLine)return Promise.resolve(false);
 const generation=epoch;
 if(refreshing){if(refreshGeneration===generation)return refreshing;return refreshing.then(()=>generation===epoch?refresh():false);}
 cancelRetry();refreshGeneration=generation;
 refreshing=(async()=>{
  try{
   const data=await request("list");
   if(generation!==epoch||!role||localOnly)return false;
   if(!Array.isArray(data.events))throw Error("Histórico inválido");
   // A resposta deve preservar todas as movimentações conhecidas; falha nunca apaga o cache.
   let previous=[];try{previous=JSON.parse(localStorage.getItem(CACHE)||"[]")}catch{}
   if(!Array.isArray(previous))previous=[];
   const ids=new Set(data.events.map(x=>x.id));
   if(previous.some(x=>x.id>base&&!ids.has(x.id)))throw Error("Histórico incompleto");
   try{localStorage.setItem(CACHE,JSON.stringify(data.events))}catch{}
   delegated=role!=="master"&&data.can_change===true;
   apply(data.events);syncAreaButtons();retryDelay=5000;return true;
  }catch(e){if(generation===epoch){delegated=false;syncAreaButtons();console.warn("VITRA: consulta local preservada; nova tentativa de sincronização",e.message);retry()}return false}
 })().finally(()=>{refreshing=null});
 return refreshing;
}
function remove(){q("#va-area-admin-card")?.remove();q("#va-area-modal")?.remove()}
function showAdmin(){window.VITRA_IS_MASTER=role==="master";}
// A autorização delegada vem do servidor autenticado, sem mudar o papel do usuário.
function canChange(code){
 if(!role||localOnly||!navigator.onLine)return false;
 if(role!=="master"&&(!delegated||window.VITRA_ACTION_ALLOWED?.("area_status")!==true))return false;
 if(!code)return true;
 const state=groupOf(code),moduleKey={acomp:"field",colh:"harvest",pausa:"paused"}[state];
 return Boolean(/^\d{3}[AB]$/.test(code)&&A[code]&&moduleKey&&
  !(typeof vitraArchive==="function"&&vitraArchive(code))&&
  (role==="master"||window.VITRA_MODULE_ALLOWED?.(moduleKey)===true&&window.VITRA_ACTION_ALLOWED?.("area_status",moduleKey)===true));
}
function syncAreaButtons(){
 const allowed=role!=="master"&&canChange();
 if(!allowed){document.querySelectorAll("[data-vitra-delegated]").forEach(el=>el.remove());if(role!=="master")q("#va-area-modal")?.remove();return;}
 for(const card of document.querySelectorAll("#panel .premium-area-card[id^=area-]")){
  const code=card.id.slice(5),identity=q(".area-identity-text",card);
  if(!identity)continue;
  const existing=identity.querySelector("[data-vitra-delegated]");
  if(!canChange(code)){existing?.remove();continue;}
  if(identity.querySelector(".va-area-manage"))continue;
  const btn=document.createElement("button");btn.type="button";btn.className="va-area-manage";btn.dataset.vitraArea=code;btn.dataset.vitraDelegated="true";btn.setAttribute("aria-label","Alterar situação da área "+code);btn.textContent="Alterar situação";identity.appendChild(btn);
 }
}
const panel=q("#panel");if(panel)new MutationObserver(syncAreaButtons).observe(panel,{childList:true,subtree:true});
function openModal(areaCode){
 if(!canChange(String(areaCode||"")))return;
 const current=groupOf(areaCode);
 const options={
   acomp:[{op:"start",label:"Iniciar colheita",to:"Em colheita"},{op:"pause",label:"Pausar área",to:"Pausada"}],
   colh:[{op:"pause",label:"Pausar colheita",to:"Pausada"},{op:"finish",label:"Finalizar colheita",to:"Finalizada"}],
   pausa:[{op:"resume",label:"Retomar colheita",to:"Em colheita"}]
 }[current]||[];
 if(!options.length)return;
 q("#va-area-modal")?.remove();
 const wrap=document.createElement("div");
 wrap.id="va-area-modal";wrap.className="va-area-backdrop";
 const area=A[areaCode];
 wrap.innerHTML='<section class="va-area-modal" role="dialog" aria-modal="true" aria-labelledby="va-area-title">'+
 '<div class="va-area-top"><h2 id="va-area-title">'+esc(areaCode)+' · '+esc(area.v||"Área")+'</h2><button type="button" class="va-area-close" aria-label="Fechar">×</button></div>'+
 '<p class="va-area-intro">Situação atual: <strong>'+esc({acomp:"Acompanhamento",colh:"Em colheita",pausa:"Pausada"}[current])+'</strong></p>'+
 '<form id="va-area-form"><fieldset class="va-area-options"><legend>Alterar para</legend>'+
 options.map((choice,i)=>'<label class="va-area-option"><input type="radio" name="operation" value="'+choice.op+'" '+(i===0?"checked":"")+'><span>'+esc(choice.label)+'</span></label>').join("")+'</fieldset>'+
 '<label class="va-area-field">Data da movimentação<input type="date" name="date" required></label>'+
 '<div class="va-area-summary" role="status"></div><button class="va-area-save" type="submit">Confirmar movimentação</button><p class="va-area-feedback" role="status" aria-live="polite"></p></form></section>';
 document.body.appendChild(wrap);
 const close=()=>wrap.remove();
 wrap.addEventListener("click",event=>{if(event.target===wrap)close()});
 q(".va-area-close",wrap).addEventListener("click",close);
 const form=q("#va-area-form",wrap),date=q('input[name="date"]',form);
 const summary=q(".va-area-summary",form),save=q(".va-area-save",form),feedback=q(".va-area-feedback",form);
 let requestId=null;
 date.value=today();date.max=today();
 const currentChoice=()=>options.find(x=>x.op===q('input[name="operation"]:checked',form)?.value)||options[0];
 function update(){
   requestId=null;
   const choice=currentChoice();
   save.disabled=busy;save.textContent="Confirmar: "+choice.label.toLowerCase();
   const earlier=area.harvestStartDate&&["finish","pause"].includes(choice.op)?
     "<br>Início da colheita preservado: "+esc(area.harvestStartDate)+".":"";
   summary.innerHTML="<strong>"+esc(areaCode)+" → "+esc(choice.to)+"</strong>Data: "+esc(pt(date.value))+"."+earlier;
   feedback.textContent="";feedback.dataset.ok="false";
 }
 form.querySelectorAll('input[name="operation"]').forEach(el=>el.addEventListener("change",update));
 date.addEventListener("input",update);
 form.addEventListener("submit",async event=>{
   event.preventDefault();if(busy||!date.value||!canChange(areaCode))return;
   const choice=currentChoice();
   busy=true;save.disabled=true;feedback.textContent="Registrando...";
   if(!requestId)requestId=crypto.randomUUID();
   try{
     await request("change",{area:areaCode,operation:choice.op,date:date.value,request_id:requestId});
     const ok=await refresh();
     if(!ok){
       feedback.textContent="Registrado no servidor. A atualização visual será aplicada na próxima sincronização.";
       feedback.dataset.ok="true";
       save.disabled=true;
     }else{
       close();
     }
   }catch(error){
     feedback.dataset.ok="false";feedback.textContent=error.message;
     save.disabled=false;
   }finally{busy=false}
 });
 update();
}
document.addEventListener("click",event=>{
 const btn=event.target.closest?.(".va-area-manage[data-vitra-area]");
 if(!btn)return;
 event.preventDefault();
 openModal(btn.dataset.vitraArea);
});
window.addEventListener("vitra:authenticated",e=>{
 epoch++;role=e.detail?.role||null;localOnly=!!e.detail?.offline;delegated=false;cancelRetry();retryDelay=5000;
 if(role==="master")showAdmin();else{window.VITRA_IS_MASTER=false;remove();}syncAreaButtons();
 try{const cache=JSON.parse(localStorage.getItem(CACHE)||"[]");if(Array.isArray(cache))apply(cache)}catch{}
 refresh();
});
window.addEventListener("vitra:logout",()=>{epoch++;role=null;localOnly=true;delegated=false;cancelRetry();window.VITRA_IS_MASTER=false;remove();syncAreaButtons()});
window.addEventListener("offline",()=>{cancelRetry();delegated=false;syncAreaButtons()});
window.addEventListener("online",()=>{if(role&&!localOnly)refresh()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&role)refresh()});
setInterval(()=>{if(role&&!document.hidden)refresh()},120000);
window.VitraAreas={refresh,open:openModal};
})();


/* VITRA_TITULACAO_PREMIUM_BEGIN — 04/12/2026. Exclusivamente apresentação; reversão independente dos dados. */
(function(){
"use strict";
if(typeof historicoRuasPorData!=="function"||typeof renderAreaCard!=="function")return;
const oldHistory=historicoRuasPorData,oldCard=renderAreaCard;
const e=v=>String(v??"").replace(/[&<>"']/g,s=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[s]));
const n=v=>/^[-+]?\d+(?:[,.]\d+)?$/.test(String(v??"").trim())?Number(String(v).replace(",",".")):null;
const fmt=(v,k=2)=>Number.isFinite(v)?(Math.round((v+Number.EPSILON)*10**k)/10**k).toLocaleString("pt-BR",{minimumFractionDigits:0,maximumFractionDigits:Math.min(k,2)}):"—";
const raw=v=>v==null||v===""?"—":n(v)===null?String(v).replace(".",","):fmt(n(v),2);
const norm=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const tone=v=>/verde|branca/.test(norm(v))?"green":/rosad/.test(norm(v))?"rose":/vermelh|cafe/.test(norm(v))?"red":/negr|pret/.test(norm(v))?"dark":/madur|ambar|amarel/.test(norm(v))?"gold":"neutral";
const stats=a=>{const v=a.filter(Number.isFinite);return v.length?{mean:v.reduce((s,x)=>s+x,0)/v.length,min:Math.min(...v),max:Math.max(...v),range:Math.max(...v)-Math.min(...v)}:{mean:null,min:null,max:null,range:null}};
const note=v=>v?'<div class="vtp-note">'+e(v)+'</div>':"";
const metric=(label,value)=>'<div><small>'+e(label)+'</small><strong>'+e(value)+'</strong></div>';
const id=(a,d)=>ruaDetalheId(a,d), dateLabel=d=>dataCompletaChip(d);
const palette=k=>({green:"#43865b",gold:"#ae792a",rose:"#b55c80",red:"#bd4b51",dark:"#625074",neutral:"#667c70"}[tone(k)]);
const metrics=[["Brix","°Bx",2,2],["Acidez","",3,2],["Ratio","",4,2]];
function groupsOf(rows){const g=new Map();rows.forEach((r,i)=>{const k=String(r[1]??"").trim()||"Sem coloração informada";if(!g.has(k))g.set(k,[]);g.get(k).push({r,i})});return [...g].map(([k,items])=>({k,items,s:metrics.map(m=>stats(items.map(x=>n(x.r[m[2]]))))}));}
function tableRows(d,g){return g.items.map(({r:x,i})=>'<tr data-vtp-lab-row="'+i+'"><td>'+e(d.ruasIdentificacaoPendente?.includes(i)?"Identificação pendente (original: "+x[0]+")":x[0])+(d.coberturas?.[x[0]]?'<small>'+e(d.coberturas[x[0]])+'</small>':"")+'</td><td><b>'+e(raw(x[2]))+'</b></td><td>'+e(raw(x[3]))+'</td><td>'+e(raw(x[4]))+'</td></tr>').join("");}
function lab(d){
 const info=groupsOf(d.rows);
 const summaries=info.map(g=>'<div class="vtp-overview-row vtp-'+tone(g.k)+'"><div class="vtp-overview-name"><i class="vtp-color" aria-hidden="true"></i><span>'+e(g.k)+'</span></div>'+g.s.map((s,i)=>'<div class="vtp-overview-value">'+fmt(s.mean,metrics[i][3])+'</div>').join("")+'</div>').join("");
 return '<div class="vtp-summary-heading"><div><h3>Resultados médios</h3></div></div><div class="vtp-overview"><div class="vtp-overview-head"><span>Coloração</span><span>Brix</span><span>Acidez</span><span>Ratio</span></div>'+summaries+'</div><p class="vtp-method">Média simples das leituras'+(d.tipoAmostragem==="ruas_em_colheita"?" · ruas em colheita":"")+'.</p>';
}
function readings(d){
 const groups=groupsOf(d.rows);
 return '<div class="vtp-summary-heading"><h3>Medições por intervalo</h3></div><div class="vtp-color-tabs" role="group" aria-label="Coloração">'+groups.map((g,i)=>'<button type="button" data-vtp-color="'+i+'" aria-pressed="'+(i===0)+'" class="vtp-color-tab vtp-'+tone(g.k)+'"><i class="vtp-color"></i>'+e(g.k)+'</button>').join("")+'</div>'+groups.map((g,i)=>'<div class="vtp-group vtp-'+tone(g.k)+'" data-vtp-color-panel="'+i+'"'+(i?" hidden":"")+'>'+(d.produtoresPorCondicao?.[g.k]?'<p>'+e(d.produtoresPorCondicao[g.k])+'</p>':"")+'<div class="vtp-extrema">'+[["Brix mín.",g.s[0].min],["Brix máx.",g.s[0].max],["Amplitude",g.s[0].range]].map(([k,v])=>'<div><span>'+k+'</span><strong>'+fmt(v)+'</strong></div>').join("")+'</div><table class="vtp-table"><thead><tr><th scope="col">Rua</th><th scope="col">Brix</th><th scope="col">Acidez</th><th scope="col">Ratio</th></tr></thead><tbody>'+tableRows(d,g)+'</tbody></table></div>').join("");
}
// Curvas exclusivas do piloto: tangentes monotônicas, sem ultrapassar as leituras.
function pilotCurve(seg){
 if(!seg.length)return "";
 const d=seg.slice(1).map((p,i)=>(p[1]-seg[i][1])/(p[0]-seg[i][0]));
 const m=seg.map((_,i)=>{if(i===0)return d[0]||0;if(i===seg.length-1)return d[i-1]||0;const a=d[i-1],b=d[i];return a*b>0?2*a*b/(a+b):0;});
 let path="M "+seg[0].join(" ");
 for(let i=0;i<seg.length-1;i++){
  const [x0,y0]=seg[i],[x1,y1]=seg[i+1],dx=(x1-x0)/3,clamp=y=>Math.min(Math.max(y,Math.min(y0,y1)),Math.max(y0,y1));
  path+=" C "+[x0+dx,clamp(y0+m[i]*dx),x1-dx,clamp(y1-m[i+1]*dx),x1,y1].join(" ");
 }
 return path;
}
const pilotGraph=()=>window.VITRA_FIELD_PILOT_ACTIVE?.()===true;
function graphStroke(seg,color,width){
 const attr=' stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" fill="none"';
 return pilotGraph()?'<path class="vtp-pilot-curve" pathLength="1" d="'+pilotCurve(seg)+'"'+attr+'/>':'<polyline points="'+seg.map(x=>x.join(",")).join(" ")+'"'+attr+'/>';
}
function plot(points,series,metric,xLabels,kind){
 const m=metrics[metric],all=series.flatMap(s=>s.v).filter(Number.isFinite);
 if(!all.length)return '<p>Sem valores suficientes para este gráfico.</p>';
 const min=Math.min(...all),max=Math.max(...all),span=Math.max(max-min,metric===1?.04:metric===2?4:1);
 const step0=span/3,mag=10**Math.floor(Math.log10(step0)),step=[1,2,2.5,5,10].map(x=>x*mag).find(x=>x>=step0)||10*mag;
 const lo=Math.max(0,Math.floor((min-span*.12)/step)*step),hi=Math.max(lo+step*2,Math.ceil((max+span*.12)/step)*step);
 const X=i=>42+(points.length===1?142:284*i/(points.length-1)),Y=v=>146-(v-lo)/(hi-lo)*113;
 const ticks=Array.from({length:Math.round((hi-lo)/step)+1},(_,i)=>lo+i*step);
 const labelStep=Math.max(1,Math.ceil((points.length-1)/4));const indexes=points.length<=5?points.map((_,i)=>i):[...new Set([0,...points.map((_,i)=>i).filter(i=>i%labelStep===0&&points.length-1-i>=labelStep),points.length-1])];
 let svg=ticks.map(v=>'<line x1="42" x2="326" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="#dce6df" stroke-dasharray="3 4"/><text x="35" y="'+(Y(v)+3)+'" text-anchor="end" font-size="10" fill="#53675d">'+fmt(v,metric===1?Math.max(2,-Math.floor(Math.log10(step))):step<1?1:0)+'</text>').join("");
 svg+=indexes.map(i=>'<text x="'+X(i)+'" y="164" text-anchor="middle" font-size="10" fill="#53675d">'+e(xLabels[i])+'</text>').join("");
 for(const s of series){const c=palette(s.k);let segments=[],seg=[];s.v.forEach((v,i)=>{if(Number.isFinite(v))seg.push([X(i),Y(v)]);else if(seg.length){segments.push(seg);seg=[]}});if(seg.length)segments.push(seg);
 svg+=segments.map(seg=>graphStroke(seg,c,2.8)).join("");
 svg+=s.v.map((v,i)=>Number.isFinite(v)?'<circle cx="'+X(i)+'" cy="'+Y(v)+'" r="3.7" fill="'+c+'" stroke="white" stroke-width="1.2" tabindex="0" role="button" aria-pressed="false" data-vtp-point="'+e(s.k+' · '+(kind==="data"?dateLabel(points[i]):"Rua / intervalo "+points[i])+' · '+m[0]+': '+fmt(v,m[3])+(m[1]?" "+m[1]:""))+'" aria-label="'+e(s.k+' · '+(kind==="data"?dateLabel(points[i]):"Rua / intervalo "+points[i])+' · '+m[0]+': '+fmt(v,m[3])+(m[1]?" "+m[1]:""))+'"></circle>':"").join("");
 }
 return '<svg class="vtp-real-chart" viewBox="0 0 348 177" role="group" aria-label="'+e(m[0]+" por "+kind)+'">'+svg+'</svg><div class="vtp-chart-key">'+series.map(s=>'<span><i style="background:'+palette(s.k)+'"></i>' +e(s.k)+'</span>').join("")+'</div><span class="vtp-graph-hint">'+(pilotGraph()?'Arraste na horizontal para consultar os valores.':'Deslize o dedo ou passe o mouse pelo gráfico.')+'</span>';
}
function profile(d){
 const groups=groupsOf(d.rows);
 const uniqueLabels=[...new Set(d.rows.map(x=>String(x[0])))];
 const series=groups.map(g=>({k:g.k,v:uniqueLabels.map(k=>{const rs=g.items.filter(x=>String(x.r[0])===k);return rs.length===1?n(rs[0].r[2]):null})}));
 const labels=uniqueLabels.map(x=>x.replace(/\s+a\s+/g,"–"));
 // Distinct repeated identifiers are intentionally omitted from the plot, but every reading is retained in the table.
 return '<div class="vtp-graph-title"><b>Perfil de Brix</b><span>°Bx por intervalo</span></div>'+plot(uniqueLabels,series,0,labels,"intervalo")+(groups.some(g=>new Set(g.items.map(x=>String(x.r[0]))).size!==g.items.length)?'<p class="vtp-method">Intervalos com leituras repetidas estão disponíveis na tabela.</p>':"");
}
function summary(d,ts,lookup,selectedDate){
 const idx=ts.findIndex(t=>t[0]===selectedDate);
 const compatible=x=>x?.rows?.length&&x.tipoAmostragem===d.tipoAmostragem&&(!x.variedade||!d.variedade||norm(x.variedade)===norm(d.variedade));
 const past=ts.slice(idx+1).map(t=>({date:t[0],d:lookup(t[0])})).filter(x=>compatible(x.d));
 const prev=past[0],previous=prev?groupsOf(prev.d.rows):[],current=groupsOf(d.rows);
 const history=[...past].reverse().map(x=>groupsOf(x.d.rows)).concat([current]);
 function spark(values,color,label){
  const finite=values.filter(Number.isFinite);if(finite.length<2)return "";
  const low=Math.min(...finite),high=Math.max(...finite),span=high-low;
  const X=i=>4+i*80/(values.length-1),Y=v=>span?24-(v-low)/span*18:15;
  let path="",active=false;
  values.forEach((v,i)=>{if(!Number.isFinite(v)){active=false;return}path+=(active?" L":" M")+X(i)+" "+Y(v);active=true});
  const last=values[values.length-1];
  return '<svg class="vtp-spark" viewBox="0 0 88 30" role="img" aria-label="'+e(label)+'"><path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'+(Number.isFinite(last)?'<circle cx="84" cy="'+Y(last)+'" r="3" fill="'+color+'"/>':"")+'</svg>';
 }
 const cards=current.map(g=>{
 const old=previous.find(x=>x.k===g.k),color=palette(g.k);
 return '<div class="vtp-fruit-card vtp-'+tone(g.k)+'"><div class="vtp-fruit-head"><span><i class="vtp-color"></i><b>'+e(g.k)+'</b></span></div><div class="vtp-fruit-metrics">'+metrics.map((m,i)=>{
 const v=g.s[i].mean,before=old?.s[i].mean??null,delta=Number.isFinite(v)&&Number.isFinite(before)?v-before:null;
 const vals=history.map(x=>x.find(y=>y.k===g.k)?.s[i].mean??null);
 return '<div class="vtp-fruit-metric" data-vtp-value="'+i+'"><span class="vtp-fruit-label">'+m[0]+(m[1]?' <small>'+m[1]+'</small>':"")+'</span><strong>'+fmt(v,m[3])+'</strong>'+(delta!==null?'<span class="vtp-before" title="'+e(dateLabel(prev.date))+'">'+e(String(prev.date).match(/^\d{1,2}\/\d{1,2}/)?.[0]||dateLabel(prev.date))+' · '+fmt(before,m[3])+'</span><span class="vtp-change">'+(delta>1e-9?"↑ ":delta< -1e-9?"↓ ":"= ")+fmt(Math.abs(delta),m[3])+'</span>':'<span class="vtp-before">Sem comparação</span>')+spark(vals,color,m[0]+" · "+g.k+" · tendência nas avaliações até a data selecionada, escala própria")+'</div>';
 }).join("")+'</div>'+(d.produtoresPorCondicao?.[g.k]?'<p class="vtp-method">'+e(d.produtoresPorCondicao[g.k])+'</p>':"")+'</div>';
 }).join("");
 return '<div class="vtp-summary-heading"><h3>Resultados da avaliação</h3></div>'+(prev?'<div class="vtp-compare-label">Comparação com <b>'+e(dateLabel(prev.date))+'</b></div>':"")+'<div class="vtp-fruit-grid">'+cards+'</div><p class="vtp-method">Médias por coloração.'+(prev?' Mini gráficos: tendência até a data selecionada, com escala própria. As amostras podem variar.':"")+'</p>';
}
function refFor(d,row){
 const rr=d.brixCampo?.referenceRows;if(!Array.isArray(rr)||!rr.length||n(row[0])===null)return null;
 const groups=new Map();for(const x of rr){const m=String(x[0]).match(/^(\d+)(?:\s+a\s+(\d+))?$/i);if(!m||n(row[0])<+m[1]||n(row[0])>+(m[2]||m[1]))continue;const k=String(x[0]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)}
 if(groups.size!==1)return null;const [label,rows]=[...groups][0],vals=rows.map(x=>n(x[3]));if(vals.length!==2||vals.some(v=>v===null||v<=0)||new Set(rows.map(x=>x[1])).size!==2)return null;const acid=(Math.round(vals[0]*100)+Math.round(vals[1]*100))/200;return {label,acid,ratio:n(row[2])/acid};
}
function field(d){
 const c=d.brixCampo;if(!Array.isArray(c?.rows)||!c.rows.length)return "";
 const rows=c.rows.map((r,i)=>({r,i,v:n(r[2])})).filter(x=>x.v!==null);if(!rows.length)return "";
 const variety=norm(d.variedade),ref=/sugar crisp|sweet globe|autumn crisp|arra 15|timpson/.test(variety)?15:/vitoria|isis|itum 9|arra cherry|cherry crush|rachely crush/.test(variety)?16:null;
 const st=stats(rows.map(x=>x.v)),met=ref===null?[]:rows.filter(x=>x.v>=ref),low=rows.filter(x=>x.v===st.min),high=rows.filter(x=>x.v===st.max),pct=ref===null?null:100*met.length/rows.length;
 const cover=new Map();rows.forEach(x=>{const k=String(x.r[1]??"").trim();if(k){if(!cover.has(k))cover.set(k,[]);cover.get(k).push(x)}});const col=k=>norm(k)==="tela"?"#3d7693":norm(k)==="lona"?"#ac8248":"#71867a";
 const lo=Math.floor(Math.min(st.min,ref??st.min)*2)/2,hi=Math.max(lo+1,Math.ceil(Math.max(st.max,ref??st.max)*2)/2),X=i=>37+(rows.length===1?150:306*i/(rows.length-1)),Y=v=>181-(v-lo)/(hi-lo)*145;
 let chart=Array.from({length:5},(_,i)=>lo+(hi-lo)*i/4).map(v=>'<line x1="37" x2="343" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="#e0e9e1"/><text x="30" y="'+(Y(v)+3)+'" text-anchor="end" font-size="10" fill="#52695d">'+fmt(v,1)+'</text>').join("");
 if(ref!==null)chart+='<line x1="37" x2="343" y1="'+Y(ref)+'" y2="'+Y(ref)+'" stroke="#287451" stroke-dasharray="5 4" stroke-width="1.5"/>';
 chart+=(pilotGraph()?graphStroke(rows.map((x,i)=>[X(i),Y(x.v)]),"#728e80",2.2):'<polyline points="'+rows.map((x,i)=>X(i)+","+Y(x.v)).join(" ")+'" fill="none" stroke="#aebeb2" stroke-width="1.4"/>')+rows.map((x,i)=>'<circle cx="'+X(i)+'" cy="'+Y(x.v)+'" r="'+(x.v===st.min||x.v===st.max?4:3)+'" fill="'+(ref!==null&&x.v>=ref?"#287451":col(x.r[1]))+'" stroke="white" stroke-width=".6" tabindex="0" role="button" aria-pressed="false" data-vtp-point="'+e("Rua "+x.r[0]+(x.r[1]?" · "+x.r[1]:"")+" · Brix: "+fmt(x.v)+" °Bx")+'" aria-label="'+e("Rua "+x.r[0]+(x.r[1]?" · "+x.r[1]:"")+" · Brix: "+fmt(x.v)+" °Bx")+'"></circle>'+((i===0||i===rows.length-1||i%Math.max(1,Math.ceil(rows.length/6))===0)?'<text x="'+X(i)+'" y="199" text-anchor="middle" font-size="10" fill="#52695d">'+e(x.r[0])+'</text>':"")).join("");
 const compare=cover.size>1?'<section class="vtp-surface"><div class="vtp-kicker">Avaliação específica de cobertura</div><h3>Comparação por cobertura</h3><div class="vtp-compare">'+[...cover].map(([k,a])=>{const s=stats(a.map(x=>x.v));return '<div style="border-top:3px solid '+col(k)+'"><b>'+e(k)+' · '+a.length+' ruas</b><strong>'+fmt(s.mean)+' °Bx</strong>Amplitude: <b>'+fmt(s.range)+'</b> °Bx<br>Mín. '+fmt(s.min)+' · Máx. '+fmt(s.max)+(ref!==null?'<br>'+a.filter(x=>x.v>=ref).length+'/'+a.length+' atingiram '+ref+' °Bx':"")+'</div>'}).join("")+'</div><p>Comparação descritiva; não comprova efeito isolado da cobertura.</p></section>':"";
 const refs=rows.map(x=>({x,r:refFor(d,x.r)})).filter(x=>x.r);
 const derived=refs.length?'<details><summary>Acidez de referência e ratio estimado por rua</summary><p>Acidez: média das duas medições de referência do intervalo original. Ratio estimado = Brix de campo ÷ acidez de referência. Não são medições individuais laboratoriais.</p><table class="vtp-table"><thead><tr><th>Rua</th><th>Brix</th><th>Acidez ref.</th><th>Ratio est.</th></tr></thead><tbody>'+refs.map(({x,r})=>'<tr data-vtp-ref="'+x.i+'"><td>'+e(x.r[0])+'<small>'+e(r.label)+'</small></td><td>'+e(raw(x.r[2]))+'</td><td>'+fmt(r.acid,3)+'</td><td>'+fmt(r.ratio)+'</td></tr>').join("")+'</tbody></table></details>':"";
 return '<section class="vtp-surface"><div class="vtp-kicker">Brix de campo</div><h3>'+(ref===null?"Resumo das leituras":met.length===rows.length?"Todas as ruas atingiram a referência":(rows.length-met.length)+' de '+rows.length+' ruas abaixo de '+ref+' °Bx')+'</h3><div class="vtp-main"><div><div class="vtp-label">Brix médio de campo</div><div class="vtp-big">'+fmt(st.mean)+' <small>°Bx</small></div></div>'+(ref===null?'<div><div class="vtp-label">Ruas avaliadas</div><div class="vtp-big">'+rows.length+'</div></div>':'<div><div class="vtp-label">Atingiram '+ref+' °Bx</div><div class="vtp-big">'+fmt(pct,Number.isInteger(pct)?0:1)+'<small>%</small></div><div class="vtp-meter" role="img" aria-label="'+met.length+' de '+rows.length+' ruas"><i style="width:'+pct+'%"></i></div><p>'+met.length+' de '+rows.length+' ruas</p></div>')+'</div><div class="vtp-mini"><div><small>Menor Brix</small><strong>'+fmt(st.min)+'</strong><small>Rua(s) '+e(low.map(x=>x.r[0]).join(", "))+'</small></div><div><small>Maior Brix</small><strong>'+fmt(st.max)+'</strong><small>Rua(s) '+e(high.map(x=>x.r[0]).join(", "))+'</small></div><div><small>Amplitude</small><strong>'+fmt(st.range)+'</strong><small>°Bx entre ruas</small></div></div><h3 style="margin-top:17px">Perfil de Brix por rua</h3><svg class="vtp-chart" viewBox="0 0 360 213" role="group" aria-label="Perfil de Brix das ruas avaliadas">'+chart+'<text x="190" y="212" font-size="10" fill="#52695d" text-anchor="middle">Rua</text></svg><div class="vtp-legend">'+(ref===null?"":'<span><i style="background:#287451"></i>≥ '+ref+' °Bx · linha tracejada</span>')+[...cover.keys()].map(k=>'<span><i style="background:'+col(k)+'"></i>'+e(k)+'</span>').join("")+'</div></section>'+compare+'<section class="vtp-surface"><h3>Resultados individuais de campo</h3><p>Toque em uma rua para consultar seus detalhes. '+(c.bagasPorRua?e(c.bagasPorRua)+' bagas por rua.':"")+'</p><div class="vtp-streets">'+rows.map(x=>{const r=refFor(d,x.r),detail="Rua "+x.r[0]+" · "+raw(x.r[2])+" °Bx"+(x.r[1]?" · "+x.r[1]:"")+(ref!==null?(x.v>=ref?" · referência atingida":" · abaixo da referência"):"")+(r?" · Acidez ref.: "+fmt(r.acid,3)+" · Ratio est.: "+fmt(r.ratio):"");return '<button type="button" class="vtp-street '+(ref===null?"vtp-neutral":x.v>=ref?"vtp-pass":"")+(norm(x.r[1])==="tela"?" vtp-screen":"")+'" data-vtp-street="'+x.i+'" data-vtp-detail="'+e(detail)+'" aria-pressed="false"><small>Rua '+e(x.r[0])+'</small><strong>'+e(raw(x.r[2]))+'</strong></button>'}).join("")+'</div><div class="vtp-street-detail" aria-live="polite" hidden></div>'+derived+(c.observacao?'<p><b>Observações de campo:</b> '+e(c.observacao)+'</p>':"")+(ref!==null?'<p>O Brix, isoladamente, não determina a liberação da colheita.</p>':"")+'</section>';
}
function vtpEvaluationGroups(entry,lookup){
 const d=lookup(entry[0]);
 if(d?.rows?.length)return groupsOf(d.rows);
 return String(entry[1]||"").split("|").map(line=>{
  const m=line.match(/^([^:]+):\s*Brix\s*([^·|]+)\s*·\s*Acidez\s*([^·|]+)\s*·\s*Ratio\s*(.*)$/i);
  if(!m)return null;
  return {k:m[1].trim(),s:m.slice(2,5).map(v=>({mean:n(v.trim())}))};
 }).filter(Boolean);
}
function evolution(d,ts,lookup,date){
 const selected=ts.findIndex(t=>t[0]===date);
 if(selected<0)return "";
 const current=ts[selected],previous=ts[selected+1],after=lookup(current[0]);
 const compatible=entry=>{const before=lookup(entry[0]);return !(before?.rows?.length&&after?.rows?.length&&(before.tipoAmostragem!==after.tipoAmostragem||(before.variedade&&after.variedade&&norm(before.variedade)!==norm(after.variedade))))};
 const history=ts.slice(selected).reverse().map(entry=>({date:entry[0],g:compatible(entry)?vtpEvaluationGroups(entry,lookup):[],compatible:compatible(entry)}));
 const names=[...new Map(history.flatMap(x=>x.g).map(g=>[norm(g.k),g.k])).values()];
 const dates=history.map(x=>x.date),labels=dates.map(x=>String(x).match(/^\d{1,2}\/\d{1,2}/)?.[0]||dateLabel(x));
 const heading='<div class="vtp-summary-heading"><h3>Evolução da maturação</h3></div><p class="vtp-history-intro">'+history.length+' '+(history.length===1?'avaliação':'avaliações')+' até a data selecionada · '+e(dateLabel(dates[0]))+' a '+e(dateLabel(date))+'</p>'+(previous?'<div class="vtp-period"><div><small>Anterior</small><strong>'+e(dateLabel(previous[0]))+'</strong></div><span aria-hidden="true">→</span><div><small>Selecionada</small><strong>'+e(dateLabel(current[0]))+'</strong></div></div>':"");
 if(!names.length)return heading+'<p class="vtp-method">Sem resultados numéricos disponíveis.</p>';
 return heading+metrics.map((m,i)=>{
 const series=names.map(k=>({k,v:history.map(x=>x.g.find(g=>norm(g.k)===norm(k))?.s[i]?.mean??null)})).filter(s=>s.v.some(Number.isFinite));
 if(!series.length)return "";
 const values=series.map(s=>{const v=s.v.at(-1),prev=s.v.at(-2),delta=Number.isFinite(v)&&Number.isFinite(prev)?Math.round((v-prev)*100)/100:null;return '<div><span><i style="background:'+palette(s.k)+'"></i>'+e(s.k)+'</span><strong>'+fmt(v,m[3])+'</strong>'+(delta===null?'':'<small title="Variação em relação à avaliação anterior">'+(delta>0?'+':'')+fmt(delta,2)+'</small>')+'</div>'}).join("");
 return '<section class="vtp-evolution-metric"><div class="vtp-graph-title"><b>'+m[0]+(i===1?' média':' médio')+'</b><span>'+m[1]+'</span></div><div class="vtp-evolution-values">'+values+'</div>'+plot(dates,series,i,labels,"data")+'</section>';
 }).join("")+'<p class="vtp-method">As amostras podem variar entre avaliações. '+(history.some(x=>!x.compatible)?'Datas com variedade ou amostragem incompatível com a selecionada ficam sem pontos. ':'')+'Lacunas não são preenchidas com valores estimados.</p>';
}
const tabState=new Map();
function panel(area,ts,selected,lookup,variety,cycleKey=area){
 const t=ts[selected]||ts[0];if(!t)return "";const date=t[0],d=lookup(date)||{};
 const valid=Array.isArray(d.rows)&&d.rows.length;
 const fieldRows=d.brixCampo?.rows||[],sample=n(d.brixCampo?.bagasPorRua)!==null?n(d.brixCampo.bagasPorRua)*fieldRows.length:null;
 const meta=[["Idade",d.idade!=null?d.idade+" dias":null],["Poda",d.poda],["Ruas de campo",fieldRows.length||null],["Bagas",sample]].filter(x=>x[1]!=null&&x[1]!=="");
 const tabs=[["overview","Visão geral"],["evolution","Evolução"],...(valid?[["readings","Medições"]]:[]),...(fieldRows.length?[["field","Campo"]]:[])];
 let active=tabState.get(cycleKey)||"overview";if(!tabs.some(t=>t[0]===active))active="overview";
 const views={overview:(valid?'<div class="vtp-overview-summary">'+lab(d)+'</div><div class="vtp-overview-chart">'+profile(d)+'</div>':split(t[1]))+(d.observacao?'<div class="vtp-observation">'+e(d.observacao)+'</div>':"")+note(d.observacaoRisco)+note(d.alertaCadastro)+note(d.distincaoHistorica)+(d.variedadeOriginal&&d.variedadeOriginal!==d.variedade?note("Variedade no registro original: "+d.variedadeOriginal):""),evolution:evolution(d,ts,lookup,date),readings:valid?readings(d):"",field:fieldRows.length?field(d):""};
 return '<section class="vtp" id="'+e(id(area,date))+'" data-vtp-cycle="'+e(cycleKey)+'" aria-label="Titulação da área '+e(area)+'"><div class="vtp-hero"><div class="vtp-brand"><b>VITRA</b><span>TITULAÇÃO</span></div><h2>'+e(area)+' · '+e(d.variedade||variety||"Variedade não informada")+'</h2>'+(d.produtor?'<p>'+e(d.produtor)+'</p>':"")+'<div class="vtp-meta">'+meta.map(([k,v])=>'<span><small>'+e(k)+'</small><b>'+e(typeof v==="number"?v.toLocaleString("pt-BR"):v)+'</b></span>').join("")+'</div></div><div class="vtp-datebar"><span class="vtp-date-label">Avaliações</span><div class="vtp-dates" role="group" aria-label="Data da titulação">'+ts.map((x,i)=>'<button type="button" data-vtp-date="'+e(area)+'" data-vtp-index="'+i+'" aria-pressed="'+(i===selected)+'" title="'+e(dateLabel(x[0]))+(!lookup(x[0])?.rows?.length?" · resumo":"")+'">'+e(dateLabel(x[0]))+'</button>').join("")+'</div></div><div class="vtp-navigation" role="group" aria-label="Seção da titulação">'+tabs.map(([k,label])=>'<button type="button" data-vtp-view="'+k+'" aria-pressed="'+(k===active)+'">'+label+'</button>').join("")+'</div>'+tabs.map(([k])=>'<div class="vtp-surface vtp-view" data-vtp-view-panel="'+k+'"'+(k===active?"":" hidden")+'>'+views[k]+'</div>').join("")+'</section>';
}
function install(){
 const style=document.createElement("style");style.id="vitra-titulacao-premium-v8";style.textContent=CSS+"\n.vtp .vtp-period{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px;padding:10px 12px;background:#f2f6f2;border:1px solid #e0e8e1;border-radius:9px;margin:4px 0 10px}\n.vtp .vtp-period>div{min-width:0}.vtp .vtp-period>div:last-child{text-align:right}.vtp .vtp-period small{display:block;font-size:10px;color:#52695e}.vtp .vtp-period strong{font-size:13px;color:#19392e;white-space:nowrap}.vtp .vtp-period>span{color:#567362;font-size:16px}\n.vtp .vtp-evolution-metric{padding:12px 0 8px!important;border-bottom:1px solid #e0e8e1!important}.vtp .vtp-evolution-metric:last-of-type{border-bottom:0!important}.vtp .vtp-evolution-metric .vtp-graph-title{border-top:0!important;margin-top:0!important;padding-top:0!important}.vtp .vtp-evolution-metric .vtp-real-chart{max-height:220px}.vtp .vtp-evolution-values{margin-top:8px!important}\n.vtp .vtp-navigation:not(:has(button:nth-child(3))){grid-template-columns:repeat(2,minmax(0,1fr))!important}\n"+"\n.vtp .vtp-summary-heading h3{background:transparent!important;border:0!important;color:#19392e!important;padding:0!important;margin:0!important;box-shadow:none!important;text-align:left!important;border-radius:0!important;font-size:16px!important;line-height:1.3!important}.vtp .vtp-summary-heading{margin-bottom:12px!important;min-height:0!important}.vtp .vtp-color-tabs{margin-bottom:12px!important}.vtp .vtp-evolution-metric:first-of-type{padding-top:4px!important}\n"+"\n.vtp .vtp-hero{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;padding:11px 12px!important}\n.vtp .vtp-hero h2{display:none}.vtp .vtp-hero p{margin:0!important;font-size:11px;font-weight:650}\n.vtp .vtp-hero .vtp-meta{flex:1 1 180px;display:flex;justify-content:flex-end;gap:8px 18px;margin:0;padding:0;border:0}\n.vtp .vtp-hero .vtp-meta span{display:flex;flex-direction:column;align-items:flex-start}\n.vtp .vtp-navigation{grid-template-columns:repeat(3,minmax(0,1fr))!important}\n.vtp .vtp-navigation:has(button:nth-child(4)){grid-template-columns:repeat(4,minmax(0,1fr))!important}\n.vtp .vtp-navigation button{padding:9px 4px!important;white-space:normal;font-size:12px!important}\n.vtp .vtp-view{border:1px solid #e0e8e1!important;border-radius:12px!important;margin-top:8px!important;padding:12px!important}\n.vtp .vtp-summary-heading{align-items:center;gap:8px;margin-bottom:12px}.vtp .vtp-summary-heading h3{line-height:1.25}.vtp .vtp-summary-heading>span{white-space:nowrap}\n.vtp .vtp-evolution-metric{padding:12px 0 6px;border-bottom:1px solid #e0e8e1}.vtp .vtp-evolution-metric:last-of-type{border:0}\n.vtp .vtp-evolution-values{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:8px;margin:10px 0 0}\n.vtp .vtp-evolution-values>div{min-width:0}.vtp .vtp-evolution-values span{display:flex;align-items:center;gap:6px;font-size:11px;color:#52695e}.vtp .vtp-evolution-values i{display:inline-block;width:8px;height:8px;border-radius:50%}.vtp .vtp-evolution-values strong{font-size:21px;display:inline-block;color:#19392e;margin-right:5px}.vtp .vtp-evolution-values small{font-size:11px;color:#52695e}\n.vtp .vtp-overview-row,.vtp .vtp-overview-head{grid-template-columns:minmax(70px,1.25fr) repeat(3,minmax(0,1fr))!important;gap:4px;padding:10px 8px!important}.vtp .vtp-overview-value{font-size:clamp(14px,3vw,20px)!important;white-space:nowrap}\n.vtp .vtp-group-titleline{margin-top:10px}.vtp .vtp-table th,.vtp .vtp-table td{padding:8px 5px!important}\n@media(max-width:450px){.vtp .vtp-view{padding:9px!important}.vtp .vtp-navigation button{font-size:11px!important}}\n.vtp .vtp-hero{padding:8px 10px!important;gap:5px 10px;align-items:center}.vtp .vtp-hero p{font-size:11px!important;line-height:1.3;flex:0 0 auto}.vtp .vtp-hero .vtp-meta{flex:1 1 auto;justify-content:flex-start;gap:5px 12px;align-items:center;margin:0!important;padding:0!important;min-width:0}.vtp .vtp-hero .vtp-meta span{display:inline-flex;flex-direction:row;align-items:baseline;gap:4px;white-space:nowrap;font-size:11px;line-height:1.3}.vtp .vtp-hero .vtp-meta small{font-size:10px;color:#52695e;font-weight:500}.vtp .vtp-hero .vtp-meta b{display:inline;font-size:12px!important;font-weight:750;line-height:1.3}.vtp .vtp-hero .vtp-meta:empty{display:none}\n";document.head.appendChild(style);
 historicoRuasPorData=function(code,ts,idx){try{const t=ts?.[idx]||ts?.[0];if(!t)return oldHistory(code,ts,idx);return panel(code,ts,idx,date=>vitraCycleRows(code,date),vitraCycleData(code)?.v,code+"|"+(vitraCycleData(code)?.cycleId||"legado"))}catch(err){console.warn("VITRA: apresentação anterior preservada",err);return oldHistory(code,ts,idx)}};
 renderAreaCard=function(code){
 const out=oldCard(code);const template=document.createElement("template");template.innerHTML=out;
 const card=template.content.querySelector(".premium-area-card"),tit=card?.querySelector(".area-information > .tit-column"),rec=card?.querySelector(".area-information > .reception-column");if(!tit||!rec)return out;
 const info=tit.parentElement;info.classList.add("vtp-module-order");const v=card.querySelector(".vtp");
 if(v){const title=tit.querySelector("h3");tit.replaceChildren(...(title?[title]:[]),v);tit.classList.add("vtp-integrated");}
 else {const nodes=[...card.children].filter(x=>x.matches(".ruas-date-navigation,.ruasdetail,.m26-panel,.m28-panel"));for(const x of nodes)tit.appendChild(x);}
 info.appendChild(rec);
 return template.innerHTML;
 };
 document.addEventListener("click",ev=>{const dateBtn=ev.target.closest?.("button[data-vtp-date]");if(dateBtn){const code=dateBtn.dataset.vtpDate;areaTab(code,"t",Number(dateBtn.dataset.vtpIndex));const panel=document.querySelector("#area-"+code+" .vtp");if(panel){panel.querySelector("button[data-vtp-date][aria-pressed=true]")?.scrollIntoView({block:"nearest",inline:"nearest"});panel.scrollIntoView({block:"start"});}return;}const view=ev.target.closest?.("[data-vtp-view]");if(view){const root=view.closest(".vtp");tabState.set(root.dataset.vtpCycle,view.dataset.vtpView);root.querySelectorAll("[data-vtp-view]").forEach(x=>x.setAttribute("aria-pressed",String(x===view)));root.querySelectorAll("[data-vtp-view-panel]").forEach(x=>{x.hidden=x.dataset.vtpViewPanel!==view.dataset.vtpView});return;}const tab=ev.target.closest?.("[data-vtp-color]");if(tab){const box=tab.closest(".vtp-view");if(!box)return;box.querySelectorAll("[data-vtp-color]").forEach(x=>x.setAttribute("aria-pressed",String(x===tab)));box.querySelectorAll("[data-vtp-color-panel]").forEach(x=>{x.hidden=x.dataset.vtpColorPanel!==tab.dataset.vtpColor;});return;}const b=ev.target.closest?.("[data-vtp-street]");if(!b)return;const p=b.closest(".vtp-surface");if(!p)return;p.querySelectorAll("[data-vtp-street]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));const detail=p.querySelector(".vtp-street-detail");if(detail){detail.textContent=b.dataset.vtpDetail;detail.hidden=false}});
 document.addEventListener("change",ev=>{const s=ev.target.closest?.("[data-vtp-date]");if(s){const code=s.dataset.vtpDate;areaTab(code,"t",Number(s.value));document.querySelector("#area-"+code+" .vtp")?.scrollIntoView({block:"start"});}});
}
const CSS="\n/* V5 — mobile-first, isolated titles, compact by default */\n.vtp{--ink:#19392e;--muted:#52695e;--line:#dce6df;--tone:#748779;--tint:#e6eee6;grid-column:1/-1;min-width:0;max-width:100%;margin:10px;padding:12px;border:1px solid #dce6df;border-radius:16px;background:#f2f6f2;color:var(--ink);font:inherit;line-height:1.4;font-variant-numeric:tabular-nums;overflow-wrap:normal;word-break:normal}\n.vtp *{box-sizing:border-box;min-width:0}.vtp [hidden]{display:none!important}.vtp h2,.vtp h3,.vtp h4,.vtp p{margin:0;color:inherit;line-height:1.35;word-break:normal;overflow-wrap:normal}.vtp button,.vtp select{font:inherit;max-width:100%;min-width:0}.vtp button:focus-visible,.vtp select:focus-visible,.vtp summary:focus-visible{outline:2px solid #236b46;outline-offset:2px}\n.vtp .vtp-hero{background:linear-gradient(112deg,#102f28,#275642);color:white;padding:16px;border-radius:12px;margin:0;box-shadow:none}.vtp .vtp-brand{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;color:#cce0d2;font-size:10px;letter-spacing:.9px}.vtp .vtp-brand b{font-size:14px;letter-spacing:2px;color:white}.vtp .vtp-hero h2{font-size:clamp(20px,3vw,30px);letter-spacing:-.7px;margin:8px 0 2px;color:white;font-weight:750}.vtp .vtp-hero p{font-size:12px;color:#dcebe0}.vtp .vtp-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(94px,1fr));gap:7px 10px;border-top:1px solid #ffffff35;margin-top:10px;padding-top:9px;font-size:10px;color:#cfe1d5}.vtp .vtp-meta b{display:block;color:#fff;font-size:12px;white-space:nowrap}\n.vtp .vtp-surface{background:#fff;border:1px solid var(--line);border-radius:11px;padding:13px;margin-top:9px}.vtp .vtp-kicker{font-size:10px;letter-spacing:.8px;text-transform:uppercase;color:var(--muted);font-weight:700}.vtp .vtp-summary-heading{display:flex;justify-content:space-between;align-items:center;gap:7px;margin-bottom:10px}.vtp .vtp-summary-heading h3,.vtp .vtp-surface h3{font-size:16px;letter-spacing:-.3px;font-weight:750}.vtp .vtp-summary-heading>span{font-size:10px;color:var(--muted);white-space:nowrap}.vtp .vtp-surface p{font-size:12px;color:var(--muted);margin-top:5px}\n.vtp .vtp-green{--tone:#4b885d;--tint:#e2efe3}.vtp .vtp-gold{--tone:#aa813d;--tint:#f7ebd0}.vtp .vtp-rose{--tone:#b36b85;--tint:#f7e6ed}.vtp .vtp-red{--tone:#a64c51;--tint:#f6e3e3}.vtp .vtp-dark{--tone:#5d486c;--tint:#ede4f1}.vtp .vtp-color{display:inline-block;width:9px;height:9px;flex:0 0 9px;border-radius:50%;background:var(--tone)}\n.vtp .vtp-overview{border:1px solid var(--line);border-radius:9px;overflow:hidden}.vtp .vtp-overview-head,.vtp .vtp-overview-row{display:grid;grid-template-columns:minmax(0,1.1fr) repeat(3,minmax(0,1fr));gap:3px;align-items:center;padding:9px 6px}.vtp .vtp-overview-head{background:#f2f6f2;color:var(--muted);font-size:10px;font-weight:700}.vtp .vtp-overview-head>span:not(:first-child),.vtp .vtp-overview-value{text-align:right}.vtp .vtp-overview-row{border-top:1px solid var(--line);padding:13px 6px}.vtp .vtp-overview-name{display:flex;align-items:center;gap:5px;font-size:11px;font-weight:700}.vtp .vtp-overview-name span{overflow-wrap:normal;word-break:normal}.vtp .vtp-overview-value{font-size:clamp(14px,2.4vw,22px);font-weight:750;letter-spacing:-.5px;white-space:nowrap}.vtp .vtp-method{font-size:10px!important;margin-top:7px!important}\n.vtp .vtp-color-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:3px 0 12px}.vtp .vtp-color-tab{display:inline-flex;align-items:center;gap:6px;border:1px solid #dce6df;background:#f6f8f5;color:#365647;border-radius:8px;padding:7px 10px;font-size:12px;line-height:1.25;font-weight:650;cursor:pointer;white-space:normal}.vtp .vtp-color-tab[aria-pressed=true]{background:var(--tint);border-color:var(--tone);color:var(--ink)}.vtp .vtp-group{border:0;background:transparent;padding:0;box-shadow:none;margin:0}.vtp .vtp-group-titleline{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:13px;margin:8px 0}.vtp .vtp-group-titleline>span{font-size:10px;color:var(--muted);white-space:nowrap}\n.vtp .vtp-extrema{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:1px solid var(--line);border-radius:8px;overflow:hidden;background:#f5f8f4}.vtp .vtp-extrema>div{text-align:center;padding:8px 2px}.vtp .vtp-extrema>div+div{border-left:1px solid var(--line)}.vtp .vtp-extrema span{display:block;font-size:10px;color:var(--muted)}.vtp .vtp-extrema strong{display:block;font-size:clamp(17px,2.4vw,24px);letter-spacing:-.5px;white-space:nowrap}\n.vtp .vtp-group-subhead{display:flex;justify-content:space-between;align-items:center;gap:6px;margin:12px 0 8px}.vtp .vtp-group-subhead h4{font-size:12px;font-weight:700}.vtp .vtp-group-subhead span{font-size:10px;color:var(--muted);white-space:nowrap}.vtp .vtp-point-graph{display:grid;gap:6px}.vtp .vtp-point{display:grid;grid-template-columns:minmax(48px,24%) minmax(0,1fr) 39px;gap:7px;align-items:center;font-size:12px}.vtp .vtp-point>span{font-size:11px;color:var(--muted);white-space:nowrap}.vtp .vtp-point b{text-align:right;white-space:nowrap}.vtp .vtp-point-track{height:7px;border-radius:5px;background:#e6ece7;overflow:hidden}.vtp .vtp-point-track i{display:block;height:100%;background:var(--tone);border-radius:5px}\n.vtp details{margin-top:9px;padding:10px 11px;border:1px solid var(--line);background:#fff;border-radius:9px;min-width:0}.vtp details summary{cursor:pointer;font-weight:700;font-size:12px;color:#244c3a;line-height:1.4}.vtp details p{margin-top:7px;font-size:11px;color:var(--muted)}.vtp .vtp-original{padding:8px 9px;background:#f8faf7}.vtp .vtp-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:12px;color:var(--ink);margin-top:8px}.vtp .vtp-table th,.vtp .vtp-table td{text-align:right;padding:7px 3px;border-bottom:1px solid #e8eee7;vertical-align:middle;line-height:1.3;word-break:normal;overflow-wrap:normal}.vtp .vtp-table th{font-size:10px;background:#f2f6f2;color:var(--muted);font-weight:700}.vtp .vtp-table th:first-child,.vtp .vtp-table td:first-child{text-align:left;width:31%}.vtp .vtp-table td small{display:block;color:var(--muted);font-size:10px}.vtp .vtp-table tr:last-child td{border-bottom:0}.vtp .vtp-history-group{border-top:1px solid var(--line);margin-top:10px;padding-top:5px}.vtp .vtp-history-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.vtp .vtp-history-metrics>div{background:#f4f7f3;padding:6px;text-align:center;border-radius:6px}.vtp .vtp-history-metrics small,.vtp .vtp-history-metrics span,.vtp .vtp-history-metrics strong,.vtp .vtp-history-metrics em{display:block;white-space:nowrap}.vtp .vtp-history-metrics small,.vtp .vtp-history-metrics span{font-size:10px;color:var(--muted)}.vtp .vtp-history-metrics strong{font-size:15px}.vtp .vtp-history-metrics em{font-size:10px;font-style:normal;color:#496559}.vtp .vtp-history-table td span,.vtp .vtp-history-table td b{display:block;white-space:nowrap}.vtp .vtp-history-table td span{font-size:10px;color:var(--muted)}.vtp .vtp-history-table td b{font-size:12px}\n.vtp .vtp-note{border-left:3px solid #bd9452;padding:8px 10px;background:#fcf8ef;color:#69502d;font-size:12px;margin-top:8px;border-radius:0 6px 6px 0}.vtp .vtp-observation{padding:9px 10px;margin-top:8px;border-radius:8px;background:#eaf1e9;font-size:12px;color:#2f5440}.vtp .vtp-date{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px;font-size:12px}.vtp .vtp-date select{padding:7px;border:1px solid var(--line);border-radius:7px;background:#fff;color:var(--ink)}.vtp-link{display:inline-block;margin-top:7px;font-size:12px;font-weight:700;color:#235b3e;text-decoration:underline}\n.vtp .vtp-main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:center;margin-top:10px}.vtp .vtp-label{font-size:11px;color:var(--muted)}.vtp .vtp-big{font-size:clamp(24px,4vw,38px);font-weight:750;line-height:1.1;letter-spacing:-1px}.vtp .vtp-big small{font-size:11px;color:var(--muted);letter-spacing:0}.vtp .vtp-meter{display:flex;height:7px;overflow:hidden;background:#eadcc1;border-radius:5px;margin-top:6px}.vtp .vtp-meter i{background:#287451}.vtp .vtp-mini{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;border-top:1px solid var(--line);padding-top:8px;margin-top:10px}.vtp .vtp-mini>div{text-align:center}.vtp .vtp-mini>div+div{border-left:1px solid var(--line)}.vtp .vtp-mini strong{display:block;font-size:20px;letter-spacing:-.5px;white-space:nowrap}.vtp .vtp-mini small{display:block;font-size:10px;color:var(--muted)}.vtp .vtp-chart{display:block;width:100%;height:auto;max-height:240px;margin-top:7px}.vtp .vtp-legend{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:10px;color:var(--muted);margin-top:6px}.vtp .vtp-legend i{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:4px}.vtp .vtp-streets{display:grid;grid-template-columns:repeat(auto-fit,minmax(50px,1fr));gap:5px;margin-top:8px}.vtp .vtp-street{border:1px solid #e6d9bf;border-radius:6px;padding:6px 2px;background:#faf5e9;color:#725020;cursor:pointer;text-align:center}.vtp .vtp-street.vtp-pass{background:#e2f0e6;border-color:#c1d9c7;color:#205d3d}.vtp .vtp-street.vtp-neutral{background:#f2f5f2;border-color:var(--line);color:var(--ink)}.vtp .vtp-street.vtp-screen{box-shadow:inset 0 3px 0 #5188a2}.vtp .vtp-street[aria-pressed=true]{outline:2px solid #244e3b;outline-offset:1px}.vtp .vtp-street small{display:block;font-size:10px}.vtp .vtp-street strong{font-size:14px}.vtp .vtp-street-detail{margin-top:8px;background:#f4f8f3;border:1px solid var(--line);border-radius:8px;padding:8px;font-size:12px}.vtp .vtp-compare{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px}.vtp .vtp-compare>div{background:#f5f7f3;border:1px solid var(--line);padding:8px;border-radius:7px;font-size:11px}.vtp .vtp-compare strong{display:block;font-size:19px}\n@media(min-width:800px){.vtp{padding:16px;margin:13px}.vtp .vtp-surface{padding:16px}.vtp .vtp-hero{padding:17px 20px}.vtp .vtp-overview-head,.vtp .vtp-overview-row{padding-left:13px;padding-right:13px}.vtp .vtp-overview-name{font-size:14px}.vtp .vtp-hero .vtp-meta{grid-template-columns:repeat(auto-fit,minmax(110px,1fr))}.vtp .vtp-point{grid-template-columns:100px minmax(0,1fr) 55px}.vtp .vtp-streets{grid-template-columns:repeat(auto-fit,minmax(65px,1fr))}}\n@media(max-width:450px){.vtp{margin:5px;padding:6px;border-radius:12px}.vtp .vtp-surface{padding:9px}.vtp .vtp-hero{padding:12px}.vtp .vtp-overview-row,.vtp .vtp-overview-head{padding-left:4px;padding-right:4px;gap:2px}.vtp .vtp-overview-value{font-size:14px}.vtp .vtp-overview-name{font-size:10px}.vtp .vtp-overview-head{font-size:9px}.vtp .vtp-table{font-size:11px}.vtp .vtp-table th{font-size:10px}.vtp .vtp-meta{grid-template-columns:repeat(2,minmax(0,1fr))}}\n@media print{.vtp{background:white;border:0}.vtp .vtp-date{display:none}}\n\n/* V6 — views replace each other; no stacked accordions in ordinary titulation. */\n.vtp .vtp-datebar{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 2px;color:var(--muted);font-size:12px;font-weight:650}\n.vtp .vtp-datebar select,.vtp .vtp-evo-inspect select{border:1px solid #d2dfd5;background:white;color:#19392e;border-radius:7px;padding:7px 9px;font-size:12px;font-weight:650;min-width:0;max-width:100%}\n.vtp .vtp-navigation{display:flex;gap:3px;border-radius:9px;padding:3px;background:#dfe9e0;margin-bottom:8px}\n.vtp .vtp-navigation button{flex:1 1 0;min-width:0;white-space:nowrap;padding:9px 2px;border:0;border-radius:7px;background:transparent;color:#456253;font-size:11px;font-weight:700;line-height:1.3;box-shadow:none;cursor:pointer}\n.vtp .vtp-navigation button[aria-pressed=true]{background:white;color:#153f2c;box-shadow:0 1px 4px #133c2520}\n.vtp .vtp-view{margin-top:0;padding:12px}.vtp .vtp-graph-title{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid var(--line);padding-top:12px;margin-top:12px;font-size:14px}.vtp .vtp-graph-title span{font-size:10px;color:var(--muted)}\n.vtp .vtp-real-chart{display:block;width:100%;height:auto;max-height:270px;margin:4px 0 0;overflow:visible}\n.vtp .vtp-chart-key{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 16px;font-size:11px;color:var(--muted);margin:1px 0 6px}\n.vtp .vtp-chart-key span,.vtp .vtp-evo-values span{display:flex;align-items:center;gap:5px}.vtp .vtp-chart-key i{width:8px;height:8px;border-radius:50%;display:inline-block}\n.vtp .vtp-evo-inspect{background:#f5f8f5;border:1px solid var(--line);border-radius:9px;padding:9px;margin-top:10px}.vtp .vtp-evo-inspect label{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:11px;color:var(--muted)}\n.vtp .vtp-evo-values{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,100px),1fr));gap:8px;margin-top:8px}.vtp .vtp-evo-values>div{display:flex;flex-direction:column;gap:2px}.vtp .vtp-evo-values span{font-size:11px;color:var(--muted)}.vtp .vtp-evo-values b{font-size:20px;letter-spacing:-.4px}\n.vtp .vtp-color-tab[data-vtp-metric][aria-pressed=true]{background:#234b39;color:#fff;border-color:#234b39}.vtp .vtp-color-tab[data-vtp-metric]{flex:1;justify-content:center}\n.vtp .vtp-overview-head,.vtp .vtp-overview-row{grid-template-columns:minmax(0,1.25fr) repeat(3,minmax(0,1fr))}\n.vtp .vtp-overview-name{gap:4px}.vtp .vtp-overview-name span{font-size:inherit;overflow-wrap:anywhere}\n@media(max-width:450px){.vtp .vtp-view{padding:9px}.vtp .vtp-navigation button{font-size:10px}.vtp .vtp-overview-value{font-size:clamp(12px,3.2vw,15px)}.vtp .vtp-graph-title{font-size:13px}.vtp .vtp-hero .vtp-meta{grid-template-columns:repeat(2,minmax(0,1fr))}}\n@media(min-width:800px){.vtp .vtp-view{padding:17px}.vtp .vtp-real-chart{max-height:310px}.vtp .vtp-navigation button{font-size:13px}.vtp .vtp-overview-value{font-size:22px}}\n\n/* V7: synchronized date, simultaneous indicators, compact editorial analysis. */\n.vtp .vtp-hero{padding:12px 14px;border-radius:12px;background:linear-gradient(120deg,#12362d,#254f3c)}\n.vtp .vtp-hero .vtp-brand{font-size:9px;letter-spacing:1.5px}.vtp .vtp-hero h2{font-size:clamp(19px,3vw,29px);margin:6px 0 2px}.vtp .vtp-hero .vtp-meta{margin-top:8px;padding-top:7px;grid-template-columns:repeat(auto-fit,minmax(85px,1fr));gap:6px}.vtp .vtp-hero .vtp-meta span{font-size:10px}\n.vtp .vtp-datebar{padding:9px 2px;gap:9px}.vtp .vtp-datebar select{min-width:115px;padding:8px 10px;border-color:#cbd9ce}\n.vtp .vtp-navigation{background:transparent;border:0;border-bottom:1px solid #cfddd2;border-radius:0;gap:0;padding:0;margin:0 0 10px}.vtp .vtp-navigation button{border-radius:0!important;border:0!important;box-shadow:none!important;background:transparent!important;color:#4b6255!important;font-size:12px;font-weight:650;padding:10px 2px;white-space:nowrap}.vtp .vtp-navigation button[aria-pressed=true]{border-bottom:2px solid #245941!important;color:#184632!important;font-weight:750}\n.vtp .vtp-view{border-radius:12px;border:1px solid #dbe5dc;padding:14px;background:#fff}\n.vtp .vtp-evo-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}.vtp .vtp-evo-heading h3{font-size:18px;margin:3px 0 0;letter-spacing:-.4px}.vtp .vtp-evo-heading>span{white-space:nowrap;font-size:11px;color:#53695c}\n.vtp .vtp-evo-caption{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:10px 0 7px;padding:8px 0;border-bottom:1px solid #e3eae4;color:#425d4d;font-size:11px}.vtp .vtp-evo-caption b{white-space:nowrap;font-size:12px;color:#193e30}.vtp .vtp-evo-caption span{text-align:right}\n.vtp .vtp-shared-key{justify-content:flex-start;gap:7px 16px;margin:8px 0 2px;font-size:11px}\n.vtp .vtp-trend-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,238px),1fr));gap:0 16px;align-items:start}\n.vtp .vtp-trend{min-width:0;padding:10px 0 3px;border-bottom:1px solid #e1e9e2}.vtp .vtp-trend:last-child{border-bottom:0}\n.vtp .vtp-trend-head{display:flex;justify-content:space-between;align-items:center;gap:6px}.vtp .vtp-trend-head h4{font-size:14px;font-weight:750;letter-spacing:-.2px}.vtp .vtp-trend-head>span{font-size:10px;color:#52695e}\n.vtp .vtp-trend-numbers{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,86px),1fr));gap:6px 10px;margin-top:7px}\n.vtp .vtp-trend-number{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:2px 5px;min-width:0}\n.vtp .vtp-trend-number>span{grid-column:1/-1;display:flex;align-items:center;gap:4px;font-size:10px;color:#51695a;overflow-wrap:anywhere}.vtp .vtp-trend-number>span i{width:7px;height:7px;flex:0 0 7px;border-radius:50%}\n.vtp .vtp-trend-number>strong{font-size:clamp(17px,3vw,23px);font-weight:750;letter-spacing:-.5px;white-space:nowrap}.vtp .vtp-delta{font-size:10px;color:#4f675a;white-space:nowrap}\n.vtp .vtp-trend-chart{margin:2px 0 0;max-height:132px;width:100%;height:auto;display:block}\n@media(min-width:800px){.vtp .vtp-trend-grid{gap:14px}.vtp .vtp-trend{border:1px solid #dce6df;border-radius:10px;padding:12px}.vtp .vtp-trend:last-child{border-bottom:1px solid #dce6df}.vtp .vtp-trend-chart{max-height:180px}.vtp .vtp-navigation button{font-size:13px}}\n@media(max-width:450px){.vtp .vtp-view{padding:10px}.vtp .vtp-navigation button{font-size:10.5px}.vtp .vtp-evo-heading h3{font-size:16px}.vtp .vtp-trend-grid{grid-template-columns:1fr}.vtp .vtp-trend-number>strong{font-size:19px}.vtp .vtp-trend-numbers{gap:6px}.vtp .vtp-delta{font-size:9px}.vtp .vtp-evo-caption span{font-size:10px}.vtp .vtp-trend-chart{max-height:119px}}\n\n/* Guard against narrow embedded panels and global button rules. */\n.vtp .vtp-navigation{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}\n.vtp .vtp-navigation:has(button:nth-child(4)){grid-template-columns:repeat(2,minmax(0,1fr))}\n.vtp .vtp-navigation button{min-width:0!important;width:100%!important;max-width:100%!important;padding:9px 1px!important;white-space:normal!important;overflow-wrap:normal!important;word-break:normal!important;letter-spacing:0!important;line-height:1.3!important;text-align:center;justify-content:center}\n.vtp .vtp-color-tab{min-width:0!important;max-width:100%!important;white-space:normal!important}\n.vtp .vtp-trend-number{display:flex;flex-wrap:wrap;align-items:baseline;gap:3px 5px}.vtp .vtp-trend-number>span{flex:0 0 100%}.vtp .vtp-trend-number>strong{font-size:clamp(16px,3vw,23px)}\n@media(max-width:380px){.vtp .vtp-navigation button{font-size:10px!important}.vtp .vtp-trend-number>strong{font-size:17px}.vtp .vtp-evo-caption{flex-wrap:wrap;gap:3px}.vtp .vtp-evo-caption span{text-align:left}.vtp .vtp-overview-value{font-size:12px}}\n@media(min-width:800px){.vtp .vtp-navigation:has(button:nth-child(4)){grid-template-columns:repeat(4,minmax(0,1fr))}}\n\n/* V8 — one self-contained module, compact analytical cards, date chips */\n#selectedArea .premium-area-card>.area-information.vtp-module-order,.premium-area-card>.area-information.vtp-module-order{display:grid!important;grid-template-columns:minmax(0,1fr)!important;width:100%;gap:0}\n.premium-area-card .vtp-module-order>.area-column{grid-column:1/-1!important;border-right:0!important;border-bottom:1px solid #e2eae3;min-width:0!important}\n.premium-area-card .vtp-module-order>.reception-column{border-bottom:0}\n.premium-area-card .vtp-integrated>.vtp{margin:8px 0 0;padding:0;border:0;background:transparent;border-radius:0;width:100%;box-shadow:none}\n.vtp .vtp-hero{background:#f1f6f1!important;color:#1c4432!important;border:1px solid #e1e9e1;padding:12px 14px!important;border-radius:10px}\n.vtp .vtp-hero .vtp-brand{display:none}.vtp .vtp-hero h2{color:#1c4432!important;font-size:clamp(19px,3vw,25px);margin:0 0 2px!important}.vtp .vtp-hero p{color:#52695e!important}.vtp .vtp-hero .vtp-meta{border-color:#dce7df;color:#52695e;display:flex;flex-wrap:wrap;gap:8px 24px}.vtp .vtp-hero .vtp-meta b{color:#1c4432!important}\n.vtp .vtp-datebar{display:block;padding:10px 0 7px}.vtp .vtp-date-label{display:block;font-size:11px;font-weight:700;color:#52695e;margin-bottom:6px}\n.vtp .vtp-dates{display:flex;gap:6px;overflow-x:auto;scrollbar-width:thin;padding:2px 1px 5px;max-width:100%}\n.vtp .vtp-dates button{flex:0 0 auto;min-width:0!important;width:auto!important;max-width:none!important;padding:8px 10px!important;border:1px solid #d8e3db!important;border-radius:8px!important;background:#fff!important;color:#345044!important;-webkit-text-fill-color:#345044!important;font-size:11px!important;font-weight:650;white-space:nowrap!important;box-shadow:none!important}\n.vtp .vtp-dates button[aria-pressed=true]{background:#234f3b!important;border-color:#234f3b!important;color:#fff!important;-webkit-text-fill-color:#fff!important}\n.vtp .vtp-navigation{grid-template-columns:repeat(2,minmax(0,1fr))!important}.vtp .vtp-navigation:has(button:nth-child(3)){grid-template-columns:repeat(3,minmax(0,1fr))!important}.vtp .vtp-navigation button[aria-pressed=true]{-webkit-text-fill-color:#184632!important}\n.vtp .vtp-view{padding:12px!important;box-shadow:none;background:white}.vtp .vtp-summary-heading h3{font-size:16px}.vtp .vtp-compare-label{font-size:11px;color:#52695e;margin:-3px 0 9px}\n.vtp .vtp-fruit-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:9px}\n.vtp .vtp-fruit-card{border:1px solid #e1e8e1;border-radius:10px;background:#fff;overflow:hidden;min-width:0}\n.vtp .vtp-fruit-head{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 10px;background:var(--tint);color:#203c30}\n.vtp .vtp-fruit-head>span{display:flex;gap:6px;align-items:center;min-width:0;font-size:13px}.vtp .vtp-fruit-head>small{font-size:10px;color:#465c50;white-space:nowrap}\n.vtp .vtp-fruit-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch}\n.vtp .vtp-fruit-metric{padding:10px 5px 5px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px;min-width:0}.vtp .vtp-fruit-metric+.vtp-fruit-metric{border-left:1px solid #e7ede7}\n.vtp .vtp-fruit-label{font-size:11px;color:#52695e;font-weight:650;white-space:nowrap}.vtp .vtp-fruit-label small{font-size:9px}\n.vtp .vtp-fruit-metric>strong{font-size:clamp(17px,2.5vw,26px);font-weight:750;letter-spacing:-.5px;line-height:1.2;white-space:nowrap;color:#193c2f}\n.vtp .vtp-before{font-size:10px;color:#65786e;line-height:1.3;white-space:normal}.vtp .vtp-change{font-size:11px;font-weight:700;color:#405e4e;white-space:nowrap}\n.vtp .vtp-spark{display:block;width:100%;height:auto;max-width:88px;max-height:30px;margin:2px auto 0}\n.vtp .vtp-observation{margin-top:10px;padding:9px 10px;background:#edf4ed;border-radius:7px}\n@media(max-width:450px){.premium-area-card .vtp-module-order>.area-column{padding:10px!important}.vtp .vtp-view{padding:8px!important}.vtp .vtp-fruit-metric{padding:8px 3px 5px}.vtp .vtp-fruit-metric>strong{font-size:17px}.vtp .vtp-fruit-label{font-size:10px}.vtp .vtp-before{font-size:9px}.vtp .vtp-change{font-size:10px}.vtp .vtp-fruit-grid{grid-template-columns:minmax(0,1fr)}}\n";
install();
})();
/* VITRA_TITULACAO_PREMIUM_END */

/* VITRA — leitura contínua por toque, mouse e teclado; dados e escalas intactos. */
(()=>{
 "use strict";
 const selector=".vtp svg.vtp-real-chart,.vtp svg.vtp-chart";
 const points=svg=>Array.from(svg.querySelectorAll("[data-vtp-point]"));
 const chart=target=>target?.closest?.(selector);
 const style=document.createElement("style");
 style.id="vitra-titulacao-interacao";
 style.textContent=`
 .vtp .vtp-history-intro{font-size:11px;color:#52695e;margin:0 0 10px}
 .vtp svg.vtp-real-chart,.vtp svg.vtp-chart{cursor:crosshair;touch-action:pan-y pinch-zoom;user-select:none;-webkit-user-select:none;background:linear-gradient(180deg,#f5faf6,#fff);border:1px solid #e0e9e2;border-radius:13px;box-sizing:border-box;overflow:hidden;max-width:100%}
 .vtp .vtp-evolution-metric .vtp-real-chart{max-height:300px}
 .vtp .vtp-graph-title b{color:#19392e}
 .vtp [data-vtp-point]{cursor:pointer;transition:stroke-width .12s}
 .vtp [data-vtp-point][aria-pressed=true],.vtp [data-vtp-point]:focus-visible{stroke:#19392e;stroke-width:2.4;outline:none}
 .vtp .vtp-crosshair{stroke:#6c8577;stroke-width:1.2;stroke-dasharray:4 3;pointer-events:none}
 .vtp .vtp-point-selection{display:grid;align-content:start;gap:4px;margin:5px 0 8px;padding:8px 10px;border:1px solid #d6e5dc;border-radius:10px;background:#f1f7f2;color:#19392e;font-size:12px;line-height:1.4;min-width:0;min-height:calc(38px + var(--vtp-max-series,1)*23px)}
 .vtp .vtp-point-selection-title{display:block;font-size:11px;line-height:1.35;color:#52695e;font-weight:650;overflow-wrap:anywhere}
 .vtp .vtp-point-selection>div{display:grid;grid-template-columns:minmax(0,1fr) max-content;align-items:center;gap:8px;min-width:0;min-height:19px}
 .vtp .vtp-point-name{display:flex;align-items:center;gap:6px;min-width:0;overflow-wrap:anywhere;font-size:12px;font-weight:600}
 .vtp .vtp-point-name:before{content:"";flex:0 0 8px;width:8px;height:8px;border-radius:50%;background:var(--point-color,#527764)}
 .vtp .vtp-point-value{white-space:nowrap;word-break:normal;overflow-wrap:normal;font-size:13px;font-weight:750;font-variant-numeric:tabular-nums;text-align:right}
 .vtp .vtp-point-selection[hidden]{display:none}
 @media(max-width:370px){.vtp .vtp-point-selection{padding:7px 8px}.vtp .vtp-point-name{font-size:11px}.vtp .vtp-point-value{font-size:12px}}
 /* Desktop: preserve mobile stacking, use actual available width without zoom. */
 @media(min-width:1051px){
  .vitra-main{padding:18px 22px 22px!important;max-width:1680px!important;margin-inline:auto!important}
  .vitra-main .vitra-hero{min-height:128px!important;padding:20px 25px!important;border-radius:16px!important}
  .vitra-main .vitra-hero h1{font-size:clamp(24px,2.1vw,34px)!important;line-height:1.2}
  .vitra-main .vitra-kpis{gap:8px!important}
  .vitra-main .vitra-kpi{min-height:72px!important;padding:10px 12px!important}
  .vitra-main .vitra-kpi strong{font-size:23px!important}
  #panel .workspace-title{margin-bottom:10px!important}
  #panel #selectedArea>.premium-area-card>.area-identity{grid-template-columns:90px minmax(0,1fr) minmax(0,1fr)!important;padding:12px 16px!important;gap:10px 16px!important}
  #panel #selectedArea>.premium-area-card>.area-identity>.area-photo.variety-photo{width:90px!important;height:90px!important}
  #panel #selectedArea>.premium-area-card>.area-information>.area-column{padding:12px!important}
  #panel .premium-area-card .area-column>h3{min-height:34px!important;margin-bottom:9px!important;border-radius:8px!important}
  #panel .premium-area-card .field-quality-stat{padding:8px 5px!important}
  #panel .premium-area-card .field-quality-stat strong{font-size:20px!important}
  #panel .premium-area-card .exportbox{padding:9px 10px!important;margin:8px 0!important}
  #panel .premium-area-card .campodanos{padding:9px 10px!important;margin-top:8px!important}
  #panel .premium-area-card .area-doc-links .pdfbtn{min-height:34px!important;padding:7px 9px!important}
  #panel .vtp .vtp-overview-value{font-size:17px!important}
  #panel .vtp .vtp-evolution-values strong{font-size:18px!important}
  #panel .vtp .vtp-evolution-metric .vtp-real-chart{max-height:225px!important}
  #panel .vtp .vtp-chart,#panel .vtp .vtp-real-chart{max-height:250px!important}
 }
 @media(min-width:901px){
  #panel #selectedArea>.premium-area-card>.area-information{grid-template-columns:minmax(0,1fr)!important;grid-template-areas:"field" "tit" "reception";grid-template-rows:auto auto auto;align-items:start!important}
  #panel #selectedArea>.premium-area-card>.area-information>.field-column{grid-area:field!important;grid-column:1!important}
  #panel #selectedArea>.premium-area-card>.area-information>.tit-column{grid-area:tit!important;grid-column:1!important}
  #panel #selectedArea>.premium-area-card>.area-information>.reception-column{grid-area:reception!important;grid-column:1!important}
  #panel .premium-area-card .area-doc-links .pdfbtn{flex:1 1 135px;max-width:100%}
 }
 @media(min-width:1600px){
  #panel .vtp [data-vtp-view-panel="evolution"]:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px;align-items:start}
  #panel .vtp [data-vtp-view-panel="evolution"]>.vtp-summary-heading,#panel .vtp [data-vtp-view-panel="evolution"]>.vtp-history-intro,#panel .vtp [data-vtp-view-panel="evolution"]>.vtp-period,#panel .vtp [data-vtp-view-panel="evolution"]>.vtp-method{grid-column:1/-1}
 }
 .vtp .vtp-graph-hint{display:block;margin:4px 0 8px;text-align:center;font-size:10px;color:#52695e;line-height:1.3}
 #panel:has(>.vf-pilot-banner) .vtp svg[data-pilot-chart]{cursor:grab;background:linear-gradient(180deg,#fcfdfb,#f6faf7);border-color:#e0e8e2;touch-action:pan-y pinch-zoom;max-height:none!important;width:100%;height:auto;padding:4px;box-sizing:border-box}
 #panel:has(>.vf-pilot-banner) .vtp svg[data-pilot-chart] [data-vtp-point]{cursor:grab}
 #panel:has(>.vf-pilot-banner) .vtp svg.vtp-pilot-dragging,#panel:has(>.vf-pilot-banner) .vtp svg.vtp-pilot-dragging [data-vtp-point]{cursor:grabbing}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-plot{position:relative;display:flow-root;min-width:0;max-width:100%}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-readout{position:absolute;top:8px;right:8px;z-index:2;width:max-content;max-width:min(60%,240px);box-sizing:border-box;background:#fff;border:1px solid #d5e1d7;border-radius:9px;box-shadow:0 3px 13px #19392e20;min-width:0;min-height:0;margin:0;padding:6px 8px;gap:2px;font-size:11px;line-height:1.25;pointer-events:none}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-readout[data-side="left"]{right:auto;left:8px}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-readout[hidden]{display:none!important}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-readout .vtp-point-selection-title{font-size:10px;line-height:1.2;color:#52695e;font-weight:650}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-readout>div{gap:5px;min-height:16px}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-readout .vtp-point-name{font-size:10px;gap:4px;line-height:1.2}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-readout .vtp-point-name:before{width:6px;height:6px;flex-basis:6px}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-readout .vtp-point-value{font-size:11px;line-height:1.2}
 @media(max-width:370px){#panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-readout{top:5px;right:5px;max-width:min(64%,215px);padding:5px 6px}#panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-readout[data-side="left"]{left:5px;right:auto}}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-graph-hint[hidden]{display:none!important}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-draw .vtp-pilot-curve{animation:vtp-pilot-trace 1.55s cubic-bezier(.32,.28,.35,1) both}
 #panel:has(>.vf-pilot-banner) .vtp .vtp-pilot-draw [data-vtp-point]{animation:vtp-pilot-dot .38s 1.04s ease both}
 @keyframes vtp-pilot-trace{from{stroke-dasharray:1;stroke-dashoffset:1}to{stroke-dasharray:1;stroke-dashoffset:0}}
 @keyframes vtp-pilot-dot{from{opacity:0}to{opacity:1}}
 @media(prefers-reduced-motion:reduce){#panel .vtp .vtp-pilot-draw *{animation:none!important}}
 @media(min-width:1051px){#panel:has(>.vf-pilot-banner) .vtp svg[data-pilot-chart]{max-height:310px!important}}
 
 `;
 document.head.appendChild(style);
 const ns="http://www.w3.org/2000/svg";
 let gesture=null,touchGesture=null,suppressClick=null,pilotGesture=null,pilotObserver=null;
 const isPilot=svg=>!!svg?.closest("#panel")&&window.VITRA_FIELD_PILOT_ACTIVE?.()===true&&!!document.querySelector("#panel>.vf-pilot-banner");
 function hidePilotReadout(box){
  box.hidden=true;box.replaceChildren();delete box.dataset.x;delete box.dataset.side;
 }
 function initPilotChart(svg){
  if(svg.dataset.pilotChart)return;
  svg.dataset.pilotChart="1";svg.setAttribute("aria-description","Arraste horizontalmente para consultar. Use as setas e Enter pelo teclado.");
  if(svg.classList.contains("vtp-real-chart")){const hint=svg.parentElement.querySelector(".vtp-graph-hint");if(hint)hint.hidden=true;}
  // A caixa consultada fica em cima do gráfico: quando oculta não ocupa espaço e nada muda de tamanho ao arrastar.
  const wrap=document.createElement("div");wrap.className="vtp-pilot-plot";
  const box=document.createElement("div");box.className="vtp-point-selection vtp-pilot-readout";box.setAttribute("role","status");box.setAttribute("aria-live","polite");
  hidePilotReadout(box);svg.before(wrap);wrap.append(svg,box);
  if(pilotObserver)pilotObserver.observe(svg);
 }
 window.VITRA_FIELD_PILOT_REFINE_CHARTS=()=>{
  pilotObserver?.disconnect();pilotObserver=null;pilotGesture=null;
  if(!window.VITRA_FIELD_PILOT_ACTIVE?.())return;
  if("IntersectionObserver" in window&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
   pilotObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){const svg=entry.target;svg.classList.add("vtp-pilot-draw");pilotObserver?.unobserve(svg);}}},{threshold:.18});
  }
  document.querySelectorAll("#panel "+selector.split(",").join(",#panel ")).forEach(initPilotChart);
 };
 // Selection requires deliberate horizontal movement, never hover, tap or vertical scrolling.
 document.addEventListener("pointerdown",ev=>{
  const svg=chart(ev.target);
  // Qualquer novo gesto dispensa a consulta anterior; só o arraste horizontal seleciona novamente.
  if(window.VITRA_FIELD_PILOT_ACTIVE?.())for(const box of document.querySelectorAll("#panel .vtp-pilot-readout:not([hidden])")){const old=box.previousElementSibling;if(old&&isPilot(old))clear(old);}
  if(!isPilot(svg))return;
  if(!ev.isPrimary||ev.button!==0){pilotGesture=null;return;}
  pilotGesture={id:ev.pointerId,svg,x:ev.clientX,y:ev.clientY,drag:false,vertical:false};
  if(ev.pointerType==="mouse")ev.preventDefault();
 });
 document.addEventListener("pointermove",ev=>{
  const g=pilotGesture;if(!g||g.id!==ev.pointerId)return;
  if(!isPilot(g.svg)||!g.svg.isConnected||(ev.pointerType==="mouse"&&!(ev.buttons&1))){pilotGesture=null;return;}
  const dx=Math.abs(ev.clientX-g.x),dy=Math.abs(ev.clientY-g.y);
  if(!g.drag&&!g.vertical){
   if(dy>=9&&dy>=dx)g.vertical=true;
   else if(dx>=10&&dx>dy*1.35){g.drag=true;try{g.svg.setPointerCapture(ev.pointerId)}catch{}g.svg.classList.add("vtp-pilot-dragging");}
  }
  if(g.drag){if(ev.cancelable)ev.preventDefault();select(g.svg,ev);}
 },{passive:false});
 function endPilot(ev){
  const g=pilotGesture;if(!g||g.id!==ev.pointerId)return;
  // Transferring implicit touch capture from a child to the SVG emits a
  // bubbling lostpointercapture for that child; this is not the end of the drag.
  if(ev.type==="lostpointercapture"&&ev.target!==g.svg)return;
  pilotGesture=null;g.svg.classList.remove("vtp-pilot-dragging");
  if(g.drag&&ev.type==="pointerup"&&isPilot(g.svg))select(g.svg,ev);
  else if(ev.type==="pointercancel"&&isPilot(g.svg))clear(g.svg);
  try{if(g.svg.hasPointerCapture(ev.pointerId))g.svg.releasePointerCapture(ev.pointerId)}catch{}
 }
 for(const event of ["pointerup","pointercancel","lostpointercapture"])document.addEventListener(event,endPilot);
 window.addEventListener("blur",()=>{pilotGesture?.svg.classList.remove("vtp-pilot-dragging");pilotGesture=null;for(const box of document.querySelectorAll("#panel .vtp-pilot-readout:not([hidden])")){const old=box.previousElementSibling;if(old&&isPilot(old))clear(old);}});
 
 function show(svg,point){
  const all=points(svg),x=point.getAttribute("cx"),group=all.filter(p=>p.getAttribute("cx")===x);
  if(!group.length)return;
  let box=svg.nextElementSibling;
  if(!box?.classList.contains("vtp-point-selection")){
   box=document.createElement("div");box.className="vtp-point-selection";box.setAttribute("role","status");box.setAttribute("aria-live","polite");svg.after(box);
  }
  if(!box.hidden&&box.dataset.x===x)return;
  all.forEach(p=>p.setAttribute("aria-pressed",String(group.includes(p))));
  let cursor=svg.querySelector(".vtp-crosshair");
  if(!cursor){cursor=document.createElementNS(ns,"line");cursor.setAttribute("class","vtp-crosshair");cursor.setAttribute("aria-hidden","true");svg.insertBefore(cursor,all[0]);}
  cursor.setAttribute("x1",x);cursor.setAttribute("x2",x);cursor.setAttribute("y1",svg.classList.contains("vtp-chart")?"36":"33");cursor.setAttribute("y2",svg.classList.contains("vtp-chart")?"181":"146");
  cursor.removeAttribute("visibility");
  const describe=p=>{
   const label=p.dataset.vtpPoint,parts=label.split(" · "),last=parts.pop()||label;
   const colon=last.indexOf(": "),metric=colon<0?"":last.slice(0,colon),value=colon<0?last:last.slice(colon+2);
   if(svg.classList.contains("vtp-chart"))return {label,context:parts.shift()||"",name:parts.join(" · ")||metric,value,metric};
   return {label,name:parts.shift()||metric,context:parts.join(" · ").replace(/^Rua \/ intervalo /,"Ruas "),metric,value};
  };
  const data=group.map(describe),title=document.createElement("span");
  title.className="vtp-point-selection-title";title.textContent=[data[0].context,data[0].metric].filter(Boolean).join(" · ");
  const counts=new Map();all.forEach(p=>{const k=p.getAttribute("cx");counts.set(k,(counts.get(k)||0)+1)});
  box.style.setProperty("--vtp-max-series",String(Math.max(...counts.values())));
  box.replaceChildren(title,...data.map((d,i)=>{const line=document.createElement("div"),name=document.createElement("span"),value=document.createElement("strong");
   line.dataset.vtpSelectionLabel=d.label;line.setAttribute("aria-label",d.label);line.style.setProperty("--point-color",group[i].getAttribute("fill")||"#527764");
   name.className="vtp-point-name";name.textContent=d.name;value.className="vtp-point-value";value.textContent=d.value.replace(/ (°Bx)$/,"\u00a0$1");line.append(name,value);return line;
  }));
  if(isPilot(svg)){
   for(const other of document.querySelectorAll("#panel .vtp-pilot-readout:not([hidden])")){if(other!==box&&isPilot(other.previousElementSibling))clear(other.previousElementSibling);}
   const vb=svg.viewBox.baseVal;box.dataset.side=Number(x)>vb.x+vb.width/2?"left":"right";
  }
  box.dataset.x=x;box.hidden=false;
 }
 function clear(svg){
  points(svg).forEach(p=>p.setAttribute("aria-pressed","false"));
  svg.querySelector(".vtp-crosshair")?.setAttribute("visibility","hidden");
  const box=svg.nextElementSibling;
  if(box?.classList.contains("vtp-point-selection")){if(isPilot(svg))hidePilotReadout(box);else{box.hidden=true;delete box.dataset.x}}
 }
 function nearest(svg,ev){
  const matrix=svg.getScreenCTM();if(!matrix)return null;
  const pos=svg.createSVGPoint();pos.x=ev.clientX;pos.y=ev.clientY;
  let local;try{local=pos.matrixTransform(matrix.inverse())}catch{return null}
  const all=points(svg);if(!all.length)return null;
  return all.reduce((a,b)=>Math.abs(Number(b.getAttribute("cx"))-local.x)<Math.abs(Number(a.getAttribute("cx"))-local.x)?b:a);
 }
 function select(svg,ev){if(!svg?.isConnected)return;const p=nearest(svg,ev);if(p)show(svg,p)}
 document.addEventListener("pointerdown",ev=>{
  if(ev.pointerType==="touch"||!ev.isPrimary||ev.button!==0)return;
  suppressClick=null;
  const svg=chart(ev.target);if(!svg||isPilot(svg))return;
  gesture={id:ev.pointerId,svg,x:ev.clientX,y:ev.clientY,drag:false};
  if(ev.pointerType==="mouse")select(svg,ev);
 });
 document.addEventListener("pointermove",ev=>{
  if(ev.pointerType==="touch"||isPilot(chart(ev.target))||isPilot(gesture?.svg))return;
  if(ev.pointerType==="mouse"){
   const g=gesture?.id===ev.pointerId?gesture:null;
   if(g&&Math.abs(ev.clientX-g.x)>=6)g.drag=true;
   select(g?.svg||chart(ev.target),ev);return;
  }
  if(gesture?.id===ev.pointerId){
   const g=gesture;if(!g.svg.isConnected){gesture=null;return}
   const dx=Math.abs(ev.clientX-g.x),dy=Math.abs(ev.clientY-g.y);
   if(!g.drag&&dx>=6&&dx>=dy)g.drag=true;
   if(g.drag)select(g.svg,ev);
   return;
  }
 });
 document.addEventListener("pointerup",ev=>{
  if(ev.pointerType==="touch"||gesture?.id!==ev.pointerId)return;
  const g=gesture;gesture=null;
  if(g.drag||Math.hypot(ev.clientX-g.x,ev.clientY-g.y)<12){select(g.svg,ev);suppressClick=g.svg;}
 });
 document.addEventListener("pointercancel",ev=>{if(gesture?.id===ev.pointerId)gesture=null});
 document.addEventListener("touchstart",ev=>{
  touchGesture=null;suppressClick=null;
  const svg=chart(ev.target);if(!svg||isPilot(svg)||ev.touches.length!==1)return;
  const t=ev.changedTouches[0];touchGesture={id:t.identifier,svg,x:t.clientX,y:t.clientY,drag:false,vertical:false};
 },{passive:true});
 document.addEventListener("touchmove",ev=>{
  const g=touchGesture;if(!g||!g.svg.isConnected||ev.touches.length!==1){touchGesture=null;return;}
  const t=Array.from(ev.changedTouches).find(t=>t.identifier===g.id);if(!t)return;
  const dx=Math.abs(t.clientX-g.x),dy=Math.abs(t.clientY-g.y);
  if(!g.drag&&!g.vertical){if(dx>=6&&dx>=dy)g.drag=true;else if(dy>=9&&dy>dx)g.vertical=true;}
  if(g.drag){if(ev.cancelable)ev.preventDefault();select(g.svg,t);}
 },{passive:false});
 document.addEventListener("touchend",ev=>{
  const g=touchGesture;if(!g)return;const t=Array.from(ev.changedTouches).find(t=>t.identifier===g.id);if(!t)return;
  touchGesture=null;
  if(g.drag||(!g.vertical&&Math.hypot(t.clientX-g.x,t.clientY-g.y)<12)){select(g.svg,t);suppressClick=g.svg;if(ev.cancelable)ev.preventDefault();}
 },{passive:false});
 document.addEventListener("touchcancel",()=>{touchGesture=null},{passive:true});
 document.addEventListener("click",ev=>{const svg=chart(ev.target);if(!svg||isPilot(svg))return;if(suppressClick===svg){suppressClick=null;return}select(svg,ev)});
 document.addEventListener("focusin",ev=>{const svg=chart(ev.target);if(!gesture?.drag&&svg&&!isPilot(svg)&&ev.target.hasAttribute("data-vtp-point"))show(svg,ev.target)});
 document.addEventListener("keydown",ev=>{
  const svg=chart(ev.target);if(!svg)return;
  if(ev.key==="Escape"){clear(svg);return}
  const p=ev.target.closest?.("[data-vtp-point]");if(!p)return;
  if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();show(svg,p)}
  if(ev.key==="ArrowLeft"||ev.key==="ArrowRight"){
   ev.preventDefault();const all=points(svg),x=Number(p.getAttribute("cx"));
   const ordered=[...new Set(all.map(a=>Number(a.getAttribute("cx"))))].sort((a,b)=>a-b);
   const next=ordered[ordered.indexOf(x)+(ev.key==="ArrowLeft"?-1:1)];
   const target=all.find(a=>Number(a.getAttribute("cx"))===next);
   if(target){show(svg,target);target.focus()}
  }
 });
})();
