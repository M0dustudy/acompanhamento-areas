/* VITRA: movimentos administrativos de colheita, com registro no servidor. */
(()=>{
"use strict";
const CFG=window.VITRA_ACCESS_CONFIG||{},API=String(CFG.url||"")+"/functions/v1/vitra-areas",CACHE="vitra_area_events_v1";
let role=null,busy=false,localOnly=false,refreshing=null,retryTimer=null,retryDelay=5000,epoch=0,delegated=false;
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
   const count=String(areas.length);
   document.querySelectorAll('#vitraKpis .vitra-kpi[data-section="'+key+'"] strong').forEach(el=>{
     if(el.textContent!==count)el.textContent=count;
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
 if(refreshing)return refreshing;
 cancelRetry();const generation=epoch;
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
  }catch(e){if(generation===epoch){console.warn("VITRA: consulta local preservada; nova tentativa de sincronização",e.message);retry()}return false}
 })().finally(()=>{refreshing=null});
 return refreshing;
}
function remove(){q("#va-area-admin-card")?.remove();q("#va-area-modal")?.remove()}
function showAdmin(){window.VITRA_IS_MASTER=role==="master";}
// A autorização delegada vem do servidor autenticado, sem mudar o papel do usuário.
function canChange(){return !localOnly&&navigator.onLine&&(role==="master"||delegated);}
function syncAreaButtons(){
 const allowed=role!==null&&role!=="master"&&delegated&&canChange();
 if(!allowed){document.querySelectorAll("[data-vitra-delegated]").forEach(el=>el.remove());if(role!=="master")q("#va-area-modal")?.remove();return;}
 for(const card of document.querySelectorAll("#panel .premium-area-card[id^=area-]")){
  const code=card.id.slice(5),state=groupOf(code),identity=q(".area-identity-text",card);
  if(!identity||!/^\\d{3}[AB]$/.test(code)||!A[code]||!["acomp","colh","pausa"].includes(state))continue;
  if(identity.querySelector(".va-area-manage"))continue;
  const btn=document.createElement("button");btn.type="button";btn.className="va-area-manage";btn.dataset.vitraArea=code;btn.dataset.vitraDelegated="true";btn.setAttribute("aria-label","Alterar situação da área "+code);btn.textContent="Alterar situação";identity.appendChild(btn);
 }
}
const panel=q("#panel");if(panel)new MutationObserver(syncAreaButtons).observe(panel,{childList:true,subtree:true});
function openModal(areaCode){
 if(!canChange()||!/^\d{3}[AB]$/.test(String(areaCode||""))||!A[areaCode])return;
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
   event.preventDefault();if(busy||!date.value||!canChange())return;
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
const fmt=(v,k=2)=>Number.isFinite(v)?(Math.round((v+Number.EPSILON)*10**k)/10**k).toLocaleString("pt-BR",{minimumFractionDigits:k,maximumFractionDigits:k}):"—";
const raw=v=>v==null||v===""?"—":String(v).replace(".",",");
const norm=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const tone=v=>/verde|branca/.test(norm(v))?"green":/rosad/.test(norm(v))?"rose":/vermelh|cafe/.test(norm(v))?"red":/negr|pret/.test(norm(v))?"dark":/madur|ambar|amarel/.test(norm(v))?"gold":"neutral";
const stats=a=>{const v=a.filter(Number.isFinite);return v.length?{mean:v.reduce((s,x)=>s+x,0)/v.length,min:Math.min(...v),max:Math.max(...v),range:Math.max(...v)-Math.min(...v)}:{mean:null,min:null,max:null,range:null}};
const note=v=>v?'<div class="vtp-note">'+e(v)+'</div>':"";
const metric=(label,value)=>'<div><small>'+e(label)+'</small><strong>'+e(value)+'</strong></div>';
const id=(a,d)=>ruaDetalheId(a,d), dateLabel=d=>dataCompletaChip(d);
function lab(d){
 const rows=d.rows,groups=new Map();
 rows.forEach((r,i)=>{const k=String(r[1]??"").trim()||"Sem coloração informada";if(!groups.has(k))groups.set(k,[]);groups.get(k).push({r,i})});
 const info=[...groups].map(([k,items])=>({k,items,t:tone(k),s:[2,3,4].map(i=>stats(items.map(x=>n(x.r[i]))))}));
 const config=[{name:"Brix",unit:"°Bx",min:20,step:5},{name:"Acidez",unit:"",min:1,step:.25},{name:"Ratio",unit:"",min:50,step:10}];
 const upper=config.map((c,i)=>Math.max(c.min,Math.ceil(Math.max(0,...info.map(g=>g.s[i].mean??0))/c.step)*c.step));
 const brixUpper=Math.max(20,Math.ceil(Math.max(0,...rows.map(r=>n(r[2])??0))/5)*5);
 const extrema=(s,label)=>'<div><span>'+label+'</span><strong>'+fmt(s)+'</strong></div>';
 const colors=info.map(g=>'<span class="vtp-'+g.t+'"><i class="vtp-color" aria-hidden="true"></i>'+e(g.k)+'</span>').join("");
 const charts=config.map((c,i)=>'<section class="vtp-metric-chart"><header><h4>'+c.name+(i===1?' média':' médio')+'</h4><small>'+(c.unit||"")+'</small></header><div class="vtp-comparison-bars">'+info.map(g=>{const value=g.s[i].mean;return '<div class="vtp-cbar vtp-'+g.t+'"><div class="vtp-cbar-label"><span>'+e(g.k)+'</span><strong>'+fmt(value)+'</strong></div><div class="vtp-cbar-track"><i style="width:'+(value===null?0:Math.max(0,Math.min(100,value/upper[i]*100)))+'%"></i></div></div>'}).join("")+'</div><div class="vtp-axis"><span>0</span><span>'+fmt(upper[i],i===1?2:0)+'</span></div></section>').join("");
 const groupsHtml=info.map(g=>{
  const [b,a,r]=g.s;
  const table='<table class="vtp-table"><thead><tr><th scope="col">Rua / ponto</th><th scope="col">Brix</th><th scope="col">Acidez</th><th scope="col">Ratio</th></tr></thead><tbody>'+g.items.map(({r:x,i})=>'<tr data-vtp-lab-row="'+i+'"><td>'+e(d.ruasIdentificacaoPendente?.includes(i)?"Identificação pendente (original: "+x[0]+")":x[0])+(d.coberturas?.[x[0]]?'<small>'+e(d.coberturas[x[0]])+'</small>':"")+'</td><td><b>'+e(raw(x[2]))+'</b></td><td>'+e(raw(x[3]))+'</td><td>'+e(raw(x[4]))+'</td></tr>').join("")+'</tbody></table>';
  const pointGraph='<div class="vtp-point-graph" aria-label="Brix por intervalo de ruas">'+g.items.map(({r:x,i})=>{const v=n(x[2]);return '<div class="vtp-point"><span>'+e(d.ruasIdentificacaoPendente?.includes(i)?"Pendente":x[0])+'</span><div class="vtp-point-track"><i style="width:'+(v===null?0:Math.max(0,Math.min(100,v/brixUpper*100)))+'%"></i></div><b>'+e(raw(x[2]))+'</b></div>'}).join("")+'</div>';
  return '<section class="vtp-group vtp-'+g.t+'"><header class="vtp-group-head"><div class="vtp-group-title"><i class="vtp-color" aria-hidden="true"></i><div><h4>'+e(g.k)+'</h4>'+(d.produtoresPorCondicao?.[g.k]?'<small>'+e(d.produtoresPorCondicao[g.k])+'</small>':"")+'</div></div><small>'+g.items.length+' '+(g.items.length===1?"leitura":"leituras")+'</small></header><div class="vtp-group-subhead"><h4>Variação do Brix</h4><span>°Bx</span></div><div class="vtp-extrema">'+extrema(b.min,"Mínimo")+extrema(b.max,"Máximo")+extrema(b.range,"Amplitude")+'</div><div class="vtp-group-subhead vtp-distribution"><h4>Brix por intervalo de ruas</h4><span>0–'+brixUpper+' °Bx</span></div>'+pointGraph+'<div class="vtp-group-subhead vtp-measurements"><h4>Resultados originais</h4></div>'+table+'</section>';
 }).join("");
 return '<section class="vtp-surface vtp-lab-summary"><div class="vtp-summary-heading"><div><div class="vtp-kicker">Titulação laboratorial</div><h3>Comparativo de maturação</h3><p>'+rows.length+' medições · médias simples por leitura'+(d.tipoAmostragem==="ruas_em_colheita"?" · ruas em colheita":"")+'</p></div><div class="vtp-color-key">'+colors+'</div></div><div class="vtp-metric-grid">'+charts+'</div></section><div class="vtp-detail-heading"><div><div class="vtp-kicker">Análise por coloração</div><h3>Distribuição e medições</h3></div><span>'+rows.length+' leituras</span></div><div class="vtp-groups">'+groupsHtml+'</div>';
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
 chart+='<polyline points="'+rows.map((x,i)=>X(i)+","+Y(x.v)).join(" ")+'" fill="none" stroke="#aebeb2" stroke-width="1.4"/>'+rows.map((x,i)=>'<circle cx="'+X(i)+'" cy="'+Y(x.v)+'" r="'+(x.v===st.min||x.v===st.max?4:3)+'" fill="'+(ref!==null&&x.v>=ref?"#287451":col(x.r[1]))+'" stroke="white" stroke-width=".6"><title>Rua '+e(x.r[0])+' · '+fmt(x.v)+' °Brix</title></circle>'+((i===0||i===rows.length-1||i%Math.max(1,Math.ceil(rows.length/6))===0)?'<text x="'+X(i)+'" y="199" text-anchor="middle" font-size="10" fill="#52695d">'+e(x.r[0])+'</text>':"")).join("");
 const compare=cover.size>1?'<section class="vtp-surface"><div class="vtp-kicker">Avaliação específica de cobertura</div><h3>Comparação por cobertura</h3><div class="vtp-compare">'+[...cover].map(([k,a])=>{const s=stats(a.map(x=>x.v));return '<div style="border-top:3px solid '+col(k)+'"><b>'+e(k)+' · '+a.length+' ruas</b><strong>'+fmt(s.mean)+' °Bx</strong>Amplitude: <b>'+fmt(s.range)+'</b> °Bx<br>Mín. '+fmt(s.min)+' · Máx. '+fmt(s.max)+(ref!==null?'<br>'+a.filter(x=>x.v>=ref).length+'/'+a.length+' atingiram '+ref+' °Bx':"")+'</div>'}).join("")+'</div><p>Comparação descritiva; não comprova efeito isolado da cobertura.</p></section>':"";
 const refs=rows.map(x=>({x,r:refFor(d,x.r)})).filter(x=>x.r);
 const derived=refs.length?'<details><summary>Acidez de referência e ratio estimado por rua</summary><p>Acidez: média das duas medições de referência do intervalo original. Ratio estimado = Brix de campo ÷ acidez de referência. Não são medições individuais laboratoriais.</p><table class="vtp-table"><thead><tr><th>Rua</th><th>Brix</th><th>Acidez ref.</th><th>Ratio est.</th></tr></thead><tbody>'+refs.map(({x,r})=>'<tr data-vtp-ref="'+x.i+'"><td>'+e(x.r[0])+'<small>'+e(r.label)+'</small></td><td>'+e(raw(x.r[2]))+'</td><td>'+fmt(r.acid,3)+'</td><td>'+fmt(r.ratio)+'</td></tr>').join("")+'</tbody></table></details>':"";
 return '<section class="vtp-surface"><div class="vtp-kicker">Brix de campo</div><h3>'+(ref===null?"Resumo das leituras":met.length===rows.length?"Todas as ruas atingiram a referência":(rows.length-met.length)+' de '+rows.length+' ruas abaixo de '+ref+' °Bx')+'</h3><div class="vtp-main"><div><div class="vtp-label">Brix médio de campo</div><div class="vtp-big">'+fmt(st.mean)+' <small>°Bx</small></div></div>'+(ref===null?'<div><div class="vtp-label">Ruas avaliadas</div><div class="vtp-big">'+rows.length+'</div></div>':'<div><div class="vtp-label">Atingiram '+ref+' °Bx</div><div class="vtp-big">'+fmt(pct,Number.isInteger(pct)?0:1)+'<small>%</small></div><div class="vtp-meter" role="img" aria-label="'+met.length+' de '+rows.length+' ruas"><i style="width:'+pct+'%"></i></div><p>'+met.length+' de '+rows.length+' ruas</p></div>')+'</div><div class="vtp-mini"><div><small>Menor Brix</small><strong>'+fmt(st.min)+'</strong><small>Rua(s) '+e(low.map(x=>x.r[0]).join(", "))+'</small></div><div><small>Maior Brix</small><strong>'+fmt(st.max)+'</strong><small>Rua(s) '+e(high.map(x=>x.r[0]).join(", "))+'</small></div><div><small>Amplitude</small><strong>'+fmt(st.range)+'</strong><small>°Bx entre ruas</small></div></div><h3 style="margin-top:17px">Perfil de Brix por rua</h3><svg class="vtp-chart" viewBox="0 0 360 213" role="img" aria-label="Perfil de Brix das ruas avaliadas">'+chart+'<text x="190" y="212" font-size="10" fill="#52695d" text-anchor="middle">Rua</text></svg><div class="vtp-legend">'+(ref===null?"":'<span><i style="background:#287451"></i>≥ '+ref+' °Bx · linha tracejada</span>')+[...cover.keys()].map(k=>'<span><i style="background:'+col(k)+'"></i>'+e(k)+'</span>').join("")+'</div></section>'+compare+'<section class="vtp-surface"><h3>Resultados individuais de campo</h3><p>Toque em uma rua para consultar seus detalhes. '+(c.bagasPorRua?e(c.bagasPorRua)+' bagas por rua.':"")+'</p><div class="vtp-streets">'+rows.map(x=>{const r=refFor(d,x.r),detail="Rua "+x.r[0]+" · "+raw(x.r[2])+" °Bx"+(x.r[1]?" · "+x.r[1]:"")+(ref!==null?(x.v>=ref?" · referência atingida":" · abaixo da referência"):"")+(r?" · Acidez ref.: "+fmt(r.acid,3)+" · Ratio est.: "+fmt(r.ratio):"");return '<button type="button" class="vtp-street '+(ref===null?"vtp-neutral":x.v>=ref?"vtp-pass":"")+(norm(x.r[1])==="tela"?" vtp-screen":"")+'" data-vtp-street="'+x.i+'" data-vtp-detail="'+e(detail)+'" aria-pressed="false"><small>Rua '+e(x.r[0])+'</small><strong>'+e(raw(x.r[2]))+'</strong></button>'}).join("")+'</div><div class="vtp-street-detail" aria-live="polite" hidden></div>'+derived+(c.observacao?'<p><b>Observações de campo:</b> '+e(c.observacao)+'</p>':"")+(ref!==null?'<p>O Brix, isoladamente, não determina a liberação da colheita.</p>':"")+'</section>';
}
function history(d,ts,selected,lookup){
 const key=r=>JSON.stringify([String(r[0]).trim(),String(r[1]).trim()]);
 const unique=rs=>{const m=new Map();for(const x of rs){const k=key(x);m.set(k,m.has(k)?null:x)}return m},current=unique(d.rows);
 for(let j=selected+1;j<ts.length;j++){const p=lookup(ts[j][0]);if(!p?.rows?.length||p.tipoAmostragem!==d.tipoAmostragem||(p.variedade&&d.variedade&&norm(p.variedade)!==norm(d.variedade)))continue;const prev=unique(p.rows),pairs=[...current].filter(([k,x])=>x&&prev.get(k)).map(([k,x])=>[prev.get(k),x]);if(!pairs.length)continue;return '<details><summary>Comparação com '+e(dateLabel(ts[j][0]))+' · '+pairs.length+' leituras equivalentes</summary><p>Mesmos intervalos e colorações. Valores da data anterior → data selecionada; identificações duplicadas não são comparadas.</p><table class="vtp-table"><thead><tr><th>Rua / cor</th><th>Brix</th><th>Acidez</th><th>Ratio</th></tr></thead><tbody>'+pairs.map(([a,b])=>'<tr><td>'+e(b[0])+'<small>'+e(b[1])+'</small></td>'+[2,3,4].map(i=>'<td>'+e(raw(a[i]))+' → '+e(raw(b[i]))+'</td>').join("")+'</tr>').join("")+'</tbody></table></details>'}return "";
}
function panel(area,ts,selected,lookup,variety){
 const t=ts[selected]||ts[0];if(!t)return "";const date=t[0],d=lookup(date);if(!Array.isArray(d?.rows)||!d.rows.length)return "";
 const fieldRows=d.brixCampo?.rows||[],sample=n(d.brixCampo?.bagasPorRua)!==null?n(d.brixCampo.bagasPorRua)*fieldRows.length:null;
 const meta=[["Data",d.dataAvaliacao||dateLabel(date)],["Leituras laboratoriais",d.rows.length],["Ruas de campo",fieldRows.length||null],["Bagas de campo",sample],["Idade",d.idade!=null?d.idade+" dias":null],["Poda",d.poda]].filter(x=>x[1]!=null&&x[1]!=="");
 const select=fieldRows.length&&ts.length>1?'<div class="vtp-date"><label for="'+e(id(area,date))+'-date">Data da titulação</label><select id="'+e(id(area,date))+'-date" data-vtp-date="'+e(area)+'">'+ts.map((x,i)=>'<option value="'+i+'" '+(i===selected?"selected":"")+'>'+e(dateLabel(x[0]))+'</option>').join("")+'</select></div>':"";
 return '<section class="vtp" id="'+e(id(area,date))+'" aria-label="Titulação da área '+e(area)+'"><header class="vtp-hero"><div class="vtp-brand"><b>VITRA</b><span>CONTROLE DE QUALIDADE · TITULAÇÃO</span></div><h2>'+e(area)+' · '+e(d.variedade||variety||"Variedade não informada")+'</h2>'+(d.produtor?'<p>'+e(d.produtor)+'</p>':"")+'<div class="vtp-meta">'+meta.map(([k,v])=>'<span><b>'+e(typeof v==="number"?v.toLocaleString("pt-BR"):v)+'</b>'+e(k)+'</span>').join("")+'</div></header>'+select+(d.observacao?'<section class="vtp-surface"><div class="vtp-kicker">Observação da área</div><p style="font-size:14px;color:var(--ink)">'+e(d.observacao)+'</p></section>':"")+note(d.observacaoRisco)+note(d.alertaCadastro)+note(d.inconsistenciaFonte)+note(d.distincaoHistorica)+(d.variedadeOriginal&&d.variedadeOriginal!==d.variedade?note("Variedade no registro original: "+d.variedadeOriginal):"")+field(d)+lab(d)+history(d,ts,selected,lookup)+'</section>';
}
function install(){
 const style=document.createElement("style");style.id="vitra-titulacao-premium-v4";style.textContent=CSS;document.head.appendChild(style);
 historicoRuasPorData=function(code,ts,idx){try{const t=ts?.[idx]||ts?.[0];if(!t||!vitraCycleRows(code,t[0])?.rows?.length)return "";return panel(code,ts,idx,date=>vitraCycleRows(code,date),vitraCycleData(code)?.v)}catch(err){console.warn("VITRA: apresentação anterior preservada",err);return oldHistory(code,ts,idx)}};
 renderAreaCard=function(code){const out=oldCard(code);const m=out.match(/<section class="vtp" id="([^"]+)"/);if(!m)return out;const link='<a class="vtp-link" href="#'+m[1]+'">Ver análise por rua</a>';if(out.includes('<div class="m26-quick">'))return out.replace(/<div class="m26-quick">[\s\S]*?<\/div>/,'<div class="m26-quick"><strong>Leituras de campo e laboratório</strong>'+link+'</div>');const marker='</div></div><div class="area-column reception-column">';return out.includes(marker)?out.replace(marker,link+marker):out};
 document.addEventListener("click",ev=>{const b=ev.target.closest?.("[data-vtp-street]");if(!b)return;const p=b.closest(".vtp-surface");if(!p)return;p.querySelectorAll("[data-vtp-street]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));const detail=p.querySelector(".vtp-street-detail");if(detail){detail.textContent=b.dataset.vtpDetail;detail.hidden=false}});
 document.addEventListener("change",ev=>{const s=ev.target.closest?.("[data-vtp-date]");if(s)areaTab(s.dataset.vtpDate,"t",Number(s.value))});
}
const CSS="\n.vtp{--ink:#183b2e;--muted:#52695d;--line:#dce6dd;grid-column:1/-1;min-width:0;max-width:100%;margin:12px;padding:12px;border:1px solid #dce6dd;border-radius:16px;background:#f1f5f0;color:var(--ink);font:inherit;line-height:1.5;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}\n.vtp *{box-sizing:border-box}.vtp [hidden]{display:none!important}.vtp h2,.vtp h3,.vtp h4,.vtp p{margin:0;color:inherit;line-height:1.4}.vtp button,.vtp select{font:inherit;min-width:0;max-width:100%}.vtp button:focus-visible,.vtp select:focus-visible,.vtp summary:focus-visible{outline:2px solid #236b46;outline-offset:2px}\n.vtp-hero{background:linear-gradient(115deg,#102f26,#275b43);color:white;padding:22px 20px;border-radius:12px}.vtp-brand{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap;color:#cee2d4;font-size:10px;letter-spacing:1px}.vtp-brand b{font-size:15px;letter-spacing:3px;color:white}.vtp-hero h2{font-size:clamp(24px,4vw,37px);letter-spacing:-1px;margin:14px 0 4px;color:white;font-weight:750}.vtp-hero p{color:#dcebe0;font-size:13px}.vtp-meta{display:flex;flex-wrap:wrap;gap:10px 22px;border-top:1px solid #ffffff35;margin-top:14px;padding-top:12px;font-size:11px;color:#d0e1d5}.vtp-meta b{display:block;color:white;font-size:14px}\n.vtp-surface{background:white;border:1px solid var(--line);border-radius:11px;padding:16px;margin-top:10px;min-width:0}.vtp-kicker{font-size:10px;letter-spacing:1px;text-transform:uppercase;color:var(--muted);font-weight:750}.vtp-surface h3{font-size:19px;letter-spacing:-.4px;font-weight:750;margin:4px 0 7px}.vtp-surface p{font-size:12px;color:var(--muted);margin-top:6px}.vtp-groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:10px;margin-top:10px}.vtp-group{--tone:#748779;--tint:#e6eee6;min-width:0;background:white;border:1px solid var(--line);border-radius:11px;padding:15px}.vtp-group-head{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid var(--line);padding-bottom:10px}.vtp-group-title{display:flex;gap:9px;align-items:center;min-width:0}.vtp-color{height:12px;width:12px;flex:0 0 12px;border-radius:50%;background:var(--tone);box-shadow:0 0 0 4px var(--tint)}.vtp-group h4{font-size:17px;font-weight:750}.vtp-group small{font-size:11px;color:var(--muted)}.vtp-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-top:12px}.vtp-kpis small{display:block;font-size:10px;font-weight:650;color:var(--muted)}.vtp-kpis strong{display:block;font-size:clamp(19px,3vw,28px);line-height:1.2;letter-spacing:-.6px;margin-top:4px}.vtp-range{margin-top:12px;font-size:11px;color:var(--muted)}.vtp-range b{color:var(--ink)}.vtp-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:12px;margin-top:10px;color:var(--ink)}.vtp-table th,.vtp-table td{padding:9px 3px;border-bottom:1px solid #e8eee7;text-align:right;vertical-align:middle;overflow-wrap:anywhere;line-height:1.35}.vtp-table th{font-size:10px;font-weight:700;color:var(--muted)}.vtp-table th:first-child,.vtp-table td:first-child{text-align:left;width:35%}.vtp-table th:nth-child(2){width:27%}.vtp-table tr:last-child td{border-bottom:0}.vtp-table td small{display:block;font-size:10px;color:var(--muted)}.vtp-bar{display:block;height:4px;background:#edf2ed;border-radius:3px;overflow:hidden;margin-top:5px}.vtp-bar i{display:block;height:100%;background:var(--tone);border-radius:3px}.vtp-green{--tone:#4d865a;--tint:#e4f0df}.vtp-gold{--tone:#a97d31;--tint:#f7ebce}.vtp-rose{--tone:#b66a86;--tint:#f7e6ed}.vtp-red{--tone:#a34e51;--tint:#f6e3e3}.vtp-dark{--tone:#5b435e;--tint:#ede4f1}\n.vtp-main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:center;margin-top:15px}.vtp-label{font-size:11px;color:var(--muted)}.vtp-big{font-size:clamp(27px,5vw,45px);font-weight:750;line-height:1.1;letter-spacing:-1.5px}.vtp-big small{font-size:12px;color:var(--muted);letter-spacing:0}.vtp-meter{display:flex;height:9px;overflow:hidden;background:#eadcc1;border-radius:5px;margin-top:9px}.vtp-meter i{background:#287451}.vtp-mini{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;border-top:1px solid var(--line);padding-top:12px;margin-top:15px}.vtp-mini>div+div{border-left:1px solid var(--line);padding-left:8px}.vtp-mini strong{display:block;font-size:clamp(19px,3vw,25px);line-height:1.25;letter-spacing:-.5px}.vtp-mini small{display:block;font-size:10px;color:var(--muted)}.vtp-chart{display:block;width:100%;height:auto;max-height:340px;margin-top:12px}.vtp-legend{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:11px;color:var(--muted);margin-top:9px}.vtp-legend i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}.vtp-streets{display:grid;grid-template-columns:repeat(auto-fit,minmax(65px,1fr));gap:6px;margin-top:13px}.vtp-street{min-width:0;border:1px solid #e6d9bf;border-radius:7px;padding:8px 3px;background:#faf5e9;color:#725020;cursor:pointer;text-align:center}.vtp-street.vtp-pass{background:#e2f0e6;border-color:#c1d9c7;color:#205d3d}.vtp-street.vtp-neutral{background:#f2f5f2;border-color:var(--line);color:var(--ink)}.vtp-street.vtp-screen{box-shadow:inset 0 3px 0 #5188a2}.vtp-street[aria-pressed=true]{outline:2px solid #244e3b;outline-offset:1px}.vtp-street small{display:block;font-size:10px}.vtp-street strong{font-size:16px}.vtp-street-detail{margin-top:12px;background:#f4f8f3;border:1px solid var(--line);border-radius:9px;padding:11px;font-size:12px}.vtp-compare{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:8px;margin-top:12px}.vtp-compare>div{background:#f5f7f3;border:1px solid var(--line);padding:11px;border-radius:8px;font-size:11px}.vtp-compare strong{display:block;font-size:21px}.vtp-note{border-left:3px solid #bd9452;padding:9px 12px;background:#fcf8ef;color:#69502d;font-size:12px;margin-top:10px;border-radius:0 7px 7px 0}.vtp details{margin-top:10px;border:1px solid var(--line);border-radius:10px;background:white;padding:12px;min-width:0}.vtp summary{font-size:13px;font-weight:750;cursor:pointer;color:var(--ink)}.vtp details p{font-size:11px;color:var(--muted);margin-top:8px}.vtp-date{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;font-size:12px}.vtp-date select{padding:8px;border:1px solid var(--line);border-radius:7px;background:white;color:var(--ink)}.vtp-link{display:inline-block;margin-top:8px;font-size:12px;font-weight:700;color:#235b3e;text-decoration:underline;text-underline-offset:3px}\n@media(min-width:800px){.vtp{padding:18px;margin:16px}.vtp-surface,.vtp-group{padding:20px}.vtp-hero{padding:25px}.vtp-streets{grid-template-columns:repeat(auto-fit,minmax(75px,1fr))}}\n@media(max-width:420px){.vtp{margin:7px;padding:7px}.vtp-hero{padding:16px 12px}.vtp-surface,.vtp-group{padding:12px 10px}.vtp-kpis strong{font-size:20px}.vtp-table{font-size:11px}.vtp-table th{font-size:10px}.vtp-streets{grid-template-columns:repeat(auto-fit,minmax(55px,1fr))}.vtp-street strong{font-size:14px}}\n@media print{.vtp{background:white;border:0}.vtp-hero,.vtp-group,.vtp-surface{break-inside:avoid}.vtp-date{display:none}}\n/* V4: shared scale charts, separate numeric extrema, and aligned details. */\n.vtp{--ink:#183a30;--muted:#60746a;--line:#dce6df;background:#edf2ef;padding:16px;border-radius:20px;border:1px solid #dce5dd}\n.vtp .vtp-hero{background:linear-gradient(112deg,#102f28 8%,#214c3d 70%,#38634d 100%);padding:23px 24px;border-radius:14px}\n.vtp .vtp-hero h2{font-size:clamp(25px,3.5vw,38px);letter-spacing:-1.2px}\n.vtp .vtp-brand{letter-spacing:1.6px}.vtp .vtp-meta{gap:12px 28px}\n.vtp .vtp-surface,.vtp .vtp-group{border:1px solid #dce6df;border-radius:14px;box-shadow:0 4px 15px #123b2510;padding:20px}\n.vtp .vtp-lab-summary{padding:21px}.vtp .vtp-summary-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap}\n.vtp .vtp-summary-heading h3,.vtp .vtp-detail-heading h3{font-size:22px;letter-spacing:-.65px;font-weight:760;line-height:1.2;margin:5px 0}\n.vtp .vtp-color-key{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--muted);align-items:center;padding:4px 0}\n.vtp .vtp-color-key>span{display:inline-flex;gap:7px;align-items:center}.vtp .vtp-color-key .vtp-color{width:9px;height:9px;flex:0 0 9px;box-shadow:none}\n.vtp .vtp-metric-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px;margin-top:18px;align-items:stretch}\n.vtp .vtp-metric-chart{background:#f6f8f5;border:1px solid #e1e8df;border-radius:11px;padding:15px;min-width:0;display:flex;flex-direction:column}\n.vtp .vtp-metric-chart header{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px}\n.vtp .vtp-metric-chart h4{font-size:14px;letter-spacing:-.1px;font-weight:750}.vtp .vtp-metric-chart header small{font-size:11px;color:var(--muted)}\n.vtp .vtp-comparison-bars{display:grid;gap:13px;flex:1}.vtp .vtp-cbar{min-width:0}.vtp .vtp-cbar-label{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:baseline;margin-bottom:5px}\n.vtp .vtp-cbar-label span{font-size:12px;color:var(--muted);font-weight:650}.vtp .vtp-cbar-label strong{font-size:25px;line-height:1.1;letter-spacing:-.8px;font-weight:760;color:var(--ink)}\n.vtp .vtp-cbar-track,.vtp .vtp-point-track{height:10px;background:#e2e9e3;border-radius:5px;overflow:hidden;min-width:0}\n.vtp .vtp-cbar-track i,.vtp .vtp-point-track i{display:block;height:100%;border-radius:5px;background:var(--tone,#748779)}\n.vtp .vtp-axis{display:flex;justify-content:space-between;font-size:10px;color:var(--muted);margin-top:8px}\n.vtp .vtp-detail-heading{display:flex;justify-content:space-between;align-items:end;gap:10px;margin:24px 3px 12px}.vtp .vtp-detail-heading>span{font-size:11px;color:var(--muted);white-space:nowrap}\n.vtp .vtp-groups{grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:13px;margin:0}\n.vtp .vtp-group{border-top:4px solid var(--tone);padding:18px}\n.vtp .vtp-group-head{border-bottom:1px solid var(--line);padding-bottom:14px;margin-bottom:17px}\n.vtp .vtp-group-head h4{font-size:20px;letter-spacing:-.4px}\n.vtp .vtp-group-subhead{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px}\n.vtp .vtp-group-subhead h4{font-size:13px;font-weight:750;letter-spacing:0}.vtp .vtp-group-subhead span{font-size:10px;color:var(--muted)}\n.vtp .vtp-extrema{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));background:#f4f7f3;border-radius:10px;border:1px solid #e2e9e1;overflow:hidden}\n.vtp .vtp-extrema>div{padding:12px 5px;text-align:center;min-width:0}.vtp .vtp-extrema>div+div{border-left:1px solid #dfe7df}.vtp .vtp-extrema span{display:block;color:var(--muted);font-size:11px;font-weight:600}\n.vtp .vtp-extrema strong{display:block;color:var(--ink);font-size:clamp(20px,2.3vw,29px);line-height:1.2;letter-spacing:-.6px;margin-top:5px}\n.vtp .vtp-distribution{margin-top:20px}.vtp .vtp-point-graph{display:grid;gap:9px;margin-top:12px}.vtp .vtp-point{display:grid;grid-template-columns:minmax(56px,25%) minmax(0,1fr) 48px;gap:10px;align-items:center;font-size:12px}\n.vtp .vtp-point>span{color:var(--muted);font-size:11px}.vtp .vtp-point b{text-align:right;font-weight:750}.vtp .vtp-point-track{height:8px}\n.vtp .vtp-measurements{border-top:1px solid var(--line);padding-top:15px;margin-top:19px;margin-bottom:0}\n.vtp .vtp-table{font-size:13px;margin-top:6px}.vtp .vtp-table th{font-size:11px;padding:11px 4px;background:#f4f7f3}.vtp .vtp-table td{padding:12px 4px}.vtp .vtp-table th:first-child,.vtp .vtp-table td:first-child{width:34%;padding-left:8px}.vtp .vtp-table th:nth-child(2){width:22%}.vtp .vtp-table th:last-child,.vtp .vtp-table td:last-child{padding-right:8px}\n.vtp .vtp-green{--tone:#4b885d;--tint:#e2efe3}.vtp .vtp-gold{--tone:#bb9149;--tint:#f7ebd0}.vtp .vtp-rose{--tone:#b36b85;--tint:#f7e6ed}.vtp .vtp-red{--tone:#a64c51;--tint:#f6e3e3}.vtp .vtp-dark{--tone:#5d486c;--tint:#ede4f1}\n.vtp details{border-radius:11px;padding:14px 17px;margin-top:13px}.vtp summary{font-weight:700;color:#244c3a}\n@media(max-width:600px){.vtp{margin:7px;padding:8px;border-radius:14px}.vtp .vtp-hero{padding:18px 13px}.vtp .vtp-lab-summary,.vtp .vtp-surface,.vtp .vtp-group{padding:13px}.vtp .vtp-summary-heading h3,.vtp .vtp-detail-heading h3{font-size:19px}.vtp .vtp-metric-grid{grid-template-columns:1fr;gap:8px;margin-top:12px}.vtp .vtp-metric-chart{padding:12px;display:grid;grid-template-columns:minmax(70px,25%) minmax(0,1fr);column-gap:12px;align-items:center}.vtp .vtp-metric-chart header{display:block;margin:0}.vtp .vtp-metric-chart header small{display:block}.vtp .vtp-metric-chart h4{font-size:13px}.vtp .vtp-comparison-bars{gap:9px}.vtp .vtp-cbar-label strong{font-size:21px}.vtp .vtp-cbar-label span{font-size:11px}.vtp .vtp-cbar-track{height:7px}.vtp .vtp-axis{grid-column:2;margin-top:4px}.vtp .vtp-extrema strong{font-size:22px}.vtp .vtp-extrema span{font-size:10px}.vtp .vtp-group-head h4{font-size:18px}.vtp .vtp-table{font-size:12px}.vtp .vtp-table th{font-size:10px}.vtp .vtp-point{gap:7px}.vtp .vtp-detail-heading{margin:18px 2px 9px}.vtp .vtp-group-subhead h4{font-size:12px}}\n";
install();
})();
/* VITRA_TITULACAO_PREMIUM_END */
