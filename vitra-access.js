/* VITRA — agenda de pré-colheita; o servidor confirma todas as conclusões. */
(() => {
 "use strict";
 const stages=[21,14,7];
 const icon='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 2 2 5-5"/></svg>';
 const iso=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
 function plus(s,days){const d=new Date(s+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
 const isMonday=s=>iso(s)&&new Date(s+"T00:00:00Z").getUTCDay()===1;
 const br=s=>iso(s)?s.slice(8)+"/"+s.slice(5,7)+"/"+s.slice(0,4):"—";
 const short=s=>iso(s)?s.slice(8)+"/"+s.slice(5,7):"—";
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const pad=n=>String(n).padStart(2,"0");
 const makeKey=(id,stage)=>id+":"+stage;
 function validate(data){
  const c=data?.calendar,cycles=data?.cycles,checks=data?.checks;
  if(!c||!isMonday(c.first_week)||!isMonday(c.last_harvest)||c.last_harvest<=c.first_week||!isMonday(data.current_week)||!Array.isArray(cycles)||cycles.length!==c.area_count||!Array.isArray(checks))throw Error("Calendário incompleto. Nenhuma programação será exibida.");
  const ids=new Set(),cycleKeys=new Set();
  for(const x of cycles){
   const key=x.area+":"+x.pruning_date;
   if(typeof x.id!=="string"||x.calendar_id!==c.id||ids.has(x.id)||cycleKeys.has(key)||!/^\d{3}[AB]$/.test(x.area)||!x.variety||!isMonday(x.pruning_date)||!isMonday(x.harvest_date)||![112,119,126,133,140].includes(x.cycle_days)||plus(x.pruning_date,x.cycle_days)!==x.harvest_date||x.harvest_date>c.last_harvest)throw Error("Divergência na programação. Consulte o calendário original.");
   ids.add(x.id);cycleKeys.add(key);
  }
  const keys=new Set();
  for(const x of checks){const key=makeKey(x.cycle_id,x.stage);if(!ids.has(x.cycle_id)||!stages.includes(x.stage)||typeof x.completed!=="boolean"||keys.has(key))throw Error("Divergência na conferência de conclusões.");keys.add(key);}
  return data;
 }
 function groupsFor(cycles,week){return stages.map(stage=>({stage,harvest:plus(week,stage),rows:cycles.filter(x=>x.harvest_date===plus(week,stage)&&!(typeof A!=="undefined"&&A[x.area]?.formationStatus===true)).sort((a,b)=>a.area.localeCompare(b.area,"pt-BR",{numeric:true}))}));}
 // A consulta local usa apenas os campos necessários para reconstruir a semana.
 // A chave acompanha a autorização local e nunca é incluída na cópia da programação.
 const dbName="vitra-agenda-v1", encoder=new TextEncoder();
 function mondayHere(){
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Recife",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const {year,month,day}=Object.fromEntries(parts.map(p=>[p.type,p.value]));
  const today=year+"-"+month+"-"+day;
  return plus(today,-((new Date(today+"T00:00:00Z").getUTCDay()+6)%7));
 }
 function minimal(data){
  const {id,first_week,last_harvest,area_count}=data.calendar;
  return {
   calendar:{id,first_week,last_harvest,area_count}, current_week:data.current_week,can_copy:data.can_copy===true,
   cycles:data.cycles.map(({id,calendar_id,area,variety,pruning_date,harvest_date,cycle_days})=>({id,calendar_id,area,variety,pruning_date,harvest_date,cycle_days})),
   checks:data.checks.map(({cycle_id,stage,completed})=>({cycle_id,stage,completed}))
  };
 }
 async function withStore(mode,fn){
  const db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open(dbName,1);
   req.onupgradeneeded=()=>req.result.createObjectStore("calendar");
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  try{return await new Promise((resolve,reject)=>{
   const t=db.transaction("calendar",mode);
   t.onabort=()=>reject(t.error||Error("Transação cancelada."));
   const req=fn(t.objectStore("calendar"));t.oncomplete=()=>resolve(req?.result);
  });}finally{db.close();}
 }
 const aesKey=key=>crypto.subtle.importKey("raw",Uint8Array.from(atob(key),c=>c.charCodeAt(0)),"AES-GCM",false,["encrypt","decrypt"]);
 const cache={
  clear:()=>withStore("readwrite",s=>s.delete("current")).catch(()=>{}),
  async save(key,data,valid){
   if(!key)throw Error("Autorização local indisponível.");
   const body=encoder.encode(JSON.stringify({at:Date.now(),data:minimal(validate(data))}));
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},await aesKey(key),body);
   await withStore("readwrite",s=>{if(!valid())throw Error("Sessão alterada.");return s.put({iv,cipher},"current")});
  },
  async read(key,ttl){
   if(!key)return null;
   const row=await withStore("readonly",s=>s.get("current"));
   if(!row)return null;
   const body=await crypto.subtle.decrypt({name:"AES-GCM",iv:row.iv},await aesKey(key),row.cipher);
   const {at,data}=JSON.parse(new TextDecoder().decode(body));
   const age=Date.now()-at;
   if(!Number.isFinite(age)||age<0||age>=ttl)return null;
   return {...minimal(validate(data)),current_week:mondayHere(),saved_at:at,can_edit:false,can_manage_copy:false,can_copy:data.can_copy===true};
  }
 };
 let disposer=null;
 function unmount(){if(disposer)disposer();disposer=null;}
 function mount({api,canAccess,canAction,back,host}){
  unmount();
  const root=document.createElement("section");root.className="vag-module";root.setAttribute("aria-label","Calendário de poda");
  host.replaceChildren(root);
  let active=true, data=null, week="", pending=false, busyKey="", message="", isError=false, timer=null, revision=0;
  let permissionsOpen=false, permissions=null, permissionBusy="", permissionError="";
  const alive=()=>active&&root.isConnected;
  function destroy(){active=false;clearInterval(timer);window.removeEventListener("vitra:authenticated",authChanged);document.removeEventListener("visibilitychange",visibility);if(root.isConnected)root.replaceChildren();}
  disposer=destroy;
  function authChanged(){
   if(!alive())return;
   revision++;pending=false;busyKey="";message="";permissionsOpen=false;permissions=null;permissionBusy="";permissionError="";
   if(!canAccess()){unmount();back();return;}
   // Não deixar ações antigas disponíveis durante a troca entre rede e consulta local.
   loading();refresh(true);
  }
  window.addEventListener("vitra:authenticated",authChanged);
  function visibility(){if(!document.hidden&&alive())refresh();}
  document.addEventListener("visibilitychange",visibility);
  const notice=(s,error=false)=>{message=s;isError=error;const n=root.querySelector(".vag-notice");if(n){n.textContent=s;n.classList.toggle("vag-error",error);n.hidden=!s;}};
  const safeError=e=>e?.message||"Não foi possível sincronizar a agenda.";
  function header(){return '<div class="vag-head"><button type="button" class="vag-back" aria-label="Voltar" title="Voltar">‹</button><div class="vag-headtext"><h2>Calendário de poda</h2><p>Programação semanal</p></div></div>';}
  function wireBack(){root.querySelector(".vag-back")?.addEventListener("click",()=>{unmount();back();});}
  function loading(){root.innerHTML=header()+'<div class="vag-loading" role="status">Consultando calendário e conclusões…</div>';wireBack();}
  function failed(e){data=null;root.innerHTML=header()+'<div class="vag-errorbox" role="alert">'+esc(safeError(e))+'<button type="button" class="vag-retry">Tentar novamente</button></div>';wireBack();root.querySelector(".vag-retry")?.addEventListener("click",()=>refresh(true));}
  function labelWeek(w){return br(w)+" a "+br(plus(w,6));}
  function compactWeek(w){const end=plus(w,6);return w.slice(0,7)===end.slice(0,7)?w.slice(8)+"–"+br(end):w.slice(0,4)===end.slice(0,4)?short(w)+"–"+br(end):short(w)+"/"+w.slice(2,4)+"–"+short(end)+"/"+end.slice(2,4);}
  async function loadPermissions(){
   if(permissionBusy||!data?.can_manage_copy||!canAccess())return;
   permissionBusy="loading";permissionError="";render();
   try{const r=await api({action:"copy_permissions"});if(!Array.isArray(r.users))throw Error("Lista indisponível.");if(alive()&&data?.can_manage_copy)permissions=r.users;}
   catch(e){permissionError=safeError(e);}
   finally{permissionBusy="";if(alive()&&data)render();}
  }
  function permissionMarkup(){
   if(!permissionsOpen||data?.can_manage_copy!==true)return "";
   return '<section class="vag-permissions" aria-label="Permissões de cópia"><div class="vag-perm-heading"><div><h3>Permissões de cópia</h3><p>Escolha quem terá o botão Copiar. Isso não concede acesso à agenda nem permite concluir avaliações.</p></div><button type="button" class="vag-perm-close" aria-label="Fechar permissões">×</button></div>'+
   (permissionError?'<div class="vag-errorbox" role="alert">'+esc(permissionError)+'</div>':'')+
   (!permissions?'<p class="vag-perm-message">'+(permissionBusy?"Consultando colaboradores…":"Lista indisponível.")+'</p>':permissions.length?'<div class="vag-perm-list">'+permissions.map(u=>'<div class="vag-perm-user"><div><strong>'+esc(u.name||u.username)+'</strong><small>'+(!u.enabled?'Bloqueado':u.can_view?'Acesso à agenda':'Sem acesso à agenda')+'</small></div><button type="button" class="vag-perm-switch" data-copy-user="'+esc(u.id)+'" role="switch" aria-checked="'+String(u.can_copy===true)+'" aria-label="'+esc('Permitir copiar: '+(u.name||u.username))+'" '+(permissionBusy?'disabled':'')+'><span aria-hidden="true"></span><b>'+(u.can_copy?'Permitido':'Bloqueado')+'</b></button></div>').join("")+'</div>':'<p class="vag-perm-message">Nenhum colaborador cadastrado.</p>')+
   '<button type="button" class="vag-perm-refresh" '+(permissionBusy?'disabled':'')+'>Atualizar permissões</button></section>';
  }
  function render(){
   if(!alive()||!data)return;
   const c=data.calendar, current=data.current_week, last=plus(c.last_harvest,-7), covered=week>=c.first_week&&week<=last;
   const weeks=[];for(let w=c.first_week;w<=last&&weeks.length<520;w=plus(w,7))weeks.push(w);
   if(!weeks.includes(week))weeks.push(week);weeks.sort();
   const marks=new Map(data.checks.map(x=>[makeKey(x.cycle_id,x.stage),x]));
   const groups=covered?groupsFor(data.cycles,week):[];
   const total=groups.reduce((n,g)=>n+g.rows.length,0);
   const done=groups.reduce((n,g)=>n+g.rows.filter(x=>marks.get(makeKey(x.id,g.stage))?.completed===true).length,0);
   const local=!!data.saved_at;
   const stamp=local?new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Recife",dateStyle:"short",timeStyle:"short"}).format(new Date(data.saved_at)):"";
   const banner=local?'<div class="vag-snapshot" role="status">Consulta offline · Dados de '+esc(stamp)+'. Conecte-se para marcar.</div>':data.save_failed?'<div class="vag-errorbox" role="alert">Dados online. Não foi possível atualizar a cópia offline.</div>':"";
   const edit=!local&&data.can_edit===true&&week<=current&&covered&&canAccess();
   const copy=data.can_copy===true&&canAccess(), manage=data.can_manage_copy===true&&canAccess();
   if(!manage){permissionsOpen=false;permissions=null;}
   const row=(x,g)=>{
    const key=makeKey(x.id,g.stage), mark=marks.get(key), checked=mark?.completed===true, disabled=!edit||Boolean(busyKey);
    return '<button type="button" class="vag-row vag-task'+(checked?' vag-completed':'')+'" role="checkbox" aria-checked="'+String(checked)+'" aria-label="'+esc((checked?'Desmarcar ':'Marcar ')+x.area+' '+x.variety+', '+g.stage+' dias')+'" data-cycle="'+esc(x.id)+'" data-stage="'+g.stage+'" '+(disabled?'disabled':'')+'><span class="vag-row-main"><span class="vag-check" aria-hidden="true"><span class="vag-box"></span></span><span class="vag-identity"><strong>'+esc(x.area)+'</strong><span>'+esc(x.variety)+'</span></span></span><span class="vag-date"><small>Poda</small><strong>'+br(x.pruning_date)+'</strong></span><span class="vag-row-state"><span class="vag-state '+(checked?'vag-state-done':week>current?'vag-state-future':'')+'">'+(key===busyKey?'Salvando…':checked?'Concluída':week>current?'Programada':'Pendente')+'</span>'+'</span></button>';
   };
   const sections=groups.map(g=>{
    const n=g.rows.filter(x=>marks.get(makeKey(x.id,g.stage))?.completed===true).length;
    return '<section class="vag-stage vag-stage-'+g.stage+'"><div class="vag-stage-head"><div class="vag-stage-title"><span class="vag-stage-days">'+pad(g.stage)+'</span><div><h3>Dias antes da colheita</h3><p>Previsão: <strong>'+br(g.harvest)+'</strong></p></div></div><span class="vag-stage-total">'+n+' / '+g.rows.length+'</span></div><div class="vag-rows">'+(g.rows.map(x=>row(x,g)).join("")||'<p class="vag-empty">Nenhuma área programada neste grupo.</p>')+'</div></section>';
   }).join("");
   const percent=total?Math.round(done/total*100):0;
   root.innerHTML=header()+banner+'<div class="vag-top"><div class="vag-week"><div class="vag-week-label"><label for="vag-week">Semana de avaliação</label><span class="vag-week-tag">'+(week===current?'Semana atual':week>current?'Semana futura':'Histórico')+'</span></div><div class="vag-week-controls"><button type="button" class="vag-prev" aria-label="Semana anterior" '+(week<=c.first_week?'disabled':'')+'>‹</button><select id="vag-week" aria-label="Semana de avaliação">'+weeks.map(w=>'<option value="'+w+'" '+(w===week?'selected':'')+'>'+esc(compactWeek(w))+'</option>').join("")+'</select><button type="button" class="vag-next" aria-label="Próxima semana" '+(week>=last?'disabled':'')+'>›</button></div><div class="vag-week-actions"><button type="button" class="vag-today" '+(current===week?'disabled':'')+'>Semana atual</button>'+(local&&!navigator.onLine?'':'<button type="button" class="vag-refresh">Atualizar</button>')+(copy?'<button type="button" class="vag-copy" '+(!covered?'disabled':'')+'>Copiar</button>':'')+(manage?'<button type="button" class="vag-perm-toggle" aria-expanded="'+String(permissionsOpen)+'">Permissões de cópia</button>':'')+'</div></div><div class="vag-summary"><div class="vag-summary-head"><div><small>Concluídas nesta semana</small><strong class="vag-count" aria-live="polite">'+done+' <em>/ '+total+'</em></strong></div><span>'+percent+'%</span></div><div class="vag-progress" role="progressbar" aria-valuenow="'+percent+'" aria-valuemin="0" aria-valuemax="100"><div style="width:'+percent+'%"></div></div><small>'+(total-done)+' pendentes</small></div></div><div class="vag-notice'+(isError?' vag-error':'')+'" role="status" '+(!message?'hidden':'')+'>'+esc(message)+'</div>'+permissionMarkup()+
   (!covered?'<div class="vag-errorbox">Não há cobertura validada para esta semana. Envie um calendário atualizado antes de gerar novas previsões.</div>':(week>current?'<div class="vag-info">Semana futura: consulta antecipada; a marcação fica disponível na semana correspondente.</div>':(!edit&&!local?'<div class="vag-info">Somente visualização. As conclusões são registradas por usuários autorizados.</div>':''))+sections);
   wireBack();
   function choose(w){if(busyKey)return;week=w;message="";render();}
   root.querySelector("#vag-week").addEventListener("change",e=>choose(e.target.value));
   root.querySelector(".vag-prev").addEventListener("click",()=>choose(week>last?last:plus(week,-7)));
   root.querySelector(".vag-next").addEventListener("click",()=>choose(week<c.first_week?c.first_week:plus(week,7)));
   root.querySelector(".vag-today").addEventListener("click",()=>choose(current));
   root.querySelector(".vag-refresh")?.addEventListener("click",()=>refresh());
   root.querySelector(".vag-copy")?.addEventListener("click",async()=>{
    if(data?.can_copy!==true||!canAccess())return;
    const txt=["🍇 PROGRAMAÇÃO PRÉ-COLHEITA","📅 "+labelWeek(week),"",...groups.flatMap(g=>[(g.stage===21?"🔵":g.stage===14?"🟠":"🟢")+" "+pad(g.stage)+" DIAS","Colheita: "+br(g.harvest),"",...(g.rows.length?g.rows.map(x=>x.area+"  |  "+x.variety):["Sem áreas programadas"]), ""]),"📋 TOTAL: "+pad(total)+" ÁREAS"].join("\n");
    try{await navigator.clipboard.writeText(txt);notice("Programação copiada.");}catch{const ta=document.createElement("textarea");ta.value=txt;ta.setAttribute("aria-label","Programação copiável");ta.style.cssText="position:fixed;left:12px;top:20%;width:calc(100% - 24px);height:60%;z-index:10000;background:white;color:#17251c;padding:12px";document.body.appendChild(ta);ta.focus();ta.select();if(document.execCommand("copy")){ta.remove();notice("Programação copiada.");}else{ta.addEventListener("blur",()=>ta.remove(),{once:true});notice("Selecione e copie o texto.");}}
   });
   root.querySelector(".vag-perm-toggle")?.addEventListener("click",()=>{permissionsOpen=!permissionsOpen;permissionError="";render();if(permissionsOpen)loadPermissions();});
   root.querySelector(".vag-perm-close")?.addEventListener("click",()=>{permissionsOpen=false;render();});
   root.querySelector(".vag-perm-refresh")?.addEventListener("click",loadPermissions);
   root.querySelectorAll("[data-copy-user]").forEach(b=>b.addEventListener("click",async()=>{
    if(permissionBusy||data?.can_manage_copy!==true||!canAccess())return;
    const id=b.dataset.copyUser,allowed=b.getAttribute("aria-checked")!=="true";permissionBusy=id;permissionError="";render();
    try{const r=await api({action:"set_copy_permission",user_id:id,allowed});if(r?.permission?.id!==id||r.permission.can_copy!==allowed)throw Error("Permissão não confirmada.");permissions=permissions.map(u=>u.id===id?{...u,can_copy:allowed}:u);}
    catch(e){permissionError=safeError(e);}
    finally{permissionBusy="";if(alive()&&data)render();}
   }));
   root.querySelectorAll("button[data-cycle]").forEach(input=>input.addEventListener("click",async()=>{
    if(!alive()||!edit||busyKey)return;
    const id=input.dataset.cycle,stage=Number(input.dataset.stage),value=input.getAttribute("aria-checked")!=="true";
    busyKey=makeKey(id,stage);pending=false;const update=++revision;message="";render();
    try{
     const r=await api({action:"set",cycle_id:id,stage,completed:value});
     if(!alive()||update!==revision)return;
     if(r?.check?.cycle_id!==id||r.check.stage!==stage||r.check.completed!==value)throw Error("A gravação não foi confirmada.");
     data={...data,save_failed:r.save_failed,checks:[...data.checks.filter(x=>makeKey(x.cycle_id,x.stage)!==busyKey),r.check]};
     message=value?"Avaliação concluída.":"Avaliação reaberta.";isError=false;
    }catch(e){if(!alive()||update!==revision)return;if(e?.status===401||e?.status===403){failed(e);return;}message=safeError(e);isError=true;}
    finally{if(update===revision){busyKey="";if(alive()&&data){render();refresh();}}}
   }));
  }
  async function refresh(force=false){
   if(!alive()||pending||busyKey)return;
   if(!canAccess()){unmount();back();return;}
   pending=true;const requestRevision=revision;
   if(!data)loading();
   try{
    const next=validate(await api({action:"list"}));
    if(!alive()||!canAccess()||requestRevision!==revision)return;
    const nextWeek=!week||week===data?.current_week?next.current_week:week;
    const unchanged=!force&&data&&week===nextWeek&&JSON.stringify(data)===JSON.stringify(next);
    week=nextWeek;data=next;if(!unchanged)render();
   }catch(e){if(alive()&&requestRevision===revision)failed(e);}
   finally{if(requestRevision===revision)pending=false;}
  }
  loading();refresh();
  timer=setInterval(()=>{if(!alive()){destroy();return;}if(!document.hidden)refresh();},30000);
 }
 window.VITRA_AGENDA={mount,unmount,icon,groupsFor,validate,plus,cache};
 window.addEventListener("vitra:logout",unmount);
})();

/* Fim do módulo Agenda. Distribuído neste arquivo para o Android já instalado. */
/* BEGIN VITRA REPORTS BUNDLE: required by installed APK fixed resource list. */
/* VITRA: histórico de relatórios por conta, fila offline persistente e revisão otimista. */
(() => {
 "use strict";
 const dbName="vitra-relatorios-v2", clone=x=>JSON.parse(JSON.stringify(x));
 const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 async function idFor(account,id){
  if(uuid.test(id))return id.toLowerCase();
  const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(account+":"+id)));
  bytes[6]=(bytes[6]&15)|80;bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes.slice(0,16),n=>n.toString(16).padStart(2,"0")).join("");
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join("-");
 }
 function persistence(){
  let opening;
  const db=()=>opening ||= new Promise((resolve,reject)=>{
   const req=indexedDB.open(dbName,1);
   req.onupgradeneeded=()=>{const store=req.result.createObjectStore("reports",{keyPath:"key"});store.createIndex("account","account");};
   req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
  });
  async function tx(mode,run){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction("reports",mode),req=run(t.objectStore("reports"));t.oncomplete=()=>resolve(req.result);t.onerror=()=>reject(t.error||req.error);t.onabort=()=>reject(t.error||new Error("Histórico indisponível"));});}
  return {all:a=>tx("readonly",s=>s.index("account").getAll(a)),put:v=>tx("readwrite",s=>s.put(v)),remove:k=>tx("readwrite",s=>s.delete(k))};
 }
 function evaluatorDisplayName(value){
  if(typeof value!=="string")return null;
  const name=value.trim().replace(/\s+/g," ");
  if(!name||name.length>80||/[\u0000-\u001f@]/.test(name)||uuid.test(name))return null;
  const normalized=name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  if(normalized==="erica")return "Érica";
  if(["lili","lidia"].includes(normalized))return "Lídia";
  if(["wanda","vanda","wanderley"].includes(normalized))return "Wanderley";
  if(normalized==="carlos")return "Carlos";
  if(normalized==="geise")return "Geise";
  return name;
 }
 function create({account,request,canRead,canWrite,canResults,canRetire=()=>false,onRetired,onChange,storage=persistence(),legacy=()=>[],localEvaluator=()=>null}){
  if(!account)throw Error("Conta não identificada");
  let active=true,loaded=false,batching=false,running=null,tail=Promise.resolve(),projection=[],publicationEpoch=null,error="",lastSync=null,items=new Map(),retired=new Set();
  const key=id=>account+":"+id;
  const publish=()=>{if(active)onChange?.()};
  const allowed=type=>active&&canRead(type);
  const valid=r=>r&&uuid.test(r.id)&&typeof r.type==="string"&&r.payload&&Number.isInteger(r.revision)&&r.revision>=1;
  const put=async record=>{if(retired.has(record.id))throw Error("Avaliação excluída.");if(!active)throw Error("Sessão alterada");const v={...clone(record),account,key:key(record.id)};await storage.put(v);if(!active)throw Error("Sessão alterada");items.set(v.id,v);if(!batching)publish();return v};
  const del=async id=>{await storage.remove(key(id));items.delete(id);};
  async function retire(ids){
   const clean=[...new Set(ids.filter(id=>uuid.test(String(id))).map(id=>String(id).toLowerCase()))];
   for(const id of clean)retired.add(id);
   // Persist authoritative IDs first; interrupted cleanup cannot resurrect a report.
   if(retired.size)await storage.put({id:"retired",key:key("retired"),account,ids:[...retired]});
   for(const id of clean)await del(id);
   projection=projection.filter(r=>!retired.has(r?.id));
   if(clean.length)await storage.put({id:"projection",key:key("projection"),account,results:projection});
   if(retired.size)await onRetired?.([...retired]);
   if(!batching)publish();
  }
  async function load(){
   if(loaded)return;
   const records=await storage.all(account);
   if(!active)return;
   for(const row of records){if(row.id==="retired"&&row.account===account)for(const id of row.ids||[])if(uuid.test(String(id)))retired.add(id);}
   for(const row of records){if(row.id==="projection"){projection=Array.isArray(row.results)?row.results.filter(r=>r?.publication===true&&!retired.has(r.id)):[];}else if(row.id==="publication"){publicationEpoch=uuid.test(String(row.epoch))?row.epoch:null;}else if(row.id==="retired")continue;else if(row.id&&row.account===account){if(retired.has(row.id))await del(row.id);else items.set(row.id,row);}}
   if(retired.size)await onRetired?.([...retired]);
   loaded=true;publish();
  }
  function serial(fn){const next=tail.then(fn);tail=next.catch(()=>{});return next;}
  async function saveLocal(type,payload,expectedRevision){
   if(!allowed(type))throw Error("Sem permissão para consultar este relatório.");
   const id=await idFor(account,String(payload.id||crypto.randomUUID()));
   if(retired.has(id))throw Error("Avaliação excluída. Inicie uma nova avaliação.");
   const current=items.get(id);
   if(current?.type&&current.type!==type)throw Error("Tipo da avaliação inválido.");
   if(!canWrite(type,current,current?"edit":"create"))throw Error("Sem permissão para registrar ou editar este relatório.");
   if(current?.conflict)throw Error("Existe uma revisão mais recente na nuvem. Reveja a avaliação antes de continuar.");
   if(expectedRevision!=null&&current&&current.revision!==expectedRevision)throw Error("A avaliação foi atualizada em outro dispositivo.");
   const copy=clone(payload);copy.id=id;
   const v={id,type,payload:copy,revision:current?.revision||0,is_mine:current?current.is_mine===true:true,evaluator_name:current?current.evaluator_name??null:evaluatorDisplayName(localEvaluator()),created_at:current?.created_at||new Date().toISOString(),updated_at:new Date().toISOString(),pending:true,baseRevision:current?.pending?current.baseRevision:current?.revision||0,legacyHash:current?.legacyHash||null,publicationEpoch:current?.pending?current.publicationEpoch||null:publicationEpoch};
   return put(v);
  }
  async function importLegacy(){
   for(const old of legacy()){
    if(!old?.id||!old.d||!old.report)continue;
    const type=old.report.contentor?"contentores":"caixas";
    if(!allowed(type)||!canWrite(type,null,"create"))continue;
    const id=await idFor(account,String(old.id)),current=items.get(id);
    // Historic records are imported once; an existing cloud revision always wins.
    if(current||retired.has(id))continue;
    const copy=clone(old);copy.id=id;copy.legacyId=String(old.id);
    await put({id,type,payload:copy,revision:0,baseRevision:0,created_at:new Date(old.at).toISOString(),updated_at:new Date(old.updatedAt||old.at).toISOString(),pending:true,is_mine:true,legacyHash:stable(copy)});
   }
  }
  async function allPages(action){
   let offset=0,pages=0,epoch=null;const rows=[];
   do{
    if(!active)throw Error("Sessão alterada.");
    const result=await request({action,offset,limit:50});
    if(!Array.isArray(result.reports))throw Error("Dados do histórico inválidos.");
    if(action==="titulation_results"){if(result.publication_enabled!==true)return [];if(!uuid.test(String(result.publication_epoch)))throw Error("Controle de publicação inválido.");if(epoch&&epoch!==result.publication_epoch)throw Error("Publicação alterada; tente novamente.");epoch=result.publication_epoch;}
    if(action==="list"&&Array.isArray(result.retired_ids))await retire(result.retired_ids);
    rows.push(...(action==="titulation_results"?result.reports.filter(r=>r?.publication===true):result.reports));const next=result.next_offset;
    if(next==null)break;if(!Number.isInteger(next)||next<=offset||++pages>10000)throw Error("Paginação inválida.");
    offset=next;
   }while(true);return rows;
  }
  async function refreshPublication(){
   if(!active||!navigator.onLine||!allowed("titulacao")||!canWrite("titulacao",null,"any"))return;
   try{const state=await request({action:"publication_status"});publicationEpoch=state?.enabled===true&&uuid.test(String(state.epoch))?state.epoch:null;}
   catch(e){if(e.status===403||e.status===400)publicationEpoch=null;else throw e;}
   if(active)await storage.put({id:"publication",key:key("publication"),account,epoch:publicationEpoch});
  }
  async function wire(){
   await load();
   if(!active||!navigator.onLine)return;
   error="";batching=true;
   try{
    if(allowed("caixas")||allowed("contentores")||allowed("titulacao")){
     // Remote snapshot first. Import only records not already in the authoritative store.
     await refreshPublication();
     const listed=await allPages("list");
     if(!active)return;
     for(const remote of listed.filter(valid)){
      if(!allowed(remote.type)||retired.has(remote.id))continue;
      const old=items.get(remote.id);
      if(!old?.pending){
       if(old&&old.revision===remote.revision&&old.updated_at===remote.updated_at&&old.evaluator_name===remote.evaluator_name&&old.is_mine===remote.is_mine)continue;
       await put({...remote,pending:false,baseRevision:remote.revision});
      }else{
       if(remote.revision!==old.baseRevision&&stable(remote.payload)===stable(old.payload))await put({...remote,pending:false,baseRevision:remote.revision});
       else if(Object.prototype.hasOwnProperty.call(remote,"evaluator_name")&&(old.evaluator_name!==remote.evaluator_name||old.is_mine!==remote.is_mine))
        await put({...old,evaluator_name:remote.evaluator_name,is_mine:remote.is_mine===true});
       // Local payload may differ only in normalized formatting. Server resolves retries and conflicts atomically.
      }
     }
     await importLegacy();
     for(const value of [...items.values()]){
      if(!active)return;
      if(!value.pending||value.conflict||value.rejected||!allowed(value.type)||!canWrite(value.type,value,value.baseRevision===0?"create":"edit"))continue;
      try{
       const saved=await request({action:"save",id:value.id,type:value.type,payload:value.payload,expected_revision:value.baseRevision,...(value.type==="titulacao"?{publication_epoch:value.publicationEpoch||null}:{})});
       if(!valid(saved.report))throw Error("Servidor não confirmou a avaliação.");
       await put({...saved.report,pending:false,baseRevision:saved.report.revision,publicationStatus:saved.publication_status});
      }catch(e){
       if(e.status===410&&e.retired_id===value.id){await retire([value.id]);continue}
       if(e.status===409){await put({...value,conflict:true,remote:e.current||null});continue}
       if(e.status===400||e.status===403||e.status===422){await put({...value,rejected:true,lastError:String(e.message||"Registro não aceito.")});continue}
       throw e;
      }
     }
    }
    if(active&&canResults()){
     let res;try{res=await allPages("titulation_results")}catch(e){if(e.status===403)res=[];else throw e;}
     projection=clone(res.filter(r=>!retired.has(r.id)));
     await storage.put({id:"projection",key:key("projection"),account,results:projection});
    }
    lastSync=Date.now();
   }catch(e){error=String(e?.message||"Sincronização pendente.").slice(0,200);}
   finally{batching=false;publish();}
  }
  async function sync(){
   if(running)return running;
   running=serial(wire).finally(()=>{running=null;publish()});return running;
  }
  async function save(type,payload,expectedRevision){
   await serial(async()=>{await load();if(type==="titulacao"&&navigator.onLine)try{await refreshPublication()}catch{}const local=await saveLocal(type,payload,expectedRevision);payload={...payload,id:local.id};});
   if(navigator.onLine)await sync();
   const item=items.get(payload.id);
   if(!item)throw Error("Avaliação excluída. Inicie uma nova avaliação.");
   if(item?.conflict)throw Object.assign(Error("Outro dispositivo atualizou a avaliação. Sua versão local foi preservada; abra o histórico."),{status:409,current:item.remote});
   if(item?.rejected)throw Error(item.lastError||"Servidor não aceitou o relatório. O registro local foi preservado.");
   return {record:clone(item.payload),synced:!item.pending,message:item.pending?"Salvo neste aparelho. Sincronização pendente.":type==="titulacao"?(item.publicationStatus==="published"?"Salvo na nuvem · resultado publicado no acompanhamento.":"Salvo na nuvem · relatório mantido no histórico, sem publicação no acompanhamento."):"Salvo na nuvem e atualizado no Vitra."};
  }
  function list(type){return [...items.values()].filter(v=>!retired.has(v.id)&&allowed(v.type)&&(!type||v.type===type)).sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at))).map(clone)}
  async function retireReport(inputId,type,expectedRevision){
   if(!active||!canRetire(type)||!allowed(type))throw Error("Você não tem autorização para excluir este relatório.");
   if(!navigator.onLine)throw Error("Conecte-se à internet para confirmar a exclusão na nuvem.");
   const id=await idFor(account,String(inputId));
   await serial(async()=>{
     await load();
     if(!active||!canRetire(type)||!allowed(type))throw Error("Sem autorização.");
     if(retired.has(id)){await retire([id]);return;}
     const current=items.get(id);
     const currentRevision=current?.localArchive?0:(current?.revision??0);
     if(current&&(current.type!==type||currentRevision!==expectedRevision))throw Object.assign(Error("A avaliação mudou. Abra o histórico e confirme a revisão atual."),{status:409});
     const result=await request({action:"retire",id,type,expected_revision:expectedRevision,confirm_id:id});
     if(!result?.ok||result.retired_id!==id)throw Error("O servidor não confirmou a exclusão.");
     await retire([id]);
   });
   if(navigator.onLine)await sync();
   return {id,retired:true};
  }
  async function useRemote(id){return serial(async()=>{const old=items.get(id);if(!old?.conflict||!old.remote||!allowed(old.type))throw Error("Revisão remota indisponível."); // Preserve local copy separately; never discard it.
   const archive={...old,id:crypto.randomUUID(),type:old.type,pending:false,conflict:true,remote:null,localArchive:true};await put(archive);return put({...old.remote,baseRevision:old.remote.revision,pending:false});});}
  return {load:()=>serial(load),sync,save,list,useRemote,retireReport,isRetired:id=>retired.has(String(id).toLowerCase()),projected:()=>active&&canResults()?clone(projection):[],status:()=>({loaded,error,lastSync,pending:[...items.values()].filter(v=>allowed(v.type)&&v.pending).length,conflicts:[...items.values()].filter(v=>allowed(v.type)&&v.conflict).length}),dispose(){active=false;items.clear();projection=[];publicationEpoch=null;}};
 }
 globalThis.VitraReportSync=Object.freeze({create,idFor,evaluatorDisplayName});
})();

/* Resultados laboratoriais confirmados na nuvem são uma camada sobre dados oficiais.
 * Os documentos/medições históricas originais não são modificados no repositório. */
(() => {
 "use strict";
 const layer=[], iso=s=>{const x=String(s||"").trim();const m=x.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?m[3]+"-"+m[2]+"-"+m[1]:/^\d{4}-\d\d-\d\d$/.test(x)?x:"";};
 const br=s=>iso(s)?iso(s).split("-").reverse().join("/"):"";
 const normalized=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
 const dateMatch=(a,b)=>{if(br(a)===br(b))return !!br(a);return /^\d\d\/\d\d$/.test(a)&&br(b).slice(0,5)===a&&iso(b).startsWith("2026-")};
 const fmt=(n,d)=>Number(n).toFixed(d).replace(".",",");
 const avg=values=>values.reduce((a,b)=>a+b,0)/values.length;
 function clear(){
  for(const p of layer.splice(0).reverse()){
   p.target.t=p.beforeT;
   if(p.had)p.dict[p.key]=p.beforeRow;else delete p.dict[p.key];
  }
 }
 function areas(){
  if(typeof A==="undefined")return [];
  const out=[];
  // Nomenclaturas do acompanhamento diário (não da classificação na recepção).
  const conditions=v=>{
   const n=normalized(v);
   if(["brs vitoria","vitoria"].includes(n))return ["Negra","Vermelha"];
   if(["arra cherry","itum 9","brs isis"].includes(n))return ["Vermelha","Rosado"];
   if(n==="sweet globe")return ["Âmbar","Verde"];
   if(["arra 15","sugar crisp","autumn crisp"].includes(n))return ["Madura","Verde"];
   return ["Amostra geral"];
  };
  const dateKey=(s,cycleId)=>{const v=iso(s);return v||(/^\d{2}\/\d{2}$/.test(s)?(String(cycleId).match(/-LEGADO-(\d{4})$/)?.[1]||"2026")+"-"+s.split("/").reverse().join("-"):"");};
  const raw=typeof titulacaoRuas==="undefined"?{}:titulacaoRuas;
  for(const [area,root] of Object.entries(A)){
   const d=root,cycleId=d?.cycleId;
   if(!d?.v||!cycleId||!iso(d.cyclePoda))continue;
   // Todas as válvulas próprias pertencem à EXPOFRUT; terceiros podem ser informados no formulário.
   const producer="EXPOFRUT",producerOptions=["EXPOFRUT"];
   out.push({area,cycleId,poda:iso(d.cyclePoda),variety:d.v,producer,producerOptions,conditions:conditions(d.v),harvestDate:iso(d.originalHarvestDate)||iso(d.f),harvestStartDate:iso(d.harvestStartDate)});
  }
  return out.sort((a,b)=>a.area.localeCompare(b.area,"pt-BR",{numeric:true}));
 }
 function apply(input){
  if(typeof A==="undefined"||typeof titulacaoRuas==="undefined")return false;
  clear();
  const seen=new Set();
  for(const wrapper of [...input].filter(x=>x?.publication===true).sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||""))||String(b.id||"").localeCompare(String(a.id||"")))){
   const r=wrapper.results||wrapper.payload||wrapper;
   if(!r||r.origin==="external"||!iso(r.date)||!iso(r.poda)||!r.area||!r.cycleId||normalized(r.producer)!=="expofrut"||!Array.isArray(r.groups)||!r.groups.length)continue;
   const root=A[r.area];if(!root)continue;
   const arc=root.cycleId===r.cycleId?null:(root.cycleHistory||[]).find(x=>x.id===r.cycleId);
   const target=arc?.data||root;if(target===root&&root.cycleId!==r.cycleId)continue;
   if(iso(target.cyclePoda)!==iso(r.poda)||normalized(target.v)!==normalized(r.variety))continue;
   const unique=r.cycleId+"|"+iso(r.date);if(seen.has(unique))continue;
   const rows=[],summary=[];let bad=false;
   for(const g of r.groups){
    if(!g.condition||!Array.isArray(g.rows)||!g.rows.length){bad=true;break;}
    const b=[],ac=[],rat=[];
    for(const v of g.rows){
     if(!v.street||![v.brix,v.att,v.ratio].every(x=>typeof x==="number"&&Number.isFinite(x))||v.att<=0||v.ratio<0){bad=true;break;}
     b.push(v.brix);ac.push(v.att);rat.push(v.ratio);
     // Keep full arithmetic precision in row values; Vitra's renderer rounds only visible cells.
     rows.push([String(v.street),String(g.condition),String(v.brix).replace(".",","),String(v.att).replace(".",","),String(v.ratio).replace(".",",")]);
    }
    if(bad)break;
    summary.push(g.condition+": Brix "+fmt(avg(b),2)+" · Acidez "+fmt(avg(ac),3)+" · Ratio "+fmt(avg(rat),2));
   }
   if(bad||!rows.length)continue;
   seen.add(unique);
   const original=(target.t||[]).find(t=>dateMatch(t[0],r.date)),label=original?.[0]||br(r.date);
   const dict=arc?.rows||titulacaoRuas,key=arc?label:(String(r.cycleId).includes("-LEGADO-")?r.area:r.cycleId)+"|"+label;
   if(arc&&!arc.rows)continue;
   layer.push({target,beforeT:target.t,dict,key,had:Object.prototype.hasOwnProperty.call(dict,key),beforeRow:dict[key]});
   const prior=dict[key]||{};
   const detail={...(prior.brixCampo?{brixCampo:prior.brixCampo}:{}),produtor:r.producer||prior.produtor||"",variedade:r.variety,poda:br(r.poda),idade:r.age,observacao:String(r.observation||""),rows,viaRelatorioVitra:true,relatorioId:wrapper.id||r.id||"",revisao:wrapper.revision||null};
   dict[key]=detail;
   target.t=[...(target.t||[]).filter(t=>!dateMatch(t[0],r.date)),[label,summary.join("|")+(r.observation?"|"+r.observation:"")]];
  }
  if(typeof render==="function"&&typeof st!=="undefined"&&st&&!document.querySelector("#panel .vag-module,#panel .vip-card,#panel .vl-module"))try{render()}catch(e){console.warn("Vitra: atualização de titulação",e)}
  return true;
 }
 window.VitraTitulationProjection={areas,apply,clear};
})();

/* VITRA · Análise de Brix e Acidez. Framework-free, offline, injectable persistence. */
(() => {
'use strict';
const api={}, esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy=x=>JSON.parse(JSON.stringify(x)), fmt=(v,n=1)=>Number.isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:n,maximumFractionDigits:n}):'—';
const fmtBrix=v=>Number.isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:12,useGrouping:false}):'—';
const fmtAcidez=v=>v>0&&v<0.1?v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:5,useGrouping:false}):fmt(v,2);
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('/'):String(v||'');
const iso=v=>/^\d{2}\/\d{2}\/\d{4}$/.test(v||'')?v.split('/').reverse().join('-'):v||'';
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Recife',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const uid=()=>globalThis.crypto?.randomUUID?.()||'tit-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const num=v=>typeof v==='number'?v:/^\d+(?:[.,]\d+)?$/.test(String(v??'').trim())?Number(String(v).replace(',','.')):NaN;
const ownProducer=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toUpperCase()==='EXPOFRUT';
const external=d=>d?.origin==='external'||(!!d?.producer&&String(d.producer).trim().toUpperCase()!=='EXPOFRUT');
const clearAssociation=d=>{d.origin='external';d.cycleId=null;d.poda=null;d.age=null;delete d.harvestDate;delete d.harvestStartDate;};
const age=(d,p)=>{const a=Date.parse(iso(d)+'T00:00:00Z'),b=Date.parse(iso(p)+'T00:00:00Z');return Number.isFinite(a-b)?Math.round((a-b)/86400000):null;};
function calculate(row,factor){
 const brix=num(row.brix),vi=num(row.vi),vf=num(row.vf),f=num(factor);
 if(![brix,vi,vf,f].every(Number.isFinite)||brix<0||brix>40||vi<0||vf<=vi||vf>1000||f!==0.15)throw Error('Informe Brix de 0 a 40 e leituras válidas; VF deve ser maior que VI.');
 if([brix,vi,vf].some(n=>Math.abs(n*1000-Math.round(n*1000))>1e-7))throw Error('Use até três casas decimais nas leituras.');
 const vg=(Math.round(vf*1000)-Math.round(vi*1000))/1000,att=Math.round(vg*1000)*15/100000,ratio=brix/att;
 if(!Number.isFinite(ratio)||att<=0)throw Error('Volume gasto e acidez devem ser positivos.');
 return {...row,street:String(row.street??'').trim(),brix,vi,vf,vg,att,ratio};
}
function validate(d){
 const isExternal=external(d),valve=String(d.area||'').trim(),producer=String(d.producer||'').trim(),variety=String(d.variety||'').trim();
 if(!d.id||!valve||valve.length>40||/[\u0000-\u001f\u007f]/.test(valve)||!producer||!variety||!/^\d{4}-\d{2}-\d{2}$/.test(d.date))throw Error('Informe válvula, produtor, variedade e data válidos.');
 if(isExternal&&ownProducer(producer))throw Error('EXPOFRUT é produtor próprio. Selecione a válvula completa na lista da fazenda.');
 if(!isExternal&&(!/^\d{2,4}[A-Z]$/.test(valve)||!d.cycleId||!d.poda||age(d.date,d.poda)===null||age(d.date,d.poda)<0||age(d.date,d.poda)>1500))throw Error('Selecione uma área própria com ciclo e poda válidos.');
 if(!d.groups?.length||d.groups.length>50)throw Error('Adicione pelo menos uma condição (máximo 50).');
 const seen=new Set();let priorVf=0;
 const groups=d.groups.map(g=>{
  const condition=String(g.condition??'').trim();if(!condition||condition.length>70)throw Error('Informe a condição de cada grupo.');
  if(seen.has(condition.toLowerCase()))throw Error('Não repita a mesma condição; adicione ruas ao grupo existente.');seen.add(condition.toLowerCase());
  if(!g.rows?.length||g.rows.length>500)throw Error('Cada condição deve ter de 1 a 500 amostras.');
  const streets=new Set();
  return {condition,rows:g.rows.map((row,i)=>{const r=calculate(row,d.factor);if(row._suggested&&!row._manualVi&&r.vi!==priorVf)throw Error('Leitura inicial automática difere da final anterior. Corrija ou escolha leitura manual.');priorVf=r.vf;if(row._manualVi)r.viMode='manual';else if(row._suggested)r.viMode='auto';if(!r.street||r.street.length>70)throw Error(condition+' · amostra '+(i+1)+': informe a rua.');if(streets.has(r.street.toLowerCase()))throw Error(condition+': rua repetida '+r.street+'.');streets.add(r.street.toLowerCase());return r;})};
 });
 const out={...d,area:valve,producer,variety,version:1,type:'titulacao',factor:num(d.factor),age:isExternal?null:age(d.date,d.poda),observation:String(d.observation||'').trim().slice(0,2000),groups};if(isExternal)clearAssociation(out);return out;
}
function rowBlank(street='',vi=''){return {street,brix:'',vi,vf:''};}
function baseline(){return Array.from({length:5},(_,i)=>rowBlank(String(1+i*8).padStart(2,'0')+' a '+String(8+i*8).padStart(2,'0'),i===0?'0,0':''));}
const C={ink:'#141414',green:'#141414',muted:'#262626',gold:'#B18D55',paper:'#F8F8F4',line:'#DDE4DC',white:'#FFFFFF',alt:'#F0F3EF',tint:'#CADFCF',warm:'#E3D1AF'};
const norm=s=>String(s??'').replace(/[\r\n\t]/g,' ').replace(/[\u2013\u2014]/g,'-').replace(/[^\x20-\x7e\xa0-\xff]/g,'?');
// Standard PDF Type1 Helvetica / Helvetica-Bold WinAnsi advance widths, in 1/1000 em.
// Use the PDF font's own metrics, rather than canvas fallback metrics, for exact centering.
const PDF_WIDTHS=[ [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500], [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556] ];
const pdfWidth=(s,size,bold=false)=>Array.from(s,c=>PDF_WIDTHS[bold?1:0][c.charCodeAt(0)-32]??556).reduce((a,b)=>a+b,0)*size/1000;
function wrapText(value,limit,size,bold,ctx){
 ctx.font=(bold?'bold ':'')+size+'px Arial, sans-serif';
 const fits=s=>Math.max(ctx.measureText(norm(s)).width,pdfWidth(norm(s),size,bold))<=limit;
 return String(value??'').split(/\r?\n/).flatMap(line=>{
  const words=line.trim().split(/\s+/),out=[];let current='';
  for(const word of words){if(!word)continue;const combined=current?current+' '+word:word;if(fits(combined)){current=combined;continue;}
   if(current){out.push(current);current='';}
   let remainder=word;
   while(!fits(remainder)){let n=1;while(n<remainder.length&&fits(remainder.slice(0,n+1)))n++;out.push(remainder.slice(0,n));remainder=remainder.slice(n);}
   current=remainder;
  }
  if(current||!out.length)out.push(current);return out;
 });
}
function reportMetadata(d,ctx){
 const own=!external(d),M=38,inner=519,top=97;
 // Keep every label centered exactly above its value, with wider columns for names.
 const columns=own?[['ÁREA',d.area,80],['VARIEDADE',d.variety,122],['PODA',date(d.poda),104],['IDADE',d.age+' dias',87],['PRODUTOR',d.producer,126]]:[['VÁLVULA',d.area,106],['VARIEDADE',d.variety,177],['PRODUTOR',d.producer,236]];
 let left=M;const fields=columns.map(([label,value,width])=>{const field={label,x:left+width/2,limit:width-20,lines:wrapText(value,width-22,11.5,true,ctx)};left+=width;return field;});
 const n=Math.max(...fields.map(f=>f.lines.length)),cardHeight=43+13*(n-1);
 return {fields,top,cardHeight,sectionY:top+cardHeight+13};
}
const SHOW_BRIX_CHART=true;
const CHART_STYLES=[{color:'#8A5117',dash:[],mark:'circle'},{color:'#165F50',dash:[4,3],mark:'square'},{color:'#455A72',dash:[2,3],mark:'diamond'}];
function brixCharts(d){
 const all=d.groups.flatMap(g=>g.rows.map(r=>r.brix)).filter(Number.isFinite);if(!all.length)return [];
 const low=Math.min(...all),high=Math.max(...all),span=Math.max(3,high-low+1),target=span/5;
 const step=[0.5,1,2,5,10,20,50].find(n=>n>=target)||50,min=Math.max(0,Math.floor((low-.5)/step)*step),max=Math.max(min+3*step,Math.ceil((high+.5)/step)*step);
 const items=[];
 // Compare at most three conditions per panel, and never connect absent measurements.
 for(let gi=0;gi<d.groups.length;gi+=3){
  const groups=d.groups.slice(gi,gi+3),bins=new Map();
  for(const g of groups)for(const r of g.rows){const key=streetKey(r.street);if(!bins.has(key))bins.set(key,{key,label:r.street,parts:streetParts(r.street)});}
  let ordered=[...bins.values()];if(ordered.every(b=>b.parts))ordered.sort((a,b)=>a.parts.start-b.parts.start||a.parts.end-b.parts.end||(a.parts.point??0)-(b.parts.point??0));if(ordered.length<2)continue;
  const series=groups.map((g,i)=>({label:g.condition,...CHART_STYLES[i],values:new Map(g.rows.map(r=>[streetKey(r.street),r.brix]))}));
  const batches=Math.ceil(ordered.length/7);
  for(let j=0;j<batches;j++){let keys=ordered.slice(j*7,(j+1)*7);items.push({kind:'chart',keys,series,min,max,step,h:142,part:batches>1?j+1:null,total:batches});}
 }return items;
}
function chartLabel(b){if(!b.parts)return b.label;const p=b.parts,z=n=>String(n).padStart(2,'0');return z(p.start)+(p.start===p.end?'':'-'+z(p.end))+(p.point?' P'+p.point:'');}
function page(d,sections,pageNum,nPages,raw=true,height=842,meta){
 const W=595,H=height,M=38,X=W-M,inner=W-2*M;let stream='';
 const canvas=document.createElement('canvas');canvas.width=W*2;canvas.height=H*2;const ctx=canvas.getContext('2d');ctx.scale(2,2);
 const f=n=>Number(n).toFixed(3),rgb=c=>[1,3,5].map(i=>f(parseInt(c.slice(i,i+2),16)/255)).join(' ');
 function rect(x,y,w,h,col,r=0){ctx.fillStyle=col;ctx.beginPath();if(r&&ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();stream+=rgb(col)+' rg '+f(x)+' '+f(H-y-h)+' '+f(w)+' '+f(h)+' re f\n';}
 function txt(v,x,y,size=10,col=C.ink,bold=false,align='left',limit=inner){
  const s=norm(v),medium=bold==='medium',heavy=bold===true;ctx.font=(heavy?'bold ':'')+size+'px Arial, sans-serif';ctx.textBaseline='alphabetic';ctx.textAlign=align;ctx.fillStyle=col;const ww=ctx.measureText(s).width;const tw=Math.min(ww,limit);ctx.fillText(s,x,y,limit);if(medium){ctx.save();ctx.strokeStyle=col;ctx.lineWidth=.2;ctx.strokeText(s,x,y,limit);ctx.restore();}const pw=pdfWidth(s,size,heavy),ptw=Math.min(pw,limit);const xx=x-(align==='center'?ptw/2:align==='right'?ptw:0);stream+=(medium?'q '+rgb(col)+' RG .2 w ':'')+rgb(col)+' rg BT /'+(heavy?'F2':'F1')+' '+f(size)+' Tf '+(medium?'2 Tr ':'0 Tr ')+f(pw?Math.min(100,100*ptw/pw):100)+' Tz '+f(xx)+' '+f(H-y)+' Td ('+s.replace(/[\\()]/g,'\\$&')+') Tj ET\n'+(medium?'Q\n':'');
 }
 function path(points,col,width=1,dash=[]){
  if(points.length<2)return;ctx.beginPath();ctx.lineWidth=width;ctx.strokeStyle=col;ctx.setLineDash(dash);ctx.moveTo(...points[0]);points.slice(1).forEach(p=>ctx.lineTo(...p));ctx.stroke();ctx.setLineDash([]);stream+=rgb(col)+' RG '+f(width)+' w ['+dash.map(f).join(' ')+'] 0 d '+f(points[0][0])+' '+f(H-points[0][1])+' m '+points.slice(1).map(p=>f(p[0])+' '+f(H-p[1])+' l').join(' ')+' S [] 0 d\n';
 }
 function mark(x,y,style){const r=2.8;if(style.mark==='circle'){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=C.white;ctx.fill();ctx.strokeStyle=style.color;ctx.lineWidth=1.15;ctx.stroke();
   const py=H-y,k=r*.55228475;stream+=rgb(C.white)+' rg '+rgb(style.color)+' RG 1.15 w '+f(x+r)+' '+f(py)+' m '+f(x+r)+' '+f(py+k)+' '+f(x+k)+' '+f(py+r)+' '+f(x)+' '+f(py+r)+' c '+f(x-k)+' '+f(py+r)+' '+f(x-r)+' '+f(py+k)+' '+f(x-r)+' '+f(py)+' c '+f(x-r)+' '+f(py-k)+' '+f(x-k)+' '+f(py-r)+' '+f(x)+' '+f(py-r)+' c '+f(x+k)+' '+f(py-r)+' '+f(x+r)+' '+f(py-k)+' '+f(x+r)+' '+f(py)+' c B\n';
  }else{
   const points=style.mark==='square'?[[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r],[x-r,y-r]]:[[x,y-r],[x+r,y],[x,y+r],[x-r,y],[x,y-r]];
   ctx.beginPath();ctx.moveTo(...points[0]);points.slice(1).forEach(p=>ctx.lineTo(...p));ctx.closePath();ctx.fillStyle=C.white;ctx.fill();ctx.strokeStyle=style.color;ctx.lineWidth=1.15;ctx.stroke();stream+=rgb(C.white)+' rg '+rgb(style.color)+' RG 1.15 w '+f(points[0][0])+' '+f(H-points[0][1])+' m '+points.slice(1).map(p=>f(p[0])+' '+f(H-p[1])+' l').join(' ')+' h B\n';
   // The colored outline remains distinct from the circle in monochrome printing.
  }
 }
 function drawChart(item,y){
  rect(M,y,inner,item.h,'#E8F0E9',7);
  txt('Brix por intervalo (°Bx)',M+12,y+17,10.5,C.green,true);
  if(item.part)txt(item.part+'/'+item.total,X-12,y+16,8,C.muted,false,'right');
  const legendWidth=Math.min(100,(inner-24)/item.series.length),legendX=X-12-item.series.length*legendWidth-(item.part?33:0);
  item.series.forEach((ser,i)=>{let sx=legendX+i*legendWidth;path([[sx,y+13],[sx+20,y+13]],ser.color,1.5,ser.dash);mark(sx+10,y+13,ser);txt(ser.label,sx+25,y+16,8.5,C.ink,false,'left',legendWidth-27);});
  const left=M+55,right=X-47,top=y+34,bottom=y+108,axisW=right-left,axisH=bottom-top;
  const xpos=i=>left+12+(item.keys.length===1?.5:i/(item.keys.length-1))*(axisW-24);
  const ypos=v=>bottom-(v-item.min)/(item.max-item.min)*axisH;
  for(let v=item.min;v<=item.max+.00001;v+=item.step){const py=ypos(v);path([[left,py],[right,py]],'#B8CABA',.7);txt(fmtBrix(v),left-8,py+3,8.5,C.muted,false,'right',29);}
  item.keys.forEach((key,i)=>{const px=xpos(i),label=chartLabel(key),usable=axisW/Math.max(1,item.keys.length-1)-5;txt(label,px,bottom+19,8.5,C.ink,false,'center',Math.min(78,usable));});
  for(const ser of item.series){let points=[];const flush=()=>{path(points,ser.color,1.65,ser.dash);points.forEach(([px,py])=>mark(px,py,ser));points=[];};
   item.keys.forEach((key,i)=>{const value=ser.values.get(key.key);if(Number.isFinite(value))points.push([xpos(i),ypos(value)]);else flush();});flush();}
  if(item.keys.length<=6&&item.series.length<=2){item.keys.forEach((key,i)=>{const points=item.series.map(ser=>({ser,value:ser.values.get(key.key)})).filter(p=>Number.isFinite(p.value)).sort((a,b)=>b.value-a.value);points.forEach((p,j)=>{const py=ypos(p.value),above=points.length===2?j===0:py>top+10;const labelY=above?py-6:Math.min(bottom+10,py+12);txt(fmtBrix(p.value),xpos(i),labelY,8.5,C.ink,true,'center',44);});});}
 }
 rect(0,0,W,H,raw?C.white:C.paper);rect(0,0,W,5,C.gold);txt('VITRA',M,28,15,C.green,true);txt('EXPOFRUT BRASIL',X,27,8.5,C.muted,true,'right');txt('CONTROLE DE QUALIDADE · LABORATÓRIO',M,46,8.5,C.ink,true);txt('Análise de Brix e Acidez',M,68,18,C.green,true);
 const count=d.groups.reduce((n,g)=>n+g.rows.length,0);txt(date(d.date)+'  ·  '+count+' amostras',M,84,9.5,C.muted);rect(M,meta.top,inner,meta.cardHeight,'#DDE9DB',7);
 meta.fields.forEach(field=>{txt(field.label,field.x,meta.top+14,8,C.muted,true,'center');field.lines.forEach((line,i)=>txt(line,field.x,meta.top+31+i*13,11.5,C.green,true,'center',field.limit));});
 let y=meta.sectionY;for(const item of sections){
  if(item.kind==='chart'){drawChart(item,y);y+=item.h+10;continue;}
  if(item.kind==='obs'){rect(M,y,inner,item.h,'#F3EFEB',7);rect(M+7,y+10,2,item.h-20,'#8E1C27',1);txt('OBSERVAÇÃO DE CAMPO',M+16,y+17,9,'#8E1C27',true);item.lines.forEach((l,i)=>txt(l,M+16,y+33+i*14,10.5,'#141414',true,'left',inner-32));y+=item.h+10;continue;}
  rect(M,y,inner,27,item.condition.toLowerCase().includes('verde')?C.tint:C.warm,6);rect(M+6,y+6,2.2,15,item.condition.toLowerCase().includes('verde')?'#165F50':'#8A5117',1);txt(item.condition.toUpperCase()+(item.cont?' (continuação)':''),M+12,y+18,10,C.green,true,'left',inner-105);txt(item.total+' amostras',X-12,y+18,9,C.green,false,'right');y+=29;
  const hs=raw?['RUA','BRIX (°Bx)','VI (mL)','VF (mL)','VG (mL)','ACIDEZ','RATIO']:['RUA','BRIX (°Bx)','ACIDEZ','RATIO'];
  const xs=raw?[M+60,M+146,M+212,M+278,M+344,M+410,M+476]:[M+75,M+220,M+355,M+465];
  hs.forEach((h,i)=>txt(h,xs[i],y+13,8,C.muted,true,'center'));y+=19;
  item.rows.forEach((r,i)=>{rect(M,y,inner,24,i%2?C.alt:C.white);const vals=raw?[r.street,fmtBrix(r.brix),fmtBrix(r.vi),fmtBrix(r.vf),fmtBrix(r.vg),fmtAcidez(r.att),fmt(r.ratio,0)]:[r.street,fmtBrix(r.brix),fmtAcidez(r.att),fmt(r.ratio,0)];vals.forEach((v,j)=>txt(v,xs[j],y+16,10.5,C.ink,j!==0,'center',j===0?105:62));y+=24;});y+=12;
 }
 if(raw){txt('Rastreabilidade: VG = VF - VI; ATT = VG × '+fmt(d.factor,2)+'; Ratio = Brix ÷ ATT.',M,H-55,8.5,C.muted);txt('Os cálculos preservam a precisão antes do arredondamento de exibição.',M,H-41,8.5,C.muted);}
 rect(M,H-30,inner,.7,C.line);txt(pageNum+' / '+nPages,X,H-15,8,C.muted,false,'right');
 return {canvas,stream};
}
function pages(d,raw){
 const measure=document.createElement('canvas').getContext('2d'),meta=reportMetadata(d,measure),sections=[],max=(raw?842-72:900-45)-meta.sectionY;let items=[],used=0;if(max<84)throw Error('Identificação extensa demais para imprimir.');
 const flush=()=>{if(items.length)sections.push(items);items=[];used=0;};const add=(i,h)=>{items.push(i);used+=h;};
 for(const g of d.groups){let pos=0;while(pos<g.rows.length){let fit=Math.floor((max-used-60)/24);if(fit<1){flush();fit=Math.floor((max-60)/24);}let rows=g.rows.slice(pos,pos+fit);add({condition:g.condition,rows,total:g.rows.length,cont:pos>0},60+rows.length*24);pos+=rows.length;if(pos<g.rows.length)flush();}}
 if(SHOW_BRIX_CHART)for(const chart of brixCharts(d)){if(used+chart.h+10>max)flush();if(chart.h+10<=max)add(chart,chart.h+10);}
 if(d.observation){const lines=wrapText(d.observation,479,10.5,true,measure),full=Math.floor((max-40)/14);while(lines.length){let fit=Math.floor((max-used-40)/14);if(fit<1||(fit<lines.length&&lines.length<=full)){flush();fit=full;}if(lines.length-fit===1&&fit>2)fit--;const ls=lines.splice(0,fit),h=30+ls.length*14;add({kind:'obs',lines:ls,h},h+10);}}
 flush();return sections.map((s,i)=>page(d,s,i+1,sections.length,raw,raw?842:Math.max(320,meta.sectionY+s.reduce((n,x)=>n+(x.kind==='obs'||x.kind==='chart'?x.h+10:60+x.rows.length*24),0)+42),meta));
}
function pdf(record){const d=validate(record),ps=pages(d,true),objects=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'],ids=[];for(const p of ps){const id=objects.length+1;ids.push(id);objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+p.stream.length+' >>\nstream\n'+p.stream+'endstream');}objects[1]='<< /Type /Pages /Kids ['+ids.map(i=>i+' 0 R').join(' ')+'] /Count '+ids.length+' >>';let out='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n',offs=[];objects.forEach((o,i)=>{offs.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});const xref=out.length;out+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offs.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return new Blob([Uint8Array.from(out,c=>c.charCodeAt(0)&255)],{type:'application/pdf'});}
async function png(record){return Promise.all(pages(validate(record),false).map(p=>new Promise((res,rej)=>p.canvas.toBlob(b=>b?res(b):rej(Error('Não foi possível gerar a imagem.')),'image/png'))));}
function nativeExport(){
 let host=null,parentCap=null;try{host=window.parent?.VitraNative||window.VitraNative;parentCap=window.parent?.Capacitor;}catch{}
 const cap=window.Capacitor?.Plugins?.VitraPdfExport||window.Capacitor?.PluginHeaders?.some?.(p=>p.name==='VitraPdfExport')?window.Capacitor:parentCap;
 const android=!!host||!!cap?.isNativePlatform?.();
 return {host,cap,android};
}
async function download(blob,name,copyImage=false){
 const isPdf=blob.type==='application/pdf',isPng=blob.type==='image/png';
 if(!isPdf&&!isPng||!blob.size)throw Error('Arquivo vazio ou formato inválido.');
 const {host,cap,android}=nativeExport(),bridge=cap?.Plugins?.VitraPdfExport;
 const channel=host?.hasFileChannel?.()&&typeof host.saveFile==='function'?((a,pick)=>host.saveFile(a,pick)):null;
 const legacy=host?.hasPdfChannel?.()&&typeof host.savePdf==='function'?((a,pick)=>host.savePdf(a,pick)):null;
 const plugin=(a,pick)=>{const method=pick?'savePdfAs':'savePdf';if(typeof bridge?.[method]==='function')return bridge[method](a);if(cap?.PluginHeaders?.some(h=>h.name==='VitraPdfExport'&&h.methods?.some(m=>m.name===method))&&typeof cap.nativePromise==='function')return cap.nativePromise('VitraPdfExport',method,a);throw Error('Canal nativo indisponível.');};
 if(channel||android){
  if(!channel)throw Error('Atualize o Vitra para a versão 10 para baixar PDF e imagem. Nenhum dado será apagado ao instalar por cima.');
  const bytes=new Uint8Array(await blob.arrayBuffer());let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));const args={filename:name,base64:btoa(bin)};
  let result=await channel(args,false),picked=false;
  if(!result?.saved&&!result?.cancelled&&/Salvar em/i.test(result?.message||'')){picked=true;result=await channel(args,true);}
  if(result?.saved===true)return (isPdf?'PDF':'Imagem')+' '+(isPdf?'salvo':'salva')+(picked?' na pasta escolhida: ':' em Downloads/VITRA: ')+(result.filename||name);
  if(result?.cancelled===true)return 'Salvamento cancelado. A avaliação permanece no histórico.';
  throw Error(result?.message||'O Android não confirmou o salvamento.');
 }
 // Capacitor plugin mocks and supported standalone PDF plugin.
 if(isPdf&&(legacy||bridge?.savePdf||cap?.PluginHeaders?.some(h=>h.name==='VitraPdfExport'))){
  const bytes=new Uint8Array(await blob.arrayBuffer());let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));const r=await (legacy||plugin)({filename:name,base64:btoa(bin)},false);
  if(r?.saved===true)return 'PDF salvo em Downloads/VITRA: '+(r.filename||name);if(r?.cancelled)return 'Salvamento cancelado.';throw Error(r?.message||'O Android não confirmou o salvamento.');
 }
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return (isPdf?'PDF':'Imagem')+' enviado'+(isPdf?'':'a')+' para download. Confira a pasta Downloads.';
}
// Keep range/point identity in the existing street field for old records and cloud compatibility.
const standardRanges=()=>Array.from({length:5},(_,i)=>({start:1+i*8,end:8+i*8,points:0}));
const streetLabel=(start,end,point,points)=>String(start).padStart(2,'0')+(start===end?'':' a '+String(end).padStart(2,'0'))+(points>0?' · Ponto '+point:'');
function streetParts(v){const m=String(v??'').trim().match(/^(?:Rua\s+)?(\d+)(?:\s*(?:a|[-–])\s*(\d+))?(?:\s*[·/–-]\s*(?:P(?:onto)?\s*)?(\d+))?$/i);return m?{start:+m[1],end:m[2]?+m[2]:+m[1],point:m[3]?+m[3]:null}:null;}
function streetKey(v){const p=streetParts(v);return p?[p.start,p.end,p.point??0].join(':'):String(v).trim().toLowerCase();}
function normalizeRanges(rs){if(!Array.isArray(rs)||!rs.length)throw Error('Inclua pelo menos uma rua ou intervalo.');const out=rs.map(r=>({start:Number(r.start),end:Number(r.kind==='street'||String(r.end??'').trim()===''?r.start:r.end),points:Number(r.points??0)}));if(out.some(r=>!Number.isInteger(r.start)||!Number.isInteger(r.end)||r.start<1||r.end<r.start||r.end>9999||!Number.isInteger(r.points)||r.points<0||r.points>5))throw Error('Informe a rua inicial, a rua final (opcional) e os pontos de 0 a 5.');const keys=out.map(r=>r.start+':'+r.end);if(new Set(keys).size!==keys.length)throw Error('Rua ou intervalo repetido. Use pontos para medir o mesmo local mais de uma vez.');return out;}
function labelsFor(rs){return normalizeRanges(rs).flatMap(r=>Array.from({length:Math.max(r.points,1)},(_,i)=>streetLabel(r.start,r.end,i+1,r.points)));}
function rangesFromRows(rows){const m=new Map();for(const r of rows){const p=streetParts(r.street);if(!p)return [];const key=p.start+':'+p.end,existing=m.get(key)||{start:p.start,end:p.start===p.end?'':p.end,points:0,originalStart:p.start,originalEnd:p.end};existing.points=Math.max(existing.points,p.point||0);m.set(key,existing);}return [...m.values()];}
function mount(root,o={}){
 if(typeof root==='string')root=document.querySelector(root);if(!root)throw Error('Contêiner não encontrado.');
 const areas=Array.isArray(o.areas)?o.areas:[],factor=o.factor??0.15;
 const fresh=()=>({id:uid(),version:1,type:'titulacao',date:today(),area:'',variety:'',poda:'',cycleId:'',producer:'',factor,factorConfirmed:!!o.factorConfirmed,age:null,observation:'',groups:[]});let d=o.record?copy(o.record):fresh();
 if(o.record&&external(d))clearAssociation(d);
 if(o.factorConfirmed===true||o.record?.factorConfirmed===true)d.factorConfirmed=true;function restoreViModes(){d.groups.forEach(g=>g.rows.forEach(r=>{delete r._suggested;delete r._manualVi;if(r.viMode==='auto')r._suggested=true;else r._manualVi=true;}));}if(o.record)restoreViModes();
 let rangeDraft=null,identityLocked=!!o.record&&!(external(d)&&ownProducer(d.producer)),notice='',busy=false,dirty=!o.record,closed=false,areaOpen=!d.area,query='',editVi=new Set();
 // O DOM de entrada é reconstruído ao editar áreas/intervalos. O atualizador
 // consulta o estado real deste formulário, não referências a inputs antigos.
 root.setAttribute('data-vitra-report-draft','');
 root.vitraReportHasUnsavedChanges=()=>!closed&&(busy||dirty||!!rangeDraft);
 function releaseUpdateGuard(){root.removeAttribute('data-vitra-report-draft');delete root.vitraReportHasUnsavedChanges;}
 const canWrite=()=>typeof o.canWrite==='function'?o.canWrite():o.canWrite!==false;const canCreate=()=>typeof o.canCreate==='function'?o.canCreate():canWrite();const canExport=()=>typeof o.canExport==='function'?o.canExport():o.canExport!==false;
 const selected=()=>!external(d)?areas.find(a=>String(a.area)===String(d.area)&&(!d.cycleId||String(a.cycleId)===String(d.cycleId))&&(!d.poda||iso(a.poda)===iso(d.poda))):undefined;
 const harvest=a=>a?(a.harvestDate||a.expectedHarvestDate||a.colheita||a.dataColheita||a.prevColheita||a.cycleHarvest||''):(d.harvestDate||'');
 const normalized=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const conditionNames=a=>Array.isArray(a?.conditions)&&a.conditions.filter(Boolean).length?[...new Set(a.conditions.filter(Boolean).map(String))]:({arra15:['Madura','Verde'],sugarcrisp:['Madura','Verde'],brsvitoria:['Negra','Vermelha'],vitoria:['Negra','Vermelha'],arracherry:['Vermelha','Rosado'],itum9:['Vermelha','Rosado'],brsisis:['Vermelha','Rosado'],sweetglobe:['Âmbar','Verde'],autumncrisp:['Madura','Verde']}[normalized(a?.variety)]||['Amostra geral']);
 const makeGroups=a=>conditionNames(a).map(condition=>({condition,rows:[]}));const hasPlan=()=>d.groups.length>0&&d.groups.every(g=>g.rows.length>0);
 const varieties=()=>[...new Set([...(Array.isArray(o.varieties)?o.varieties:[]),...areas.map(a=>a.variety),d.variety].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
 const rowHasReadings=r=>String(r.brix??'').trim()||String(r.vf??'').trim()||r._manualVi;const hasReadings=g=>g.rows.some(rowHasReadings);
 const validCount=g=>g.rows.reduce((n,r)=>{try{calculate(r,d.factor);return n+1;}catch{return n;}},0);
 const numericText=v=>typeof v==='number'?v.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:12,useGrouping:false}):v??'';
 const streetNext=i=>String(1+i*8).padStart(2,'0')+' a '+String(8+i*8).padStart(2,'0');
 const dirtyUpdate=(el,k,v)=>{if(!canWrite())return;el[k]=v;dirty=true;};
 function status(message){notice=message;const n=root.querySelector('[data-notice]');if(n)n.textContent=message;}
 const searchMatches=entered=>{const q=normalized(entered).toUpperCase();return q?areas.map((a,i)=>({a,i})).filter(({a})=>String(a.area).toUpperCase().includes(q)).sort(({a},{a:b})=>Number(String(b.area).toUpperCase()===q)-Number(String(a.area).toUpperCase()===q)||Number(iso(b.poda)<=d.date)-Number(iso(a.poda)<=d.date)||String(iso(b.poda)).localeCompare(String(iso(a.poda)))):[]};
 const identityReady=()=>!areaOpen&&!!d.area&&!!d.variety&&(external(d)?!!String(d.producer||'').trim()&&!ownProducer(d.producer):/^\d{2,4}[A-Z]$/.test(String(d.area))&&!!d.cycleId&&!!d.poda&&age(d.date,d.poda)>=0);
 const producerIssue=()=>ownProducer(d.producer)?'EXPOFRUT é produtor próprio. Selecione a válvula completa na lista da fazenda.':!String(d.producer||'').trim()?'Informe o nome do produtor externo.':'';
 function areaOptions(){
  const entered=query.trim(),q=entered.toUpperCase().replace(/\s/g,'');if(!q)return '<p class="vt-search-hint">Digite o código da válvula.</p>';
  const matches=searchMatches(entered);
  const found=matches.slice(0,6).map(({a,i})=>'<button type="button" class="vt-result-option" data-act="choose-area" data-area-index="'+i+'"><strong>'+esc(a.area)+'</strong><span>'+esc(a.variety)+' · EXPOFRUT</span><b aria-hidden="true">›</b></button>').join('');
  const other=entered.length<=40&&!/[\u0000-\u001f\u007f]/.test(entered)?'<button type="button" class="vt-result-option vt-external-option" data-act="choose-external"><strong>'+esc(entered)+'</strong><span>Outro produtor · avaliação externa</span><b aria-hidden="true">›</b></button>':'';
  const exact=matches.some(({a})=>String(a.area).toUpperCase()===q);const hint=matches.length>6?'<p class="vt-search-hint">Digite mais caracteres para filtrar.</p>':'';const reminder=matches.length&&!exact?'<p class="vt-identity-error" role="status">Código incompleto. Selecione a válvula completa da fazenda abaixo.</p>':!matches.length?'<p class="vt-identity-error" role="status">Válvula não localizada na fazenda. Confira o código; prossiga somente se for de produtor externo.</p>':'';return reminder+found+hint+(other?'<div class="vt-external-separate">'+other+'</div>':'');
 }
 function resetSampling(variety){d.groups=variety?makeGroups({variety}):[];rangeDraft=null;editVi.clear();}
 function beginExternal(valve){
  if(identityLocked||!canWrite())return false;
  if(d.groups.some(hasReadings)&&!confirm('Alterar a origem da avaliação? As leituras não salvas serão reiniciadas.'))return false;
  const oldExternal=external(d),same=oldExternal&&String(d.area)===String(valve);if(same){areaOpen=false;query='';render();return true;}
  const previousProducer=oldExternal?d.producer:'',previousVariety=oldExternal?d.variety:'';
  clearAssociation(d);Object.assign(d,{area:valve,producer:previousProducer,variety:previousVariety});resetSampling(previousVariety);dirty=true;areaOpen=false;query='';render();root.querySelector('[data-field="producer"]')?.focus();return true;
 }
 function identificationHTML(){
  const a=selected(),producer=d.producer||'',isExternal=external(d);
  const valve='<div class="vt-area-line"><span class="vt-label">Válvula</span>'+(d.area?'<div class="vt-area-selected"><strong>'+esc(d.area)+'</strong>'+(!isExternal?'<span>'+esc(d.variety)+'</span>':'')+(!identityLocked&&canWrite()?'<button type="button" class="vt-text" data-act="area-search">Alterar</button>':'')+'</div>':'')+(areaOpen?'<div class="vt-search"><input type="search" data-field="area-query" value="'+esc(query)+'" maxlength="40" autocomplete="off" placeholder="Pesquisar válvula" aria-label="Pesquisar válvula" aria-controls="vt-area-results" aria-invalid="'+String(!!query.trim()&&!searchMatches(query).some(({a})=>normalized(a.area)===normalized(query)))+'"><div id="vt-area-results" data-area-results>'+areaOptions()+'</div></div>':'')+'</div>';
  if(!d.area)return valve;
  if(isExternal)return valve+'<div class="vt-external-fields"><label>Produtor<input data-field="producer" maxlength="100" value="'+esc(producer)+'" autocomplete="off" aria-invalid="'+ownProducer(producer)+'" aria-describedby="vt-producer-issue"><small id="vt-producer-issue" class="vt-identity-error" data-producer-issue '+(!producerIssue()?'hidden':'')+'>'+esc(producerIssue())+'</small></label><label>Variedade<select data-field="external-variety"><option value="">Selecionar variedade</option>'+varieties().map(v=>'<option value="'+esc(v)+'" '+(d.variety===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label></div>';
  const meta='<div class="vt-meta vt-own-meta"><span class="vt-own-producer" data-own-producer>Produtor <b>EXPOFRUT</b></span><span>Poda <b>'+esc(date(d.poda)||'—')+'</b></span><span>Idade <b data-age>'+esc(age(d.date,d.poda)??'—')+' dias</b></span><span>Previsão de colheita <b data-harvest>'+esc(date(iso(harvest(a)))||'—')+'</b></span>'+((a?.harvestStartDate||d.harvestStartDate)?'<span>Início real da colheita <b>'+esc(date(iso(a?.harvestStartDate||d.harvestStartDate)))+'</b></span>':'')+'</div>';
  return valve+meta;
 }
 function refreshMeta(){const dateDisplay=root.querySelector('[data-date-display]');if(dateDisplay)dateDisplay.textContent=date(d.date);const n=root.querySelector('[data-age]');if(n)n.textContent=(age(d.date,d.poda)??'—')+' dias';const h=root.querySelector('[data-harvest]');if(h)h.textContent=date(iso(harvest(selected())))||'—';}
 function refreshRow(g,i){
  const r=d.groups[g]?.rows[i],host=root.querySelector('[data-row="'+g+'-'+i+'"]');if(!r||!host)return;
  const el=host.querySelector('[data-result]'),vi=host.querySelector('[data-vi-display]');
  if(vi)vi.textContent='Inicial '+(Number.isFinite(num(r.vi))?numericText(num(r.vi))+' mL':'—')+(r._manualVi&&num(r.vi)===0?' · Zerada':'');
  if(!el)return;
  try{const v=calculate(r,d.factor);el.innerHTML='<span>Gasto <b>'+esc(fmtBrix(v.vg))+' mL'+'</b></span><span>Acidez <b title="'+esc(fmtBrix(v.att))+'">'+esc(fmtAcidez(v.att))+'</b></span><span>Ratio <b title="'+esc(fmt(v.ratio,2))+'">'+esc(fmt(v.ratio,0))+'</b></span>';host.classList.add('vt-complete');}
  catch(err){const complete=['brix','vi','vf'].every(k=>String(r[k]??'').trim());const bad=Number.isFinite(num(r.vf))&&Number.isFinite(num(r.vi))&&num(r.vf)<=num(r.vi);el.innerHTML='<span class="vt-pending">'+esc(bad?'Final ≤ inicial. Zerou a bureta? Ajuste a leitura inicial.':complete?err.message:'Aguardando leituras')+'</span>';host.classList.remove('vt-complete');}
  const count=root.querySelector('[data-group-count="'+g+'"]');if(count)count.textContent=validCount(d.groups[g])+' / '+d.groups[g].rows.length+' completas';const viInput=host.querySelector('input[data-k="vi"]');if(viInput&&document.activeElement!==viInput)viInput.value=numericText(r.vi);
 }
 function refreshAll(){d.groups.forEach((g,gi)=>g.rows.forEach((_,i)=>refreshRow(gi,i)));}
 function nextRow(g,i){if(d.groups[g]?.rows[i+1])return [g,i+1];for(let k=g+1;k<d.groups.length;k++)if(!d.groups[k].skipped&&d.groups[k].rows.length)return [k,0];return null;}function priorRow(g,i){if(d.groups[g]?.rows[i-1])return d.groups[g].rows[i-1];for(let k=g-1;k>=0;k--)if(!d.groups[k].skipped&&d.groups[k].rows.length)return d.groups[k].rows.at(-1);return null;}
 function propagate(g,i){
  const next=nextRow(g,i);if(!next)return;const prev=d.groups[g].rows[i],r=d.groups[next[0]].rows[next[1]];
  if(r._manualVi)return;
  if(r._suggested||!String(r.vi??'').trim()){
    r.vi=Number.isFinite(num(prev.vf))?numericText(num(prev.vf)):'';r._suggested=true;refreshRow(...next);
  }
 }
 function manualize(g,i,v){const r=d.groups[g].rows[i];r.vi=v;r._manualVi=true;delete r._suggested;dirty=true;refreshRow(g,i);}
 function rowHTML(r,gi,i){
  const ix=gi+'-'+i,attrs=' data-g="'+gi+'" data-i="'+i+'"';
  return '<div class="vt-row" data-row="'+ix+'"><div class="vt-row-main"><div class="vt-street vt-street-fixed"><span>Rua</span><strong>'+esc(r.street)+'</strong></div><label>Brix (°Bx)<input'+attrs+' inputmode="decimal" data-k="brix" value="'+esc(numericText(r.brix))+'" autocomplete="off" placeholder="0,0"></label><label>Final (mL)<input'+attrs+' inputmode="decimal" data-k="vf" value="'+esc(numericText(r.vf))+'" autocomplete="off" placeholder="0,0"></label></div><div class="vt-row-bottom"><button type="button" class="vt-vi" data-act="edit-vi"'+attrs+' aria-expanded="'+editVi.has(ix)+'"><span data-vi-display>Inicial '+esc(numericText(r.vi)||'—')+(numericText(r.vi)?' mL':'')+'</span> <span aria-hidden="true">✎</span></button><button type="button" class="vt-text" data-act="zero"'+attrs+'>Zerar</button><small data-result></small></div>'+(editVi.has(ix)?'<div class="vt-vi-editor"><label>Leitura inicial (mL)<input'+attrs+' data-k="vi" inputmode="decimal" autocomplete="off" value="'+esc(numericText(r.vi))+'" placeholder="0,0"></label><button type="button" class="vt-text" data-act="auto-vi"'+attrs+'>Usar leitura anterior</button><button type="button" class="vt-text" data-act="edit-vi"'+attrs+'>Concluir</button></div>':'')+'</div>';
 }
 function planChoiceHTML(){if(rangeDraft)return rangesHTML();return '<section class="vt-card vt-sampling-plan"><div class="vt-heading"><h3>Plano de amostragem</h3><span class="vt-plan-label">Escolha necessária</span></div><p>Defina quantos intervalos de ruas desejar e os pontos de cada um.</p><div class="vt-plan-options"><button type="button" class="vt-plan-choice is-custom" data-act="range-open"><span class="vt-plan-symbol" aria-hidden="true">≡</span><span><strong>Definir intervalos</strong><small>Escolha a rua inicial, final e os pontos</small></span><b aria-hidden="true">›</b></button><button type="button" class="vt-plan-choice" data-act="range-preset"><span class="vt-plan-symbol" aria-hidden="true">▦</span><span><strong>Usar padrão</strong><small>Ruas 1 a 40, de 8 em 8 · sem pontos</small></span><b aria-hidden="true">›</b></button></div></section>'+rangesHTML();}
 function rangeControlsHTML(){return '<div class="vt-plan-toolbar"><button type="button" class="vt-light" data-act="range-open"><span aria-hidden="true">✎</span> Editar intervalos</button><button type="button" class="vt-primary" data-act="range-append"><span aria-hidden="true">+</span> Adicionar intervalo</button></div>';}
 function rangesHTML(){if(!rangeDraft)return '';return '<section class="vt-card vt-range-editor" tabindex="-1"><div class="vt-heading"><h3>Intervalos de ruas</h3><small>Mesmo plano para todas as condições.</small></div><p class="vt-range-empty">Rua final opcional: em branco, avalia somente a rua inicial.</p><div class="vt-range-rows">'+rangeDraft.map((r,i)=>'<div class="vt-range-item"><div class="vt-range-item-head"><span class="vt-range-type">Intervalo '+(i+1)+'</span><button type="button" class="vt-icon" data-act="range-remove" data-range-index="'+i+'" aria-label="Retirar intervalo '+(i+1)+'">×</button></div><div class="vt-range-row"><label>Rua inicial<input data-range="'+i+'" data-range-k="start" type="text" inputmode="numeric" pattern="[0-9]*" value="'+esc(r.start)+'" maxlength="4"></label><label>Rua final<input data-range="'+i+'" data-range-k="end" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="Opcional" value="'+esc(r.end)+'" maxlength="4"></label><label>Pontos<select data-range="'+i+'" data-range-k="points">'+[0,1,2,3,4,5].map(n=>'<option '+(n===Number(r.points)?'selected ':'')+'value="'+n+'">'+(n===0?'Nenhum':n)+'</option>').join('')+'</select></label></div></div>').join('')+'</div><button type="button" class="vt-light vt-range-add" data-act="range-add">+ Adicionar intervalo</button><p class="vt-range-error" data-range-error role="alert"></p><div class="vt-range-actions"><button type="button" class="vt-light" data-act="range-cancel">Cancelar</button><button type="button" class="vt-primary" data-act="range-apply" '+(!rangeDraft.length?'disabled':'')+'>Aplicar intervalos</button></div></section>'; }

 function applyRanges(){
  const normalized=normalizeRanges(rangeDraft),labels=labelsFor(normalized);if(labels.length*d.groups.length>500)throw Error('Limite total de 500 amostras por avaliação.');
  const sources=new Map(),corrected=new Map(),claimed=new Set();
  normalized.forEach((r,ix)=>{const orig=rangeDraft[ix],start=orig.originalStart,end=orig.originalEnd;
   for(let i=0;i<Math.max(r.points,1);i++){const point=r.points?i+1:0,newKey=streetKey(streetLabel(r.start,r.end,i+1,r.points));
    if(start==null||end==null)continue;const oldKey=[start,end,point].join(':');if(claimed.has(oldKey))throw Error('Intervalo de origem duplicado.');
    claimed.add(oldKey);sources.set(newKey,oldKey);if(newKey!==oldKey)corrected.set(oldKey,newKey);
   }
  });
  const existing=d.groups.flatMap(g=>g.rows).filter(rowHasReadings),transfer=existing.filter(r=>corrected.has(streetKey(r.street))),lost=existing.filter(r=>!claimed.has(streetKey(r.street)));
  if(transfer.length&&!confirm('Você corrigiu os limites de um intervalo com '+transfer.length+' leitura(s) preenchida(s). Confirme somente se essas leituras correspondem de fato ao novo intervalo. Caso não correspondam, cancele e crie outro intervalo.'))return false;
  if(lost.length&&!confirm('A configuração remove '+lost.length+' leitura(s) preenchida(s), pertencentes a intervalos ou pontos retirados. Confirma descartar somente essas leituras?'))return false;
  let previous=null;for(const g of d.groups){const old=new Map(g.rows.map(r=>[streetKey(r.street),r]));g.rows=labels.map(street=>{const key=streetKey(street),prior=old.get(sources.get(key));let r=prior?{...prior,street:key===streetKey(prior.street)?prior.street:street}:{...rowBlank(street),_suggested:true};if(!r._manualVi){r.vi=previous?Number.isFinite(num(previous.vf))?numericText(num(previous.vf)):'':'0,0';r._suggested=true;}if(!g.skipped)previous=r;return r;});}
  rangeDraft=null;editVi.clear();dirty=true;return true;
 }
 function render(){
  if(closed)return;
  
  root.innerHTML='<div class="vt">'+(o.sharedHeader?'':'<header class="vt-standalone-head"><button type="button" data-act="back" aria-label="Voltar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button><div><small>VITRA · RELATÓRIOS</small><h2>Análise de Brix e Acidez</h2></div><button type="button" data-act="home" aria-label="Tela inicial"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7M5.5 9v11h13V9M9.5 20v-6h5v6"/></svg></button></header>')+'<div class="vt-guidance"><span class="vt-lab-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v7l-6 9a1.3 1.3 0 001.1 2h13.8a1.3 1.3 0 001.1-2l-6-9V3M7.2 16h9.6"/></svg></span><p class="vt-lead">Bureta em mL: use vírgula ou ponto para decimais. Após reabastecer, toque em Zerar na próxima amostra. Brix com uma casa automática.'+(external(d)?'<span class="vt-homologacao">Avaliação externa: somente no histórico.</span>':'')+'</p></div><div class="vt-notice" role="status" data-notice>'+esc(notice)+'</div><fieldset '+(!canWrite()?'disabled':'')+'><section class="vt-card vt-identity"><div class="vt-heading"><h3>Identificação</h3><label class="vt-date">Data da análise<span class="vt-date-control"><b data-date-display>'+esc(date(d.date))+'</b><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/></svg><input type="date" lang="pt-BR" aria-label="Data da análise" data-field="date" value="'+esc(d.date)+'"></span></label></div>'+identificationHTML()+'</section>'+(identityReady()?(hasPlan()?'<div class="vt-heading vt-section-title"><h3>Amostras por condição</h3>'+'</div>'+((canWrite()&&!rangeDraft)?rangeControlsHTML():'')+rangesHTML()+d.groups.map((g,gi)=>'<section class="vt-card vt-group '+(g.skipped?'vt-skipped':'')+'"><div class="vt-heading vt-group-header"><strong class="vt-condition">'+esc(g.condition)+'</strong><span class="vt-sample-count" data-group-count="'+gi+'">'+(g.skipped?'Não avaliada':validCount(g)+' / '+g.rows.length+' completas')+'</span>'+(!identityLocked&&d.groups.length>1?'<button type="button" class="vt-text vt-skip" data-act="skip-group" data-g="'+gi+'">'+(g.skipped?'Reativar':'Não avaliar')+'</button>':'')+'</div>'+(!g.skipped?g.rows.map((r,i)=>rowHTML(r,gi,i)).join(''):'<p class="vt-skip-note">Amostra indisponível. Condição será registrada como não avaliada.</p>')+'</section>').join(''):planChoiceHTML()):'<p class="vt-search-hint">Selecione a válvula e a variedade para definir o plano de amostragem.</p>')+'<section class="vt-card vt-observation"><h3>Observação de campo <span>Opcional</span></h3><textarea data-field="observation" maxlength="2000" rows="2" aria-label="Observação de campo">'+esc(d.observation)+'</textarea><details class="vt-method" '+(!d.factorConfirmed&&canWrite()?'open':'')+'><summary>Método laboratorial</summary><small>Fator: '+esc(fmt(num(d.factor),2))+' · VG = VF − VI · ATT = VG × fator · Ratio = Brix ÷ ATT.</small>'+(!d.factorConfirmed&&canWrite()?'<label class="vt-confirm"><input type="checkbox" data-field="factor-confirmed"> Confirmo o fator do método vigente do laboratório.</label>':'<small>Fator confirmado.</small>')+'</details></section></fieldset>'+(identityReady()&&hasPlan()?'<div class="vt-actions">'+(canWrite()?'<button type="button" data-act="save" class="vt-primary">Salvar avaliação</button>':'')+(identityLocked&&canCreate()?'<button type="button" data-act="new" class="vt-new-report"><span aria-hidden="true">+</span> Nova avaliação</button>':'')+'<button type="button" data-act="preview" class="vt-light">Ver prévia</button>'+(canExport()?'<button type="button" data-act="pdf" class="vt-light">PDF</button><button type="button" data-act="png" class="vt-light">Imagem</button>':'')+'</div>':'')+'<div data-export-notice class="vt-export-notice" role="status"></div><div data-preview class="vt-preview"></div></div>';
  refreshAll();
 }
 function formatNumeric(el,e){
  let raw=el.value;if(!raw.trim()){delete el.dataset.decimal;return '';}
  if(el.dataset.k==='vi'||el.dataset.k==='vf'){
   // Whole mL unless a decimal separator was explicitly entered; no silent rescaling.
   return raw.replace('.',',').replace(/^,/,'0,');
  }
  const paste=e.inputType==='insertFromPaste'||(String(e.data||'').length>1);
  if((e.data===','||e.data==='.')&&el.dataset.decimal!=='1'){
   const before=raw.slice(0,-1).replace(/\D/g,'').replace(/^0+(?=\d)/,'')||'0';el.dataset.decimal='1';return before+',';
  }
  if(paste&&/[.,]/.test(raw)&&Number.isFinite(num(raw))){el.dataset.decimal='1';return raw.replace('.',',');}
  if(el.dataset.decimal==='1'&&/^\d+(?:[.,]\d*)?$/.test(raw))return raw.replace('.',',');
  if(/^[\d,.]+$/.test(raw)){const ds=raw.replace(/\D/g,'').replace(/^0+(?=\d)/,'').padStart(2,'0');return ds.slice(0,-1)+','+ds.slice(-1);}
  return raw;
 }
 function input(e){
  const el=e.target,k=el.dataset.k,field=el.dataset.field;if(!canWrite())return;
  if(el.dataset.range!==undefined&&rangeDraft){const r=rangeDraft[+el.dataset.range],k=el.dataset.rangeK;if(r&&['start','end','points'].includes(k))r[k]=el.value;return;}if(field==='area-query'){query=el.value;el.setAttribute('aria-invalid',String(!!query.trim()&&!searchMatches(query).some(({a})=>normalized(a.area)===normalized(query))));const r=root.querySelector('[data-area-results]');if(r)r.innerHTML=areaOptions();return;}
  if(field==='producer'){if(!external(d))return;const before=identityReady(),caret=el.selectionStart;dirtyUpdate(d,field,el.value);if(before!==identityReady()){render();const target=root.querySelector('[data-field="producer"]');target?.focus({preventScroll:true});try{target?.setSelectionRange(caret,caret)}catch{}}else{el.setAttribute('aria-invalid',String(ownProducer(d.producer)));const err=root.querySelector('[data-producer-issue]');if(err){err.textContent=producerIssue();err.hidden=!producerIssue();}}return;}
  if(field==='external-variety'){const value=el.value;if(value!==d.variety){if(d.groups.some(hasReadings)&&!confirm('Alterar a variedade? As leituras preenchidas serão reiniciadas.')){el.value=d.variety;return;}d.variety=value;resetSampling(value);dirty=true;render();}return;}if(field==='factor-confirmed'){d.factorConfirmed=el.checked;dirty=true;return;}
  if(field){dirtyUpdate(d,field,el.value);if(field==='date'){refreshMeta();const r=root.querySelector('[data-area-results]');if(r)r.innerHTML=areaOptions();}return;}
  if(!['brix','vi','vf'].includes(k))return;const g=+el.dataset.g,i=+el.dataset.i;
  if(['brix','vi','vf'].includes(k)){const v=formatNumeric(el,e);if(v!==el.value){el.value=v;try{el.setSelectionRange(v.length,v.length);}catch{}}}
  el.dataset.lastValid=el.value;if(k==='vi'){manualize(g,i,el.value);return;}
  dirtyUpdate(d.groups[g].rows[i],k,el.value);refreshRow(g,i);if(k==='vf')propagate(g,i);
 }
 function blurNumeric(e){const el=e.target,k=el.dataset.k;if(!['vi','vf'].includes(k)||!canWrite())return;const g=+el.dataset.g,i=+el.dataset.i,r=d.groups[g]?.rows[i];if(!r||!Number.isFinite(num(el.value))||Math.abs(num(el.value)*1000-Math.round(num(el.value)*1000))>1e-7)return;const v=numericText(num(el.value));el.value=v;r[k]=v;refreshRow(g,i);if(k==='vf')propagate(g,i);}
 function exportStatus(message){status(message);const n=root.querySelector('[data-export-notice]');if(n){n.textContent=message;n.scrollIntoView({block:'nearest'});}}
 function navigate(act){if(closed||busy)return false;if(dirty&&canWrite()&&(d.area||d.observation||rangeDraft||d.groups.some(hasReadings))&&!confirm('Há alterações não salvas. Sair desta avaliação?'))return false;closed=true;releaseUpdateGuard();root.removeEventListener('input',input);root.removeEventListener('focusout',blurNumeric);root.removeEventListener('click',action);(act==='home'?o.onHome||o.onBack:o.onBack)?.();return true;}
 async function action(e){
  const b=e.target.closest('[data-act]');if(!b||!root.contains(b)||busy)return;const act=b.dataset.act,g=+b.dataset.g,i=+b.dataset.i;
  if(act==='back'||act==='home'){navigate(act);return;} if(act==='new'){if(!canCreate())return;if(dirty&&!confirm('Há alterações não salvas. Começar uma nova avaliação sem salvá-las?'))return;d=fresh();identityLocked=false;rangeDraft=null;areaOpen=true;query='';editVi.clear();dirty=true;notice='';o.onNew?.();render();root.scrollIntoView({block:'start'});return;}
  if(['range-preset','range-open','range-append','range-add','range-remove','range-cancel','range-apply'].includes(act)){if(!canWrite())return;try{
   if(rangeDraft)root.querySelectorAll('[data-range][data-range-k]').forEach(el=>{const r=rangeDraft[+el.dataset.range];if(r)r[el.dataset.rangeK]=el.value;});
   const blank=()=>({start:'',end:'',points:0});
   if(act==='range-preset'){rangeDraft=standardRanges();if(!applyRanges())return;}
   else if(act==='range-open'||act==='range-append'){if(!rangeDraft)rangeDraft=rangesFromRows(d.groups.find(g=>!g.skipped)?.rows||[]);if(act==='range-append'||!rangeDraft.length)rangeDraft.push(blank());}
   else if(act==='range-add'){if(!rangeDraft)return;rangeDraft.push(blank());}
   else if(act==='range-remove'){rangeDraft.splice(+b.dataset.rangeIndex,1);}
   else if(act==='range-cancel')rangeDraft=null;
   else if(!applyRanges())return;
   render();if(['range-open','range-append','range-add'].includes(act)){const ed=root.querySelector('.vt-range-editor');(act==='range-open'?ed:ed?.querySelector('.vt-range-item:last-child'))?.scrollIntoView({block:'center',behavior:'auto'});}
  }catch(err){status(err.message);const n=root.querySelector('[data-range-error]');if(n){n.textContent=err.message;n.scrollIntoView({block:'nearest'});}}return;}
  if(act==='area-search'){if(!canWrite()||identityLocked)return;areaOpen=!areaOpen;query=areaOpen?String(d.area||''):'';render();root.querySelector('[data-field="area-query"]')?.focus();return;}
  if(act==='choose-external'){const entered=query.trim();if(searchMatches(entered).length&&!confirm('Esta busca encontrou válvulas da EXPOFRUT. Registrar exclusivamente como área de outro produtor?'))return;if(entered&&entered.length<=40&&!/[\u0000-\u001f\u007f]/.test(entered))beginExternal(entered);return;}
  if(act==='choose-area'){
   if(!canWrite()||identityLocked)return;const ar=areas[+b.dataset.areaIndex];if(!ar)return;
   if(iso(ar.poda)>d.date){status('A poda do ciclo é posterior à data da análise. Confira a data.');return;}
   const change=external(d)||String(d.area)!==String(ar.area)||String(d.cycleId)!==String(ar.cycleId);
   const repair=change&&external(d)&&ownProducer(d.producer)&&normalized(d.variety)===normalized(ar.variety)&&d.groups.some(hasReadings);
   if(repair&&!confirm('Confirma que todas as leituras já lançadas pertencem à válvula '+ar.area+'? As medições serão preservadas.'))return;
   if(change&&!repair&&d.area&&d.groups.some(hasReadings)&&!confirm('Trocar para outra área ou ciclo? Isso reinicia as leituras deste rascunho. Confirme somente se realmente deseja descartar as leituras não salvas.'))return;
   if(change&&!repair){d.groups=makeGroups(ar);editVi.clear();rangeDraft=null;}
   delete d.origin;Object.assign(d,{area:ar.area,variety:ar.variety,poda:iso(ar.poda),cycleId:ar.cycleId||'',producer:'EXPOFRUT',harvestDate:iso(harvest(ar)),harvestStartDate:iso(ar.harvestStartDate)});dirty=true;areaOpen=false;query='';render();return;

  }
  if(['skip-group','zero','edit-vi','auto-vi'].includes(act)){
   if(!canWrite())return;
   const key=g+'-'+i;
   if(act==='edit-vi'){if(editVi.has(key))editVi.delete(key);else editVi.add(key);render();if(editVi.has(key))root.querySelector('[data-row="'+key+'"] [data-k="vi"]')?.focus();return;}
   dirty=true;
   if(act==='skip-group'){
    if(identityLocked)return;const group=d.groups[g];if(!group)return;
    if(!group.skipped){if(hasReadings(group)){status('Esta condição já possui leituras. Nenhuma será descartada.');return;}if(d.groups.filter(x=>!x.skipped).length<=1){status('Pelo menos uma condição deve ser avaliada.');return;}if(!confirm('A amostra desta condição está indisponível? Registrar como não avaliada?'))return;group.skipped=true;}
    else group.skipped=false;
    let prev=null;d.groups.filter(x=>!x.skipped).forEach(x=>x.rows.forEach(r=>{if(!r._manualVi&&(r._suggested||!String(r.vi??'').trim()||r===x.rows[0])){r.vi=prev?Number.isFinite(num(prev.vf))?numericText(num(prev.vf)):'':'0,0';r._suggested=true;}prev=r;}));editVi.clear();
   }
   else if(act==='zero'){manualize(g,i,'0,0');}
   else if(act==='auto-vi'){const r=d.groups[g].rows[i],prior=priorRow(g,i);r._manualVi=false;r._suggested=true;r.vi=prior&&Number.isFinite(num(prior.vf))?numericText(num(prior.vf)):!prior?'0,0':'';}
   render();return;
  }
  busy=true;b.disabled=true;try{
   if(['pdf','png'].includes(act)&&(!canExport()||(typeof o.verifyExport==='function'&&!await o.verifyExport())))throw Error('Exportação não autorizada.');
   if(!d.factorConfirmed&&['save','pdf','png'].includes(act))throw Error('Confirme primeiro o fator do método de titulação utilizado no laboratório.');
   if(!identityReady())throw Error('Corrija a identificação da válvula e do produtor antes de continuar.');
   if(rangeDraft||!hasPlan())throw Error('Defina e aplique o plano de amostragem antes de continuar.');const skipped=d.groups.filter(g=>g.skipped).map(g=>g.condition);const skipNote=skipped.length?'Condição não avaliada (amostra indisponível): '+skipped.join(', ')+'.':'';const record=validate({...d,observation:[d.observation,skipNote].filter(Boolean).join('\n'),groups:d.groups.filter(g=>!g.skipped)});record.groups.forEach(x=>x.rows.forEach(r=>{r.viMode=r._suggested&&!r._manualVi?'auto':'manual';delete r._suggested;delete r._manualVi;}));
   if(act==='save'||(dirty&&canWrite()&&['pdf','png'].includes(act))){if(!canWrite()||typeof o.onSave!=='function')throw Error('Salvamento não autorizado.');const result=await o.onSave(record);if(result===false)throw Error('O salvamento não foi confirmado.');d=result?.record?copy(result.record):result?.id?copy(result):record;restoreViModes();dirty=false;identityLocked=true;areaOpen=false;render();status(result?.message||(result?.pending||result?.synced===false?'Avaliação salva offline; aguardando sincronização.':'Avaliação salva.'));}
   // PDF e imagem continuam salvando antes desta verificação. Se houver uma
   // publicação mais recente, nenhum artefato obsoleto sai; o registro não se perde.
   if(['preview','pdf','png'].includes(act)){
    try{await window.VitraUpdates?.ensureReportCurrent?.();}catch(err){root.querySelector('[data-preview]')?.replaceChildren();throw err;}
   }
   if(act==='preview'){const box=root.querySelector('[data-preview]');box.replaceChildren(...pages(record,false).map(p=>p.canvas));box.scrollIntoView({block:'nearest'});}
   else if(act==='pdf'){if(!canExport())throw Error('Exportação não autorizada.');const name='VITRA-titulacao-'+record.area.replace(/[^A-Za-z0-9_-]/g,'-')+'-'+record.date+'.pdf';const result=await download(pdf(record),name);exportStatus(result);}
   else if(act==='png'){if(!canExport())throw Error('Exportação não autorizada.');const blobs=await png(record),names=blobs.map((_,i)=>'VITRA-titulacao-'+record.area.replace(/[^A-Za-z0-9_-]/g,'-')+'-'+record.date+(blobs.length>1?'-'+(i+1):'')+'.png');for(let i=0;i<blobs.length;i++){const result=await download(blobs[i],names[i]);exportStatus(result);if(result.includes('cancelado'))break;}}
  }catch(err){const msg=err.message||'Não foi possível concluir a ação.';if(['preview','pdf','png'].includes(act))exportStatus(msg);else status(msg);}finally{busy=false;b.disabled=false;}
 }
 root.addEventListener('input',input);root.addEventListener('focusout',blurNumeric);root.addEventListener('click',action);render();return {getRecord:()=>copy(d),navigate,refreshPermissions:()=>render(),destroy(){closed=true;releaseUpdateGuard();root.removeEventListener('input',input);root.removeEventListener('focusout',blurNumeric);root.removeEventListener('click',action);root.replaceChildren();}};
}
Object.assign(api,{mount,labelsFor,rangesFromRows,normalizeRanges,calculate,validate,pdf,png,pages,download,age});globalThis.VitraTitulacao=api;
})();


/* END VITRA REPORTS BUNDLE */
/* VITRA | Autenticação por usuário, controle administrativo e histórico de acessos.
   Nenhuma senha, hash secreto ou chave privilegiada é enviada ao navegador.
   O servidor deve validar TODAS as ações de administrador. */
(() => {
  "use strict";
  const settings = window.VITRA_ACCESS_CONFIG || {};
  const READY = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(settings.url || "") &&
    /^sb_publishable_[A-Za-z0-9_-]+$|^eyJ[A-Za-z0-9._-]+$/.test(settings.publishableKey || "");
  const KEY = "vitra_access_session_v1", PERSISTENT_KEY = "vitra_access_device_session_v1";
  const OFFLINE_KEY = "vitra_offline_access_v1", OFFLINE_TTL = 7*24*60*60*1000;
  let offlineMode = false, refreshInFlight=null;
  const temporaryFailure=e=>!navigator.onLine||e instanceof TypeError||e?.name==="TimeoutError"||e?.name==="AbortError"||e?.temporary===true;
  function serviceError(message,status){const e=new Error(message);e.status=status;e.temporary=status===408||status===425||status===429||status>=500;return e}
  const timedFetch=async(url,options)=>{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
    try{return await fetch(url,{...options,signal:controller.signal})}finally{clearTimeout(timer)}
  };
  const calendar=window.VITRA_AGENDA;
  const fieldModuleKeys=["field","harvest","paused","finished"];
  const fieldModules=p=>p?.enabled===true&&["master","member"].includes(p.role)?fieldModuleKeys.filter(k=>p.role==="master"||p.module_access?.[k]!==false):[];
  const fieldScope=p=>fieldModules(p).join("|");
  const fieldGrant=p=>!!fieldScope(p);
  const grantFor=p=>p?.enabled===true&&(p.role==="master"||p.module_access?.agenda===true);
  const labelGrant=p=>p?.enabled===true&&(p.role==="master"||p.module_access?.labels===true);
  const sameAccount=(p,q)=>!!p?.username&&p.username===q?.username&&(p.id||null)===(q.id||null);
  let generation=0, listPending=null, lastList=null, lastSync=0;
  function resetAgenda(){
    generation++;listPending=null;lastList=null;lastSync=0;
    calendar.cache.clear();
  }
  function forgetOffline(){
    try{localStorage.removeItem(OFFLINE_KEY)}catch{}
    resetAgenda();
  }
  function offlineGrant(){
    try{
      const g=JSON.parse(localStorage.getItem(OFFLINE_KEY)||"null"),age=Date.now()-g?.verifiedAt;
      if(g?.profile?.enabled===true&&g.profile.username&&age>=0&&age<OFFLINE_TTL)return g;
    }catch{}
    return null;
  }
  const offlineProfile=()=>offlineGrant()?.profile;
  function saveOffline(p){
    if(!p?.username||p.enabled!==true)return;
    const old=offlineGrant(),same=sameAccount(p,old?.profile);
    if(!same||(!grantFor(p)&&old?.agendaKey))forgetOffline();
    try{
      const {id,username,display_name,role,module_access,action_access,report_access}=p;
      const g={profile:{id,username,display_name,role,module_access:module_access||{},report_access:Object.fromEntries(Object.entries(report_access||{}).filter(([k])=>vfTypeKeys.includes(k)).map(([k])=>[k,vfRule({...p,module_access:{...p.module_access,reports:true}},k)])),action_access:Object.fromEntries(Object.entries(action_access||{}).filter(([k,v])=>["reports_write","reports_export","reports_restore","reports_titulation"].includes(k)&&v===true)),enabled:true},verifiedAt:Date.now()};
      if(stockGrant(p))g.stockKey=(same&&stockGrant(old.profile)&&(old.stockKey||(vfOwner(p)?old.labelKey:null)))||btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
      if(perfGrant(p))g.stockIndexKey=(same&&perfGrant(old.profile)&&old.stockIndexKey)||btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
      if(labelGrant(p))g.labelKey=(same&&labelGrant(old.profile)&&old.labelKey)||btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
      if(fieldGrant(p))g.fieldKey=(same&&fieldScope(old.profile)===fieldScope(p)&&(old.fieldKey||(vfOwner(p)?old.stockKey||old.labelKey:null)))||btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
      if(grantFor(p))g.agendaKey=(same&&grantFor(old.profile)&&old.agendaKey)||btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
      localStorage.setItem(OFFLINE_KEY,JSON.stringify(g));
    }catch{forgetOffline()}
  }
  function enterOffline(){
    const profile=offlineProfile();
    if(!profile||me&&!sameAccount(profile,me))return false;
    if(offlineMode&&me)return true;
    me=profile;offlineMode=true;
    if(q(".vitra-shell.va-admin-view")||q("#panel .vl-module,#panel .vl2"))window.showHome?.();
    unlock();return true;
  }
  function lockLocal(message){offlineMode=false;session=null;me=null;remember();forgetOffline();window.VITRA_IS_MASTER=false;window.dispatchEvent(new Event("vitra:logout"));removeManagement();window.showHome?.();loginPage(message)}
  const ENDPOINT = READY ? settings.url + "/functions/v1/vitra-access" : "";
  const root = document.createElement("div");
  root.id = "vitra-access-root";
  document.body.appendChild(root);
  let session = null, me = null, userRows = [], actionCatalog = [], moduleCatalog = [], logRows = [], working = false, checkInProgress = false, managementRequestId = 0, labelAccessReserved = 0;
  const q = (selector, base = document) => base.querySelector(selector);
  const safe = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, s =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[s]));
  const stamp = (value) => value ? new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short", timeStyle: "short", timeZone: "America/Bahia"
  }) : "—";
  // A sessão autenticada pertence a este navegador, inclusive após fechar a PWA.
  const storedSession=()=>{try{const value=JSON.parse(localStorage.getItem(PERSISTENT_KEY)||"null");return value?.access_token&&value?.refresh_token?value:null}catch{return null}};
  const credentials=()=>{
    const saved=storedSession();if(saved)return saved;
    try{const old=JSON.parse(sessionStorage.getItem(KEY)||"null");return old?.access_token&&old?.refresh_token?old:null}catch{return null}
  };
  const remember=()=>{
    try{if(session)localStorage.setItem(PERSISTENT_KEY,JSON.stringify(session));else localStorage.removeItem(PERSISTENT_KEY)}catch{}
    try{if(session)sessionStorage.setItem(KEY,JSON.stringify(session));else sessionStorage.removeItem(KEY)}catch{}
  };
  const errorMessage = (e) => e && e.message || "Não foi possível concluir a operação.";
  const configError = "A autenticação está em preparação. O VITRA oficial permanece disponível sem alterações.";
  function loginPage(message = "", busy = false) {
    document.documentElement.classList.add("va-locked");
    root.innerHTML = "<div class=\"va-gate\" role=\"main\" aria-label=\"Acesso ao VITRA\">\n  <div class=\"va-frame\">\n    <aside class=\"va-scene\" aria-label=\"VITRA\">\n      <div class=\"va-brand\">\n        <div class=\"va-monogram\" aria-hidden=\"true\">V</div>\n        <div class=\"va-wordmark\"><strong>VITRA</strong><span>Sistema Integrado de Controle de Qualidade</span></div>\n      </div>\n      <div class=\"va-art\" aria-hidden=\"true\">\n        <svg viewBox=\"0 0 400 430\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n          <defs>\n            <linearGradient id=\"va-vine-stroke\" x1=\"70\" y1=\"25\" x2=\"330\" y2=\"380\" gradientUnits=\"userSpaceOnUse\">\n              <stop stop-color=\"#EED8A6\" stop-opacity=\".92\"/>\n              <stop offset=\"1\" stop-color=\"#A88D58\" stop-opacity=\".38\"/>\n            </linearGradient>\n          </defs>\n          <circle cx=\"205\" cy=\"221\" r=\"169\" stroke=\"#E3CAA0\" stroke-opacity=\".12\"/>\n          <circle cx=\"205\" cy=\"221\" r=\"132\" stroke=\"#E3CAA0\" stroke-opacity=\".12\"/>\n          <path d=\"M193 119C201 88 229 64 266 47M191 127C175 100 153 84 116 76M201 119c21 16 28 32 31 51\" stroke=\"url(#va-vine-stroke)\" stroke-width=\"3.2\" stroke-linecap=\"round\"/>\n          <path d=\"M189 106C166 53 115 43 84 59c26 40 59 57 95 61M215 100c17-56 64-83 106-71-13 50-44 75-95 78\" fill=\"#ACC9A1\" fill-opacity=\".065\" stroke=\"url(#va-vine-stroke)\" stroke-width=\"2.3\" stroke-linejoin=\"round\"/>\n          <path d=\"M118 77c23 5 44 17 60 41M318 31c-40 24-68 47-92 75\" stroke=\"#E5D0A4\" stroke-opacity=\".42\" stroke-width=\"1.5\"/>\n          <g stroke=\"url(#va-vine-stroke)\" stroke-width=\"2.7\" fill=\"#E4C898\" fill-opacity=\".045\">\n            <ellipse cx=\"177\" cy=\"165\" rx=\"41\" ry=\"45\"/>\n            <ellipse cx=\"249\" cy=\"168\" rx=\"41\" ry=\"45\"/>\n            <ellipse cx=\"140\" cy=\"236\" rx=\"41\" ry=\"45\"/>\n            <ellipse cx=\"212\" cy=\"238\" rx=\"41\" ry=\"45\"/>\n            <ellipse cx=\"283\" cy=\"236\" rx=\"41\" ry=\"45\"/>\n            <ellipse cx=\"177\" cy=\"307\" rx=\"41\" ry=\"45\"/>\n            <ellipse cx=\"248\" cy=\"310\" rx=\"41\" ry=\"45\"/>\n            <ellipse cx=\"211\" cy=\"373\" rx=\"37\" ry=\"41\"/>\n          </g>\n          <path d=\"M113 368c58 39 144 39 194 0\" stroke=\"#E3CAA0\" stroke-opacity=\".18\" stroke-width=\"1.5\"/>\n        </svg>\n      </div>\n      <div class=\"va-scene-rule\" aria-hidden=\"true\"><span></span><span></span><span></span></div>\n    </aside>\n    <div class=\"va-side\">\n      <section class=\"va-login\" aria-labelledby=\"va-login-title\">\n        <span class=\"va-login-overline\">ÁREA RESTRITA</span>\n        <h2 id=\"va-login-title\">Acesse sua conta</h2>\n        <p>Entre com seu usuário e senha.</p>\n        <form id=\"va-login-form\" autocomplete=\"on\">\n          <label class=\"va-field\" for=\"va-user\">Usuário</label>\n          <div class=\"va-input-wrap\">\n            <input class=\"va-input\" id=\"va-user\" name=\"username\" maxlength=\"32\" required autocomplete=\"username\" spellcheck=\"false\" placeholder=\"Nome de usuário\">\n          </div>\n          <div class=\"va-password-head\">\n            <label class=\"va-field\" for=\"va-password\">Senha</label>\n            <button type=\"button\" class=\"va-forgot\" id=\"va-forgot\">Esqueceu a senha?</button>\n          </div>\n          <div class=\"va-input-wrap\">\n            <input class=\"va-input va-password-input\" type=\"password\" id=\"va-password\" name=\"password\" required autocomplete=\"current-password\" placeholder=\"Digite sua senha\">\n            <button class=\"va-reveal\" type=\"button\" id=\"va-show-pass\" aria-label=\"Mostrar ou ocultar senha\">Mostrar</button>\n          </div>\n          " +
      (message ? '<div class="va-error" role="alert">' + safe(message) + '</div>' : '') +
      "\n          <button type=\"submit\" class=\"va-login-submit\" id=\"va-submit\" " +
      (!READY || busy ? ' disabled' : '') +
      ">\n            <span>" +
      (busy ? 'Verificando…' : 'Entrar') +
      "</span><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"none\" width=\"19\" height=\"19\"><path d=\"M4 12h15m-6-6 6 6-6 6\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n          </button>\n        </form>\n      </section>\n    </div>\n  </div>\n</div>";
    q("#va-show-pass").addEventListener("click", () => {
      const field = q("#va-password");
      field.type = field.type === "password" ? "text" : "password";
      q("#va-show-pass").textContent = field.type === "password" ? "Mostrar" : "Ocultar";
    });
    q("#va-login-form").addEventListener("submit", submitLogin);
    if(offlineMode&&offlineProfile()){
      const back=document.createElement("button");back.type="button";back.className="va-action";back.style.cssText="display:block;margin:14px auto 0";
      back.textContent="Voltar à consulta local";back.addEventListener("click",()=>{if(!working){unlock()}});
      q("#va-login-form").after(back);
    }
    q("#va-forgot").addEventListener("click", recoveryPage);
    if (!busy && window.matchMedia("(min-width: 801px)").matches) q("#va-user").focus();
  }
  function recoveryPage() {
    loginPage();
    q(".va-side").innerHTML = '<div class="va-login"><span class="va-badge">◇ Recuperação de acesso</span>' +
      '<h2>Redefinir senha</h2><p>Use o código de emergência que você guardou na Gestão de Acessos. Ele só pode ser utilizado uma vez.</p>' +
      '<form id="va-recovery-form">' +
      '<label class="va-field">Seu usuário<input class="va-input" name="username" autocomplete="username" required maxlength="32" placeholder="ex.: carlos.chagas"></label>' +
      '<label class="va-field">Código de recuperação<input class="va-input" name="code" autocomplete="off" required maxlength="85" placeholder="Cole seu código de emergência"></label>' +
      '<label class="va-field">Nova senha<input class="va-input" name="password" type="password" autocomplete="new-password" minlength="10" maxlength="128" required placeholder="Pelo menos 10 caracteres"></label>' +
      '<label class="va-field">Confirmar nova senha<input class="va-input" name="confirm_password" type="password" autocomplete="new-password" minlength="10" maxlength="128" required></label>' +
      '<div id="va-recovery-message" role="alert"></div>' +
      '<button class="va-login-submit" type="submit">Redefinir minha senha</button></form>' +
      '<div style="margin-top:17px;text-align:center"><button class="va-action" type="button" id="va-back-login">Voltar ao login</button></div>' +
      '<div class="va-login-footer">♢ Sem o código de emergência, a recuperação precisará ser feita pelo administrador da infraestrutura.</div></div>';
    q("#va-back-login").addEventListener("click", () => loginPage());
    q("#va-recovery-form").addEventListener("submit", async ev => {
      ev.preventDefault();
      const form = ev.currentTarget, fields = new FormData(form), btn = q('button[type="submit"]',form), msg=q("#va-recovery-message");
      if (fields.get("password") !== fields.get("confirm_password")) {
        msg.className="va-error";msg.textContent="As senhas não coincidem.";return;
      }
      btn.disabled=true;msg.className="";msg.textContent="";
      try {
        await call("recovery_reset",{username:fields.get("username"),code:fields.get("code"),password:fields.get("password")},false);
        msg.className="va-toast";
        msg.textContent="Senha redefinida. Seu código de emergência foi consumido e não poderá ser reutilizado.";
        btn.hidden=true;
        const back=q("#va-back-login");back.textContent="Entrar com a nova senha";
        form.reset();
      } catch(e) {
        msg.className="va-error";msg.textContent=errorMessage(e);
        btn.disabled=false;
      }
    });
  }
  async function call(action, payload = {}, needAuth = true) {
    if (!READY) throw new Error(configError);
    if (!navigator.onLine) throw serviceError("Sem conexão. A consulta local permanece disponível.",503);
    if (needAuth) await freshSession();
    const headers = { "Content-Type": "application/json", "apikey": settings.publishableKey };
    if (needAuth && session?.access_token) headers.Authorization = "Bearer " + session.access_token;
    const response = await timedFetch(ENDPOINT, { method: "POST", headers,
      body: JSON.stringify({ action, ...payload }), cache: "no-store" });
    let result;
    try { result = await response.json(); } catch { throw serviceError("Resposta inválida do serviço de autenticação.", response.ok?503:response.status); }
    if (!response.ok || result?.ok === false) throw serviceError(result?.message || "Acesso não autorizado.",response.status);
    return result;
  }
  async function freshSession() {
    const saved=storedSession();
    if(saved&&session&&saved.refresh_token!==session.refresh_token)session=saved;
    if (!session?.access_token || !session?.refresh_token) throw new Error("Faça login novamente.");
    if (session.expires_at && Date.now()/1000 < session.expires_at-90) return;
    if(refreshInFlight)return refreshInFlight;
    const previous=session;
    refreshInFlight=(async()=>{
      const response=await timedFetch(settings.url+"/auth/v1/token?grant_type=refresh_token",{
        method:"POST",headers:{"Content-Type":"application/json","apikey":settings.publishableKey},
        body:JSON.stringify({refresh_token:previous.refresh_token}),cache:"no-store"
      });
      const tokens=await response.json().catch(()=>null);
      if(!response.ok||!tokens?.access_token||!tokens?.refresh_token)throw serviceError("Não foi possível renovar a sessão.",response.ok?503:response.status);
      if(session!==previous)throw Error("Sessão alterada.");
      session={access_token:tokens.access_token,refresh_token:tokens.refresh_token,expires_at:tokens.expires_at||Math.floor(Date.now()/1000)+tokens.expires_in};
      remember();
    })();
    try{await refreshInFlight}finally{refreshInFlight=null}
  }
  // Reutiliza a renovação da autenticação nas leituras e gravações de áreas.
  window.VITRA_AREA_REQUEST=async(payload)=>{
    if(offlineMode||!me||!navigator.onLine)throw serviceError("Consulta local ativa. Conecte-se para sincronizar.",503);
    await freshSession();
    if(offlineMode||!me||!session?.access_token)throw Error("Acesso não autorizado.");
    const response=await timedFetch(settings.url+"/functions/v1/vitra-areas",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json",apikey:settings.publishableKey,Authorization:"Bearer "+session.access_token},body:JSON.stringify(payload)});
    const result=await response.json().catch(()=>null);
    if(!response.ok||!result?.ok)throw serviceError(result?.message||"Falha ao comunicar com o servidor.",response.ok?503:response.status);
    return result;
  };
  const canAgenda=()=>grantFor(me)&&(!offlineMode||sameAccount(me,offlineProfile())&&grantFor(offlineProfile()));
  function localKey(){
    const g=offlineGrant();
    return sameAccount(me,g?.profile)&&grantFor(g.profile)&&grantFor(me)?g.agendaKey:null;
  }
  function dropAgenda(){
    resetAgenda();
    const g=offlineGrant();
    if(g&&sameAccount(me,g.profile)){
      delete g.agendaKey;
      if(g.profile.role!=="master")g.profile.module_access.agenda=false;
      try{localStorage.setItem(OFFLINE_KEY,JSON.stringify(g))}catch{forgetOffline()}
    }
  }
  async function localAgenda(){
    const key=localKey();
    let saved;
    try{saved=await calendar.cache.read(key,OFFLINE_TTL)}catch{}
    if(!saved||key!==localKey()||!canAgenda())throw Error("Calendário sem cópia válida neste dispositivo. Conecte-se para sincronizar.");
    return {...saved,can_copy:me.role==="master"||saved.can_copy===true};
  }
  async function sendAgenda(payload,owner){
    if(!canAgenda()||offlineMode||!navigator.onLine)throw serviceError("Conecte-se para sincronizar o calendário.",503);
    await freshSession();
    if(!canAgenda()||offlineMode||!sameAccount(owner,me)||!session?.access_token)throw serviceError("Acesso não autorizado.",403);
    const response=await timedFetch(settings.url+"/functions/v1/vitra-agenda",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json",apikey:settings.publishableKey,Authorization:"Bearer "+session.access_token},body:JSON.stringify(payload)});
    const result=await response.json().catch(()=>null);
    if(!response.ok||!result?.ok)throw serviceError(result?.message||"Falha ao sincronizar a agenda.",response.ok?503:response.status);
    if(!canAgenda()||!sameAccount(owner,me))throw serviceError("Acesso à agenda revogado.",403);
    return result;
  }
  async function keepList(data,version){
    const key=localKey();
    const valid=()=>version===generation&&canAgenda()&&!!key&&key===localKey();
    lastList=data;
    try{await calendar.cache.save(key,data,valid);lastSync=Date.now();return true}
    catch{return false}
  }
  async function runAgenda(payload){
    const owner=me,version=generation,read=payload.action==="list";
    if(!canAgenda())throw serviceError("Acesso à agenda não autorizado.",403);
    if(read&&(offlineMode||!navigator.onLine))return localAgenda();
    try{
      const result=await sendAgenda(payload,owner);
      if(version!==generation||!sameAccount(me,owner))throw Error("Programação atualizada. Consulte novamente.");
      if(read){
        const data=calendar.validate(result);
        const saved=await keepList(data,version);
        if(version!==generation||!canAgenda())throw Error("Sessão alterada.");
        if(offlineMode||!navigator.onLine)return localAgenda();
        return saved?data:{...data,save_failed:true};
      }
      if(payload.action==="set"){
        const c=result.check;
        if(!c||c.cycle_id!==payload.cycle_id||c.stage!==payload.stage||c.completed!==payload.completed)throw Error("A gravação não foi confirmada.");
        // Invalidar leituras iniciadas antes da confirmação, inclusive se a tela já foi fechada.
        generation++;listPending=null;
        if(lastList){
          const checks=lastList.checks.filter(x=>x.cycle_id!==c.cycle_id||x.stage!==c.stage);
          result.save_failed=!await keepList({...lastList,checks:[...checks,c]},generation);
        }
      }
      return result;
    }catch(e){
      if(version!==generation||!sameAccount(me,owner))throw e;
      if(e.status===401||e.status===403){if(read||e.status===401)dropAgenda();throw e}
      if(read&&temporaryFailure(e)&&canAgenda())return localAgenda();
      throw e;
    }
  }
  function agendaRequest(payload){
    if(payload.action!=="list"||offlineMode||!navigator.onLine)return runAgenda(payload);
    if(!listPending){
      const current=runAgenda(payload).finally(()=>{if(listPending===current)listPending=null});
      listPending=current;
    }
    return listPending;
  }
  function prepareCalendar(){
    if(offlineMode||!navigator.onLine||!canAgenda()||q("#panel .vag-module"))return;
    agendaRequest({action:"list"}).catch(()=>{}); // A tela informa falhas, sem bloquear o restante do VITRA.
  }
  function openAgenda(){
    if(!canAgenda())return;
    managementRequestId++;labelRequestId++;stopLabelCamera();revokeLabelPhoto();
    q(".va-account")?.removeAttribute("open");
    if(!window.VITRA_AGENDA?.mount)return;
    window.showHome?.(); // Impede que a sincronização de outra área sobrescreva a agenda.
    window.markMain?.("agenda");
    const host=q("#panel");if(!host)return;
    window.VITRA_AGENDA.mount({host,api:agendaRequest,canAccess:canAgenda,canAction:key=>window.VITRA_ACTION_ALLOWED?.(key)===true,back:()=>window.showHome?.()});
    window.scrollTo?.(0,0);
  }
  function agendaNavigation(){
    if(!canAgenda()||!window.VITRA_AGENDA)return;
    const icon=window.VITRA_AGENDA.icon;
    const nav=document.createElement("div");
    nav.className="card vag-nav";nav.dataset.main="agenda";nav.tabIndex=0;
    nav.setAttribute("role","button");nav.setAttribute("aria-label","Abrir calendário de poda");
    nav.innerHTML='<b><span class="vag-nav-icon">'+icon+'</span>CALENDÁRIO DE PODA</b>';
    nav.addEventListener("click",openAgenda);nav.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openAgenda();}});
    const home=q('#cards [data-main="home"]');
    if(home)home.after(nav);else q("#cards")?.appendChild(nav);
    const tile=document.createElement("button");
    tile.type="button";tile.className="vitra-kpi vag-kpi";tile.dataset.section="agenda";tile.setAttribute("aria-label","Abrir calendário de poda");tile.setAttribute("aria-pressed","false");
    tile.innerHTML='<div class="kpi-icon">'+icon+'</div><div class="vag-kpi-copy"><strong class="vag-kpi-title">Calendário de poda</strong><span>Programação semanal</span></div><span class="vag-kpi-arrow" aria-hidden="true">›</span>';
    tile.addEventListener("click",openAgenda);q("#vitraKpis")?.appendChild(tile);
  }
  /* Índices de desempenho: somente dados publicados; nenhuma medição de duração do PDF.
     Acesso novo negado por padrão. O histórico de estoque permanece intacto. */
  // Histórico oficial integral: limite inferior vem da primeira avaliação real da fonte, sem data fixa.
  const PERF_REFERENCE_MINUTES = 384; // 06h00–15h24, menos 180 min de apoio.
  const PERF_EXTRA_MINUTES = 60, PERF_END_SECONDS = 15*3600+24*60;
  function perfAfterShift(v){
    const m=/^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(v||"").trim());
    if(!m||Number(m[1])>23||Number(m[2])>59||Number(m[3]||0)>59)return false;
    return Number(m[1])*3600+Number(m[2])*60+Number(m[3]||0)>PERF_END_SECONDS;
  }
  function perfExtraSignal(r,date){
    // Indício, não duração. Um registro após 15h24 no MESMO dia implica 1h
    // estimada. Nunca usar o encerramento do dia seguinte ou o tempo decorrido.
    if(perfAfterShift(r.time))return true;
    const end=/^(\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)$/.exec(String(r.sourceIdentification?.fimOriginal||"").trim());
    if(end)return perfISO(end[1])===date&&perfAfterShift(end[2]);
    const endDate=perfISO(r.endDate||r.timeEndDate);
    return endDate===date&&perfAfterShift(r.timeEnd);
  }
  const perfGrant = p => p?.enabled === true && (p.role === "master" || p.module_access?.performance === true);
  // Indicadores são calculados do estoque já sincronizado; não exigem solicitação remota para leitura.
  const performanceLocal=()=>offlineMode||!navigator.onLine;
  const canPerformance=()=>{
    if(!perfGrant(me))return false;
    if(!performanceLocal())return !!session?.access_token;
    const verified=offlineProfile();
    return sameAccount(me,verified)&&perfGrant(verified);
  };
  const perfState = { period:"week", date:"" };
  const perfISO = value => {
    const s=String(value||"").trim(), br=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
    const iso=br?br[3]+"-"+br[2]+"-"+br[1]:s;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return "";
    const d=new Date(iso+"T00:00:00Z");
    return !isNaN(d)&&d.toISOString().slice(0,10)===iso?iso:"";
  };
  const perfDate = d => new Date(d+"T00:00:00Z");
  const perfShift = (d,n) => {const t=perfDate(d);t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);};
  const perfFmt = (n,d=0) => Number.isFinite(n)?n.toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d}):"—";
  const perfTime = n => {
    if(!Number.isFinite(n))return "—";
    const sec=Math.round(n*60), mins=Math.floor(sec/60);
    return mins+"m "+String(sec%60).padStart(2,"0")+"s";
  };
  const perfShort = s => s.slice(8)+"/"+s.slice(5,7);
  const perfLong = s => perfShort(s)+"/"+s.slice(0,4);
  const perfEvaluator = value => {
    const v=String(value??"").trim().replace(/\s+/g," ");
    if(!v||/^(?:[-—]|n\/?a|não informado|não identificado|sem avaliador|0)$/i.test(v))return "";
    const code=/^CQ\s*[-.]?\s*(\d+)$/i.exec(v);
    return code?"CQ "+code[1].padStart(2,"0"):v;
  };
  // Adapter boundary: new stock imports (including future spreadsheets) can supply
  // date, evaluator, evaluatedBoxes, results. Legacy reports use explicit item 4.1,
  // then actually enumerated boxes; sampled count is not an evaluated-box count.
  function perfRecords(source) {
    const seen=new Set(), records=[];
    for(const r of source||[]){
      const date=perfISO(r.date), id=String(r.id??r.doc??"");
      if(!date||!id||seen.has(id))continue;
      seen.add(id);
      const details=Array.isArray(r.boxDetails)?r.boxDetails:[], listed=Array.isArray(r.boxes)?r.boxes:[];
      const explicit=String(r.sourceIdentification?.quantidadeCaixasAvaliadas??r.evaluatedBoxes??"").trim();
      const n=/^\d+$/.test(explicit)&&Number.isSafeInteger(Number(explicit))?Number(explicit):details.length||listed.filter(v=>/^Caixa\s*\d+\s*:/i.test(String(v))).length;
      const evaluator=perfEvaluator(r.sourceIdentification?.avaliador)||perfEvaluator(r.evaluator);
      // Preserve all recorded outcomes; excess is reconciliation, not a positional choice.
      const results=details.length?details.map(b=>b?.result):Array.isArray(r.results)?r.results:listed.map(v=>String(v).replace(/^Caixa\s*\d+\s*:\s*/i,""));
      const classified={approved:0,restricted:0,rejected:0};
      for(const result of results){
        const v=String(result||"").trim().toLocaleLowerCase("pt-BR");
        if(v==="aprovado"||v==="aprovada")classified.approved++;
        else if(v==="aprovado com restrição"||v==="aprovada com restrição")classified.restricted++;
        else if(v==="reprovado"||v==="reprovada")classified.rejected++;
      }
      const resultCount=classified.approved+classified.restricted+classified.rejected;
      records.push({date,evaluator,n,classified,missingResults:Math.max(0,n-resultCount),excessResults:Math.max(0,resultCount-n),extra:perfExtraSignal(r,date),stage:"stock"});
    }
    return records;
  }
  // The pilot's indices use its synchronized inspections, never the legacy PDF list.
  // Identity is independent of photos. Future sources must implement their own stage adapter.
  function perfPanoramaRecords(source){
    const adapted=(source||[]).map(r=>{
      const inspection=String(r.inspectionId??"").trim(),id=/^\d+$|^\d{1,3}(?:\.\d{3})+$/.test(inspection)?inspection.replace(/\./g,""):"";
      const end=/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2})?$/.exec(String(r.finishedAt||""));
      const n=Number(r.evaluated),valid= r.evaluated!==null&&r.evaluated!==undefined&&r.evaluated!==""&&Number.isSafeInteger(n)&&n>=0;
      if(!id||!valid)return null;
      return {id,date:r.date,time:r.time,endDate:end?.[1],timeEnd:end?.[2],evaluator:r.evaluator,evaluatedBoxes:n,
        results:(r.boxes||[]).filter(b=>["approved","restriction","rejected"].includes(b.kind)).map(b=>({approved:"Aprovada",restriction:"Aprovada com restrição",rejected:"Reprovada"})[b.kind])};
    }).filter(Boolean);
    return perfRecords(adapted);
  }
  function perfBounds(period,date){
    if(period==="week"){
      const monday=perfShift(date,-((perfDate(date).getUTCDay()+6)%7));
      return [monday,perfShift(monday,6)];
    }
    if(period==="month"){
      const start=date.slice(0,7)+"-01", next=perfDate(start);
      next.setUTCMonth(next.getUTCMonth()+1);
      return [start,perfShift(next.toISOString().slice(0,10),-1)];
    }
    return [date,date];
  }
  function perfSummarize(records,period,date){
    const [from,to]=perfBounds(period,date);
    const rows=records.filter(r=>r.stage==="stock"&&r.date>=from&&r.date<=to), days=new Map(), users=new Map();
    let boxes=0,unknown=0,unquantified=0,approved=0,restricted=0,rejected=0,missingResults=0,excessResults=0;
    for(const r of rows){
      boxes+=r.n; if(!r.n)unquantified++;
      const day=days.get(r.date)||{date:r.date,n:0};day.n+=r.n;days.set(r.date,day);
      approved+=r.classified.approved;restricted+=r.classified.restricted;rejected+=r.classified.rejected;
      missingResults+=r.missingResults||0;excessResults+=r.excessResults||0;
      if(!r.evaluator){unknown+=r.n;continue;}
      const u=users.get(r.evaluator)||{name:r.evaluator,n:0,days:new Set(),extraDays:new Set()};
      u.n+=r.n;if(r.n>0)u.days.add(r.date);if(r.extra)u.extraDays.add(r.date);users.set(r.evaluator,u);
    }
    const people=[...users.values()].sort((a,b)=>a.name.localeCompare(b.name,"pt-BR",{numeric:true})).map(u=>{const extraDays=[...u.extraDays].filter(d=>u.days.has(d)).length;return {...u,dayCount:u.days.size,extraDays,minutes:u.days.size*PERF_REFERENCE_MINUTES+extraDays*PERF_EXTRA_MINUTES};});
    const attributed=boxes-unknown, minutes=people.reduce((s,u)=>s+u.minutes,0), extraHours=people.reduce((s,u)=>s+u.extraDays,0), classified=approved+restricted+rejected;
    return {from,to,rows,days:[...days.values()].sort((a,b)=>a.date.localeCompare(b.date)),people,boxes,unknown,attributed,minutes,extraHours,unquantified,approved,restricted,rejected,classified,missingResults,excessResults};
  }
  function perfRangeLabel(p,s){
    if(p==="day")return perfLong(s.from);
    if(p==="month")return perfDate(s.from).toLocaleDateString("pt-BR",{month:"long",year:"numeric",timeZone:"UTC"});
    return perfShort(s.from)+" – "+perfLong(s.to);
  }
  const perfLatest=rs=>rs.reduce((latest,r)=>r.date>latest?r.date:latest,"");
  const perfIcon='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19h16M6 15v-4m6 4V6m6 9V9"/><path d="m4 8 5-3 5 1 6-3"/></svg>';
  function perfMarkup(root,rs,opts={}){
    const state=opts.state||perfState, allowed=opts.allowed||canPerformance, back=opts.back||(()=>window.showHome?.());
    if(!allowed()){root.remove();return;}
    const header='<div class="vip-head"><button type="button" class="vip-back" aria-label="Voltar" title="Voltar"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button><div class="vip-heading"><h2>Índices de desempenho</h2><p>'+(opts.subtitle||(performanceLocal()?"Câmara fria · Consulta offline":"Câmara fria"))+'</p></div></div>';
    const latest=perfLatest(rs),earliest=rs.reduce((min,r)=>!min||r.date<min?r.date:min,"");
    if(!latest){root.innerHTML=header+'<div class="vip-empty">Nenhuma avaliação de estoque disponível.</div>';root.querySelector(".vip-back").addEventListener("click",back);return;}
    if(!perfISO(state.date)||state.date>latest)state.date=latest;
    if(state.date<earliest)state.date=earliest;
    const months=[...new Set(rs.map(r=>r.date.slice(0,7)))].sort(),p=state.period;
    if(p==="month"&&!months.includes(state.date.slice(0,7))){const m=months.filter(x=>x<=state.date.slice(0,7)).at(-1)||months[0];state.date=rs.filter(r=>r.date.startsWith(m+"-")).reduce((max,r)=>r.date>max?r.date:max,"");}
    const s=perfSummarize(rs,p,state.date),monthIndex=months.indexOf(state.date.slice(0,7));
    const priorDisabled=p==="month"?monthIndex<=0:s.from<=earliest,nextDisabled=p==="month"?monthIndex>=months.length-1:s.to>=latest;
    const monthLabel=m=>perfDate(m+"-01").toLocaleDateString("pt-BR",{month:"long",year:"numeric",timeZone:"UTC"});
    const periodInput=p==="month"?'<select class="vip-month-select" aria-label="Escolher mês" data-perf-month>'+months.slice().reverse().map(m=>'<option value="'+m+'" '+(m===state.date.slice(0,7)?"selected":"")+'>'+safe(monthLabel(m))+'</option>').join("")+'</select>':'<label class="vip-date" title="Escolher data"><span>'+safe(perfRangeLabel(p,s))+'</span><input aria-label="Escolher data de referência" type="date" min="'+earliest+'" max="'+latest+'" value="'+state.date+'"></label>';
    const has=s.rows.length>0,rate=s.minutes>0?s.attributed*60/s.minutes:NaN,pace=s.attributed>0?s.minutes/s.attributed:NaN;
    const daily=s.days.length?s.boxes/s.days.length:NaN,maxUser=Math.max(1,...s.people.map(u=>u.n),s.unknown);
    const avg=n=>perfFmt(n,Number.isInteger(n)?0:1);
    const people=s.people.map(u=>'<div class="vip-person"><div class="vip-person-name"><strong>'+safe(u.name)+'</strong>'+(u.extraDays?'<small class="vip-extra" title="Horas extras estimadas">+'+u.extraDays+'h extra</small>':"")+'</div><div class="vip-person-qty"><strong>'+perfFmt(u.n)+'</strong><div class="vip-track" aria-hidden="true"><i style="width:'+((u.n/maxUser)*100)+'%"></i></div>'+(p!=="day"?'<small>'+avg(u.dayCount?u.n/u.dayCount:NaN)+'/dia</small>':"")+'</div><div><strong>'+perfFmt(u.minutes?u.n*60/u.minutes:NaN,2)+'</strong></div><div><strong>'+perfTime(u.n?u.minutes/u.n:NaN)+'</strong></div></div>').join("");
    const unknown=s.unknown?'<div class="vip-person vip-unassigned"><div class="vip-person-name"><strong>Sem avaliador</strong></div><div class="vip-person-qty"><strong>'+perfFmt(s.unknown)+'</strong><div class="vip-track"><i style="width:'+((s.unknown/maxUser)*100)+'%;background:#a3b1a8"></i></div></div><div>—</div><div>—</div></div>':"";
    const coverage=s.boxes?Math.round(s.attributed/s.boxes*100):0;
    const classes=[["Aprovadas",s.approved,"approved"],["Com restrição",s.restricted,"restricted"],["Reprovadas",s.rejected,"rejected"]];
    const quality=s.classified?'<div class="vip-quality-bar" aria-hidden="true">'+classes.filter(x=>x[1]>0).map(([label,n,k])=>'<i class="vip-'+k+'" style="width:'+(n/s.classified*100)+'%"></i>').join("")+'</div><div class="vip-quality-grid">'+classes.map(([label,n,k])=>'<div class="vip-quality-cell vip-'+k+'"><span>'+label+'</span><strong>'+perfFmt(n)+'</strong><small>'+perfFmt(n/s.classified*100,1)+'%</small></div>').join("")+'</div>':'<div class="vip-empty">Sem classificação registrada</div>';
    const reconciliation=s.missingResults||s.excessResults?'<p class="vip-coverage" data-perf-reconcile>'+[s.missingResults?perfFmt(s.missingResults)+' '+(s.missingResults===1?"caixa sem resultado":"caixas sem resultado"):"",s.excessResults?perfFmt(s.excessResults)+' '+(s.excessResults===1?"resultado excedente":"resultados excedentes")+' — conferir':""].filter(Boolean).join(" · ")+'</p>':"";
    const dmax=Math.max(1,...s.days.map(d=>d.n));
    const trend=s.days.length>1?'<div class="vip-trend-wrap"><h3>Caixas por dia</h3><div class="vip-trend" aria-label="Evolução das caixas por data">'+s.days.map(d=>'<div class="vip-trend-item" title="'+perfLong(d.date)+': '+d.n+' caixas"><strong>'+d.n+'</strong><i style="--vip-height:'+Math.max(d.n?3:0,Math.round(d.n/dmax*100))+'%"></i><small>'+perfShort(d.date)+'</small></div>').join("")+'</div></div>':"";
    const detailOpen=!!root.querySelector(".vip-details[open]");
    root.innerHTML=header+
      '<div class="vip-control"><div class="vip-segments" role="group" aria-label="Período">'+[["day","Dia"],["week","Semana"],["month","Mês"]].map(([v,label])=>'<button type="button" data-perf-period="'+v+'" aria-pressed="'+(p===v)+'" class="'+(p===v?"vip-selected":"")+'">'+label+'</button>').join("")+'</div>'+
      '<div class="vip-date-control"><button type="button" data-perf-step="-1" aria-label="Período anterior" '+(priorDisabled?"disabled":"")+'>‹</button>'+periodInput+'<button type="button" data-perf-step="1" aria-label="Próximo período" '+(nextDisabled?"disabled":"")+'>›</button></div></div>'+
      (has?'<div class="vip-metrics"><div class="vip-volume"><span>Caixas avaliadas</span><strong data-vip-total>'+perfFmt(s.boxes)+'</strong></div><div class="vip-metric"><span>Caixas / dia</span><strong data-vip-daily>'+avg(daily)+'</strong></div><div class="vip-metric" title="Estimativa comparativa pela jornada de referência, não horas efetivas de ponto"><span>Caixas / hora (ref.)</span><strong data-vip-rate>'+perfFmt(rate,2)+'</strong></div><div class="vip-metric vip-pace"><span>Tempo estimado / caixa</span><strong data-vip-pace>'+perfTime(pace)+'</strong></div></div>'+
      '<div class="vip-section-heading"><h3>Comparativo por avaliador</h3>'+(s.extraHours?'<span class="vip-extra-summary" data-vip-extra title="Horas extras estimadas no período">+'+s.extraHours+'h extra</span>':"")+'</div>'+
      '<div class="vip-person-grid"><div class="vip-person vip-person-head"><span>Avaliador</span><span>Caixas</span><span>Caixas/h</span><span>Tempo/cx</span></div>'+people+unknown+'</div>'+
      (s.unknown||s.unquantified?'<p class="vip-coverage">'+(s.unknown?coverage+'% das caixas atribuídas a avaliadores; tempos calculados somente sobre esse subconjunto. ':'')+(s.unquantified?s.unquantified+' relatório(s) sem total de caixas avaliado.':"")+'</p>':"")+
      '<details class="vip-details" '+(detailOpen?"open":"")+'><summary>Detalhar período <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="vip-detail-body"><div class="vip-quality-heading"><h3>Resultado das caixas</h3><div class="vip-detail-meta"><span><b>'+perfFmt(s.rows.length)+'</b> relatórios</span><span><b>'+(s.excessResults?perfFmt(s.classified):perfFmt(s.classified)+'/'+perfFmt(s.boxes))+'</b> '+(s.excessResults?"resultados informados":"classificadas")+'</span></div></div>'+quality+reconciliation+trend+'</div></details>':
      '<div class="vip-empty"><strong>Sem avaliações neste período</strong><span>Escolha outra data.</span></div>');
    root.querySelector(".vip-back").addEventListener("click",back);
    root.querySelectorAll("[data-perf-period]").forEach(b=>b.addEventListener("click",()=>{state.period=b.dataset.perfPeriod;perfMarkup(root,rs,opts);}));
    root.querySelectorAll("[data-perf-step]").forEach(b=>b.addEventListener("click",()=>{
      const step=Number(b.dataset.perfStep);if(p==="month"){const target=months[monthIndex+step];if(!target)return;state.date=rs.filter(r=>r.date.startsWith(target+"-")).reduce((max,r)=>r.date>max?r.date:max,"");}
      else state.date=perfShift(state.date,step*(p==="week"?7:1));
      if(state.date>latest)state.date=latest;
      if(state.date<earliest)state.date=earliest;
      perfMarkup(root,rs,opts);
    }));
    const dateInput=root.querySelector("input[type=date]");
    dateInput?.addEventListener("change",()=>{if(perfISO(dateInput.value)&&dateInput.value>=earliest&&dateInput.value<=latest){state.date=dateInput.value;perfMarkup(root,rs,opts);}});
    root.querySelector("[data-perf-month]")?.addEventListener("change",e=>{const month=e.target.value;if(months.includes(month)){state.date=rs.filter(r=>r.date.startsWith(month+"-")).reduce((max,r)=>r.date>max?r.date:max,"");perfMarkup(root,rs,opts);}});
    root.querySelector(".vip-date")?.addEventListener("click",()=>{try{dateInput?.showPicker?.()}catch{}});
  }
  function performanceBlock(host){
    if(!canPerformance()||!host)return;
    const root=document.createElement("section");root.className="vip-card";root.setAttribute("aria-label","Índices de desempenho");
    host.appendChild(root);
    root.innerHTML='<div class="vip-empty">Consultando índices…</div>';
    void acquireStock("index").then(r=>updateOfficialPerformance(root,r)).catch(e=>{
      if(!root.isConnected||!canPerformance())return;
      root.innerHTML='<div class="vip-head"><button type="button" class="vip-back" aria-label="Voltar">‹</button><div class="vip-heading"><h2>Índices de desempenho</h2><p>Câmara fria</p></div></div><div class="vip-empty">'+safe(e.message)+'</div>';
      root.querySelector(".vip-back")?.addEventListener("click",()=>window.showHome?.());
    });
  }
  function showPerformance(owner){
    if(!sameAccount(me,owner)||!canPerformance())return;
    window.showHome?.();window.markMain?.("performance");
    const host=q("#panel");if(!host)return;host.innerHTML="";performanceBlock(host);
    window.scrollTo?.(0,0);
  }
  function openPerformance(){
    if(!canPerformance())return;
    const owner=me;
    if(performanceLocal()){showPerformance(owner);return;}
    call("me").then(info=>{
      if(!sameAccount(me,owner))return;
      if(!sameAccount(info.profile,owner)||info.profile?.enabled!==true){lockLocal("Sessão encerrada. Entre novamente.");return;}
      if(!perfGrant(info.profile)){me=info.profile;saveOffline(me);window.showHome?.();unlock();return;}
      saveOffline(info.profile);
      showPerformance(owner);
    }).catch(err=>{
      if(!sameAccount(me,owner))return;
      if(temporaryFailure(err)&&enterOffline()){showPerformance(owner);return;}
      if(err.status===401||err.status===403)lockLocal("Sessão encerrada. Entre novamente.");
      else if(q("#panel .vip-card"))window.showHome?.();
    });
  }
  function performanceNavigation(){
    if(!canPerformance())return;
    const nav=document.createElement("div");nav.className="card vip-nav";nav.dataset.main="performance";nav.tabIndex=0;
    nav.setAttribute("role","button");nav.setAttribute("aria-label","Abrir Índices de desempenho");
    nav.innerHTML='<b><span class="vip-nav-icon">'+perfIcon+'</span>ÍNDICES DE DESEMPENHO</b>';
    nav.addEventListener("click",openPerformance);nav.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openPerformance();}});
    const home=q('#cards [data-main="home"]');if(home)home.after(nav);else q("#cards")?.appendChild(nav);
    const tile=document.createElement("button");
    tile.type="button";tile.className="vitra-kpi vip-kpi";tile.dataset.section="performance";
    tile.setAttribute("aria-label","Abrir Índices de desempenho");tile.setAttribute("aria-pressed","false");
    tile.innerHTML='<span class="kpi-icon">'+perfIcon+'</span><span class="vip-kpi-label">Índices de desempenho</span><svg class="vip-kpi-arrow" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
    tile.addEventListener("click",openPerformance);q("#vitraKpis")?.appendChild(tile);
  }

  async function submitLogin(ev) {
    ev.preventDefault();
    if (working || !READY) return;
    working = true;
    const username = q("#va-user").value.trim().toLowerCase();
    const password = q("#va-password").value;
    q("#va-submit").disabled = true;
    q("#va-submit").textContent = "Verificando acesso…";
    try {
      const data = await call("login", { username, password }, false);
      if (!data.session?.access_token || !data.profile?.username || data.profile.enabled!==true) throw new Error("Sessão inválida.");
      session = data.session;
      remember();
      me = data.profile; offlineMode=false; saveOffline(me);
      unlock();
    } catch (e) {
      if(temporaryFailure(e)&&offlineMode&&offlineProfile()){unlock();return;}
      const msg = /fetch/i.test(errorMessage(e)) ? "Não foi possível conectar ao serviço. Tente novamente." : errorMessage(e);
      loginPage(msg);
      q("#va-user").value = username;
    } finally { working = false; }
  }
  function removeManagement(preserveReports=false) {
    q("#cards .va-admin-nav")?.remove();
    q("#cards .vl-nav")?.remove();
    q("#cards .vag-nav")?.remove();
    q("#cards .vip-nav")?.remove();
    q("#cards .vf-report-nav")?.remove();
    q("#vitraKpis .vf-report-kpi")?.remove();
    q("#vitraKpis .vip-kpi")?.remove();
    if(!canPerformance())q("#panel .vip-card")?.remove();
    q("#vitraKpis .vag-kpi")?.remove();
    stopLabelCamera();
    revokeLabelPhoto();
    q(".va-account")?.remove();
    const modal=q("#va-management-modal");if(!preserveReports||!(modal?.classList.contains("vf-dialog")&&!modal?.classList.contains("vp-test-dialog")||modal?.classList.contains("vp-test-dialog")&&vpAllowed()))modal?.remove();
  }
  // A single brand and account menu, reparented at the desktop breakpoint.
  const desktopLayout=window.matchMedia("(min-width:901px)");
  function placeDesktopHeader(){
    const shell=q(".vitra-shell"),sidebar=q(".vitra-sidebar");
    if(!shell||!sidebar)return;
    let header=q(".vitra-desktop-header",shell);
    if(!header){header=document.createElement("header");header.className="vitra-desktop-header";header.setAttribute("aria-label","Cabeçalho do VITRA");shell.prepend(header);}
    const brand=q(".sidebar-logo",shell),account=q(".va-account",shell);
    if(desktopLayout.matches){
      if(brand&&brand.parentNode!==header)header.prepend(brand);
      if(account&&account.parentNode!==header)header.appendChild(account);
    }else{
      if(brand&&brand.parentNode!==sidebar)sidebar.prepend(brand);
      if(account&&account.parentNode!==sidebar)sidebar.appendChild(account);
    }
  }
  desktopLayout.addEventListener("change",placeDesktopHeader);
  // Relatórios — conta titular e colaboradores com concessão explícita.
  // Histórico local permanece separado por conta; sem autorização implícita.
  const vfOwner=p=>p?.role==="master"&&p.username==="carlos.chagas";
  const vfTypeKeys=["caixas","contentores","titulacao"];
  const vfNoRule=()=>({view:false,create:false,edit:"none",download:false,share:false});
  const vfFullRule=()=>({view:true,create:true,edit:"all",download:true,share:true});
  // Missing matrix entries are legacy grants, never a permission to access future report types.
  function vfRule(p,type,ignoreModule=false){
    if(!p?.enabled)return vfNoRule();
    if(vfOwner(p))return vfFullRule();
    if(p.role!=="member"||!vfTypeKeys.includes(type)||(!ignoreModule&&p.module_access?.reports!==true))return vfNoRule();
    if(Object.prototype.hasOwnProperty.call(p.report_access||{},type)){
      const r=p.report_access[type]||{},view=r.view===true;
      return {view,create:view&&r.create===true,edit:view&&["own","all"].includes(r.edit)?r.edit:"none",download:view&&r.download===true,share:view&&r.share===true};
    }
    const a=p.action_access||{},view=type!=="titulacao"||a.reports_titulation===true,write=view&&a.reports_write===true;
    return {view,create:write,edit:write?"all":"none",download:view,share:view&&a.reports_export===true};
  }
  const vfDeleteGrant=(p,type)=>p?.enabled===true&&(vfOwner(p)||vfRule(p,type).view===true&&vfTypeKeys.includes(type)&&p.action_access?.["reports_delete_"+type]===true);
  const vfGrant=p=>p?.enabled===true&&(vfOwner(p)||p.role==="member"&&p.module_access?.reports===true);
  const vfAction=(key,p=me)=>vfGrant(p)&&(vfOwner(p)||(key==="reports_write"?vfTypeKeys.some(t=>{const r=vfRule(p,t);return r.create||r.edit!=="none";}):key==="reports_titulation"?vfRule(p,"titulacao").view:key==="reports_export"?vfTypeKeys.some(t=>vfRule(p,t).share):false));
  const vfLocal=()=>offlineMode||!navigator.onLine;
  const vfAllowed=()=>vfGrant(me)&&(vfLocal()?sameAccount(me,offlineProfile())&&vfGrant(offlineProfile()):!!session?.access_token);
  const vfProfile=()=>vfLocal()?offlineProfile():me;
  const vfActionAllowed=key=>vfAllowed()&&vfAction(key,vfProfile());
  const vfTypeAllowed=(type,op,record,p=vfProfile())=>{
    if(!vfAllowed())return false;const r=vfRule(p,type);
    if(!r.view)return false;
    if(op==="delete")return !vfLocal()&&vfDeleteGrant(p,type);
    if(op==="edit")return r.edit==="all"||(r.edit==="own"&&record?.is_mine===true);
    if(op==="any")return r.create||r.edit!=="none";
    if(op==="create")return r.create;
    return r[op]===true;
  };
  async function vfVerify(owner,key,type=null,record=null){
    const can=(p)=>type?vfTypeAllowed(type,key,record,p):key==="view"||vfAction(key,p);
    const locallyAllowed=()=>sameAccount(owner,me)&&vfAllowed()&&can(vfProfile());
    if(!locallyAllowed())return false;
    if(vfLocal())return true;
    try{
      // Pending local creations have no server row yet; verify fresh permission
      // without treating a local draft as another person's cloud record.
      const localOnlyEdit=type&&key==="edit"&&record?.revision===0&&record?.is_mine===true;
      const info=await call("reports_permission",{operation:localOnlyEdit?"view":key,...(type?{report_type:type}:{}),...(key==="edit"&&!localOnlyEdit&&record?.id?{report_id:record.id}:{})});
      return locallyAllowed()&&sameAccount(owner,info.profile)&&vfGrant(info.profile)&&can(info.profile);
    }catch(err){
      if(temporaryFailure(err)&&sameAccount(owner,me)&&enterOffline())return locallyAllowed();
      if((err.status===401||err.status===403)&&sameAccount(owner,me)){
        if(err.status===401){lockLocal("Sessão encerrada. Entre novamente.");return false;}
        // Never broaden or destroy unrelated per-type rights on one denial.
        const g=offlineGrant();if(g&&sameAccount(g.profile,owner)){if(vfOwner(owner)){forgetOffline();await checkSession();return false;}
          if(type){const denied=vfRule(g.profile,type);if(key==="view")Object.assign(denied,vfNoRule());else if(key==="edit")denied.edit="none";else if(["create","download","share"].includes(key))denied[key]=false;g.profile.report_access={...(g.profile.report_access||{}),[type]:denied};}
          else if(key==="view")g.profile.module_access.reports=false;else delete g.profile.action_access?.[key];
          try{localStorage.setItem(OFFLINE_KEY,JSON.stringify(g));}catch{forgetOffline()}}
        await checkSession();
      }
      return false;
    }
  }
  function reportsNavigation(){
    if(!vfAllowed())return;
    const icon='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8m-8 4h6"/></svg>';
    const nav=document.createElement("div");nav.className="card vf-report-nav";nav.dataset.main="reports";nav.tabIndex=0;
    nav.setAttribute("role","button");nav.setAttribute("aria-label","Abrir Relatórios");
    nav.innerHTML='<b><span class="vf-report-nav-icon">'+icon+'</span>RELATÓRIOS</b>';
    nav.addEventListener("click",openFormsPilot);nav.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openFormsPilot();}});
    const sibling=q("#cards .vip-nav")||q("#cards .vag-nav")||q('#cards [data-main="home"]');
    if(sibling)sibling.after(nav);else q("#cards")?.appendChild(nav);
    const tile=document.createElement("button");tile.type="button";tile.className="vitra-kpi vf-report-kpi";tile.dataset.section="reports";
    tile.setAttribute("aria-label","Abrir Relatórios");tile.setAttribute("aria-haspopup","dialog");tile.setAttribute("aria-pressed","false");
    tile.innerHTML='<span class="kpi-icon">'+icon+'</span><span class="vf-report-label">Relatórios</span><svg class="vf-report-arrow" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
    tile.addEventListener("click",openFormsPilot);q("#vitraKpis")?.appendChild(tile);
  }
  const vfClasses=["Campesita","Exportação","Extra A","Extra"];
  const vfVarieties=["Arra 15","Arra Cherry","Autumn Crisp","BRS Ísis","BRS Núbia","BRS Vitória","Itum 9","Melodia","Sugar Crisp","Sweet Globe","Timpson"];
  const vfPacks=["Cumbuca 500 g","Cumbuca 250 g","Caixa 8 kg","Caixa 4,5 kg","Outra"];
  const vfNum=v=>typeof v==="number"?v:/^\d{1,3}(?:[.,]\d{1,4})?$/.test(String(v).trim())?Number(String(v).replace(",",".")):NaN;
  // Escala decimal comum à validação do servidor (até quatro casas históricas).
  // A entrada atual continua com duas casas para % e três para kg.
  const vfScale=10000;
  const vfTicks=v=>{const n=vfNum(v),scaled=n*vfScale,t=Math.round(scaled);return Number.isFinite(n)&&Number.isSafeInteger(t)&&Math.abs(scaled-t)<=1e-7?t:NaN;};
  const vfValid=v=>{const t=vfTicks(v);return Number.isFinite(t)&&t>=0&&t<=100*vfScale;};
  const vfPct=n=>n.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})+"%";
  const vfKg=n=>n.toLocaleString("pt-BR",{minimumFractionDigits:3,maximumFractionDigits:3})+" kg";
  const vfAvg=rs=>rs.length?rs.reduce((s,r)=>s+vfTicks(r.value),0)/vfScale/rs.length:NaN;
  const vfWeighted=rs=>{
    const netTicks=rs.reduce((s,r)=>s+vfTicks(r.net),0),looseTicks=rs.reduce((s,r)=>s+vfTicks(r.loose),0);
    return {net:netTicks/vfScale,loose:looseTicks/vfScale,mean:netTicks>0?100*looseTicks/netTicks:NaN};
  };
  const vfDate=()=>new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Recife",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const vfContainer=d=>d.mode==="contentor";
  const vfGroupLabel=(d,l)=>vfContainer(d)?"Contentores":d.mode==="box"?"Linha "+l.lineNo+" · "+l.cls:d.mode==="class"?vfClasses[l.line-1]:"Linha "+l.line;
  const vfId=(b,i)=>String(b.boxNumber??i+1).padStart(2,"0");
  const vfIdValid=(l,b,i)=>/^\d{1,3}$/.test(vfId(b,i))&&+vfId(b,i)>0&&l.boxes.every((x,j)=>j===i||+vfId(x,j)!==+vfId(b,i));
  function vfWeight(b){
    const fullTicks=vfTicks(b.full??""),emptyTicks=vfTicks(b.empty??""),looseTicks=vfTicks(b.loose??""),netTicks=fullTicks-emptyTicks;
    const valid=[fullTicks,emptyTicks,looseTicks].every(t=>Number.isFinite(t)&&t>=0&&t<=999*vfScale)&&fullTicks>0&&netTicks>0&&looseTicks<=netTicks;
    return {full:fullTicks/vfScale,empty:emptyTicks/vfScale,loose:looseTicks/vfScale,net:netTicks/vfScale,value:valid?100*looseTicks/netTicks:NaN,valid};
  }
  function vfRow(d,l,b,i){
    const weight=vfContainer(d)?vfWeight(b):null;
    return {...b,...(weight||{}),line:l.line,index:vfId(b,i),cls:d.mode==="box"?l.cls:d.mode==="class"?vfGroupLabel(d,l):b.cls||d.cls,pack:b.pack||d.pack,valid:vfIdValid(l,b,i)&&(weight?weight.valid:vfValid(b.value))};
  }
  function vfReport(d){
    const active=d.lines.filter(l=>l.count>0);
    const rows=active.flatMap(l=>l.boxes.map((b,i)=>vfRow(d,l,b,i)));
    const groups=active.map(l=>({line:l.line,lineNo:l.lineNo,cls:l.cls,label:vfGroupLabel(d,l),rows:rows.filter(r=>r.line===l.line)}));
    const contentor=vfContainer(d),totals=contentor?vfWeighted(rows):{net:0,loose:0,mean:vfAvg(rows)};
    return {mode:d.mode,contentor,rows,groups,...totals,max:rows.length?Math.max(...rows.map(r=>vfNum(r.value))):NaN,min:rows.length?Math.min(...rows.map(r=>vfNum(r.value))):NaN};
  }
  function vfShared(r){
    const shared={byClass:r.mode==="class"||r.mode==="box",cls:"",pack:""};if(r.contentor)return shared;
    for(const k of ["cls","pack"]){if(k==="cls"&&shared.byClass)continue;const counts=new Map();for(const b of r.rows)counts.set(b[k],(counts.get(b[k])||0)+1);const top=[...counts].sort((a,b)=>b[1]-a[1])[0];shared[k]=top&&top[1]>r.rows.length/2?top[0]:"";}
    shared.hasExceptions=r.rows.some(b=>(shared.cls&&b.cls!==shared.cls)||(shared.pack&&b.pack!==shared.pack));
    return shared;
  }
  const vfSpecific=(b,shared)=>[!shared.byClass&&b.cls!==shared.cls?b.cls:"",b.pack!==shared.pack?b.pack:""].filter(Boolean).join(" · ");
  const vfContext=shared=>[shared.cls,shared.pack].filter(Boolean).join(" · ");
  const vfClassMeans=r=>r.mode==="box"?[...new Set(r.rows.map(b=>b.cls))].map(cls=>{const rows=r.rows.filter(b=>b.cls===cls);return {cls,count:rows.length,mean:vfAvg(rows)};}):[];
  function vfText(d,r){
    const shared=vfShared(r),context=vfContext(shared);
    const label=v=>String(v||"").replace(/[\r\n\t]+/g," ").trim();
    const meta=[label(d.variety),d.area?"Área "+label(d.area):"",d.origin==="external"?label(d.producer):""].filter(Boolean).join(" · ");
    const header=["*VITRA | DEGRANA POR "+(r.contentor?"CONTENTOR":"CAIXA")+"*",d.date,...(meta?[meta]:[]),...(context?[(shared.hasExceptions?"Padrão: ":"")+context]:[]),""];
    if(r.contentor)return [...header,...r.rows.flatMap(b=>["*Contentor "+b.index+" | "+vfPct(b.value)+"*","Cheio: "+vfKg(b.full)+" · Vazio: "+vfKg(b.empty),"Peso da uva: "+vfKg(b.net),"Degrana: "+vfKg(b.loose),""]),"*RESULTADO GERAL*","Contentores avaliados: "+r.rows.length,"Peso total da uva: "+vfKg(r.net),"Degrana total: "+vfKg(r.loose),"*Percentual geral: "+vfPct(r.mean)+"*"].join("\n");
    return [...header,...r.groups.flatMap(g=>["*"+(r.mode==="class"?g.label.toUpperCase():g.label)+"* · "+g.rows.length+(g.rows.length===1?" caixa":" caixas"),...g.rows.map(b=>"Caixa "+b.index+" — "+vfPct(b.value===undefined?NaN:vfNum(b.value))+(vfSpecific(b,shared)?" ("+vfSpecific(b,shared)+")":"")),...(g.rows.length>1?["_Média"+(r.mode==="line"?" da linha":"")+": "+vfPct(vfAvg(g.rows))+"_"]:[]),""]),...(vfClassMeans(r).length>1?["*MÉDIAS POR CLASSIFICAÇÃO*",...vfClassMeans(r).map(c=>c.cls+": "+vfPct(c.mean)+" ("+c.count+(c.count===1?" caixa)":" caixas)")),""]:[]),"*RESULTADO GERAL*","Caixas avaliadas: "+r.rows.length,"*Média de degrana: "+vfPct(r.mean)+"*"].join("\n");
  }
  // PDF vetorial e pesquisável, com a mesma composição visual da imagem.
  function vfPdf(d,r){
    const pages=vfVisualPages(d,r),objects=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'],ids=[];
    for(const page of pages){
      const {pdf,width,height}=page.vfVector,scale=Math.min(595/width,842/height),left=(595-width*scale)/2,top=842-height*scale;
      const stream='q '+scale.toFixed(5)+' 0 0 '+scale.toFixed(5)+' '+left.toFixed(2)+' '+top.toFixed(2)+' cm\n'+pdf+'Q\n',id=objects.length+1;ids.push(id);
      objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
    }
    objects[1]='<< /Type /Pages /Kids ['+ids.map(i=>i+' 0 R').join(' ')+'] /Count '+ids.length+' >>';
    let out='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n',offs=[0];objects.forEach((o,i)=>{offs.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});const xref=out.length;out+='xref\n0 '+offs.length+'\n0000000000 65535 f \n'+offs.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offs.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
    return new Blob([Uint8Array.from(out,c=>c.charCodeAt(0)&255)],{type:'application/pdf'});
  }
  // Exportação visual local, sem enviar a avaliação para serviços externos.
  function vfVisualPages(d,r){
    // A4 virtual page: one renderer for the raster preview and vector PDF, with dynamic identity height.
    const W=720,H=1018,margin=45,inner=W-2*margin,scale=1.5,bodyEnd=936;
    const C={paper:"#ffffff",dark:"#183e31",green:"#1a5a46",ink:"#141414",muted:"#495950",gold:"#af8d58",line:"#d8e0d9",tint:"#e4eee4",alt:"#f5f7f5",warm:"#f4eadc",blue:"#e8eef3",rose:"#f3e9e6"};
    const shared=vfShared(r),context=vfContext(shared),sections=[];
    const measure=document.createElement("canvas").getContext("2d");
    const norm=v=>String(v??"").replace(/[\r\n\t]+/g," ").trim();
    // Wrap at real word and character boundaries rather than squeezing long identity values.
    const wrap=(value,limit,size=14,bold=true)=>{
      measure.font=(bold?"700 ":"500 ")+size+"px Arial, sans-serif";const lines=[];let line="";
      const width=v=>measure.measureText(v).width,cap=limit*.94;
      for(const word of norm(value).split(/\s+/).filter(Boolean)){
        if(line&&width(line+" "+word)<=cap){line+=" "+word;continue;}
        if(line){lines.push(line);line="";}
        if(width(word)<=cap){line=word;continue;}
        for(const ch of word){if(line&&width(line+ch)>cap){lines.push(line);line="";}line+=ch;}
      }
      if(line)lines.push(line);return lines;
    };
    const dataFields=[[d.origin==="external"?"VÁLVULA":"ÁREA",d.area,92],["VARIEDADE",d.variety,152],["DATA",d.date,120],["PRODUTOR",d.producer,266]].filter(f=>norm(f[1]));
    const totalWeight=dataFields.reduce((n,f)=>n+f[2],0);
    let metaLeft=margin;const fields=dataFields.map(([label,value,weight])=>{
      const width=inner*weight/totalWeight,field={label,center:metaLeft+width/2,width,lines:wrap(value,width-20)};metaLeft+=width;return field;
    });
    const metaTop=91,metaH=40+17*Math.max(0,...fields.map(f=>f.lines.length-1)),contextLines=context?wrap((shared.hasExceptions?"Padrão predominante: ":"Padrão: ")+context,inner-12,12,false):[];
    const heroTop=metaTop+metaH+12+contextLines.length*16,heroH=72,bodyTop=heroTop+heroH+19;
    const groupPalette=label=>({Campesita:[C.tint,"#236345"],Exportação:[C.blue,"#385a77"],"Extra A":[C.warm,"#8a5117"],Extra:[C.rose,"#854a41"]}[label]||[C.tint,C.green]);
    let items=[],used=0;
    const flush=()=>{if(items.length)sections.push(items);items=[];used=0;};
    const fits=h=>used+h<=bodyEnd-bodyTop;
    const add=item=>{items.push(item);used+=item.height;};
    if(r.contentor){
      const newTable=()=>add({kind:"contentorHead",height:42});
      newTable();for(const row of r.rows){if(!fits(31)){flush();newTable();}add({kind:"contentor",row,height:31});}
    }else{
      const means=vfClassMeans(r);
      if(means.length>1&&means.some(m=>r.groups.filter(g=>g.rows.some(b=>b.cls===m.cls)).length>1))add({kind:"classSummary",means,height:25+Math.ceil(means.length/2)*36+10});
      for(const g of r.groups){
        let started=false,continuation=false;
        for(const row of g.rows){
          const info=vfSpecific(row,shared),lines=info?wrap(info,inner-200,13,false):[],rowHeight=Math.max(30,lines.length*16+12),headHeight=54;
          if(!fits(rowHeight+(started?0:headHeight))){if(started)continuation=true;flush();started=false;}
          if(!started){add({kind:"group",g,continuation,height:headHeight});started=true;}
          add({kind:"box",row,lines,height:rowHeight});
        }
      }
    }
    flush();if(!sections.length)sections.push([]);
    const units=(n,contentor)=>n+" "+(contentor?(n===1?"contentor":"contentores"):(n===1?"caixa":"caixas"));
    return sections.map((page,pageIndex)=>{
      const canvas=document.createElement("canvas");canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);const x=canvas.getContext("2d");x.scale(scale,scale);let pdf="";
      const f=n=>Number(n).toFixed(3),rgb=c=>[1,3,5].map(i=>f(parseInt(c.slice(i,i+2),16)/255)).join(" ");
      const clean=v=>String(v).replace(/[\r\n\t]+/g," ").replace(/[\u2013\u2014]/g,"-").replace(/[^\x20-\x7e\xa0-\xff]/g,"?");
      const win=v=>clean(v).replace(/[\\()]/g,ch=>"\\"+ch);
      const widths=[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]];
      const pdfWidth=(v,size,bold)=>[...clean(v)].reduce((acc,c)=>acc+widths[bold?1:0][c.charCodeAt(0)],0)*size/1000;
      const rect=(l,t,w,h,fill,radius=0)=>{
        x.fillStyle=fill;x.beginPath();if(radius&&x.roundRect)x.roundRect(l,t,w,h,radius);else x.rect(l,t,w,h);x.fill();
        const y=H-t-h;pdf+=rgb(fill)+' rg ';
        if(radius){const r=Math.min(radius,w/2,h/2),k=r*.55228475;const P=(a,b)=>f(a)+' '+f(b);pdf+=P(l+r,y)+' m '+P(l+w-r,y)+' l '+P(l+w-r+k,y)+' '+P(l+w,y+r-k)+' '+P(l+w,y+r)+' c '+P(l+w,y+h-r)+' l '+P(l+w,y+h-r+k)+' '+P(l+w-r+k,y+h)+' '+P(l+w-r,y+h)+' c '+P(l+r,y+h)+' l '+P(l+r-k,y+h)+' '+P(l,y+h-r+k)+' '+P(l,y+h-r)+' c '+P(l,y+r)+' l '+P(l,y+r-k)+' '+P(l+r-k,y)+' '+P(l+r,y)+' c h f\n';}
        else pdf+=f(l)+' '+f(y)+' '+f(w)+' '+f(h)+' re f\n';
      };
      const text=(v,l,t,size,color=C.ink,weight=500,align="left",maxWidth)=>{
        const plain=clean(v),bold=weight>=650,available=Math.max(1,align==="right"?l-margin:align==="center"?2*Math.min(l-margin,W-margin-l):W-margin-l),limit=Math.min(available,maxWidth||available);
        x.fillStyle=color;x.font=weight+" "+size+"px Arial, sans-serif";x.textAlign=align;x.textBaseline="middle";x.fillText(plain,l,t,limit);
        const width=pdfWidth(plain,size,bold),drawWidth=Math.min(width,limit),tx=l-(align==="right"?drawWidth:align==="center"?drawWidth/2:0),tz=width?100*drawWidth/width:100;
        pdf+=rgb(color)+' rg BT /'+(bold?'F2':'F1')+' '+f(size)+' Tf '+f(tz)+' Tz '+f(tx)+' '+f(H-t-size*.34)+' Td ('+win(plain)+') Tj ET\n';
      };
      const rule=(l,t,w)=>rect(l,t,w,1,C.line);

      const right=W-margin,mid=margin+inner/2;
      rect(0,0,W,H,C.paper);
      // Quiet, consistent brand and a single technical title.
      rect(margin,26,inner,3,C.gold);text("VITRA",margin,45,18,C.ink,750);
      text("CONTROLE DE QUALIDADE",right,46,11,C.muted,650,"right");
      text(r.contentor?"Degrana por contentor":"Degrana por caixa",margin,71,26,C.ink,750);
      rect(margin,metaTop,inner,metaH,C.tint,7);
      fields.forEach(field=>{
        text(field.label,field.center,metaTop+12,10,C.muted,700,"center",field.width-16);
        field.lines.forEach((line,i)=>text(line,field.center,metaTop+29+17*i,14,C.ink,700,"center",field.width-16));
      });
      contextLines.forEach((line,i)=>text(line,mid,metaTop+metaH+13+i*16,12,C.muted,500,"center",inner-12));
      // A distinct primary KPI, with three clear, moderate supporting colors.
      const heroW=201,gap=6,otherW=(inner-heroW-3*gap)/3;
      rect(margin,heroTop,heroW,heroH,C.dark,7);
      text(r.contentor?"PERCENTUAL GERAL":"MÉDIA GERAL",margin+heroW/2,heroTop+17,11,"#ffffff",700,"center",heroW-20);
      text(vfPct(r.mean),margin+heroW/2,heroTop+46,28,"#ffffff",750,"center",heroW-20);
      const metrics=r.contentor?[["AMOSTRA",units(r.rows.length,true),C.tint],["PESO DA UVA",vfKg(r.net),C.blue],["DEGRANA",vfKg(r.loose),C.warm]]:[["AMOSTRA",units(r.rows.length,false),C.tint],["MENOR",vfPct(r.min),C.blue],["MAIOR",vfPct(r.max),C.warm]];
      metrics.forEach(([label,value,tint],i)=>{const left=margin+heroW+gap+i*(otherW+gap);rect(left,heroTop,otherW,heroH,tint,7);text(label,left+otherW/2,heroTop+18,11,C.muted,700,"center",otherW-12);text(value,left+otherW/2,heroTop+46,17,C.ink,700,"center",otherW-12);});
      const contentCols=[margin+43,margin+139,margin+245,margin+351,margin+457,margin+569];let boxCols=[margin+inner*.25,mid,margin+inner*.75];
      let y=bodyTop,rowNo=0;
      for(const item of page){
        if(item.kind==="classSummary"){
          text("MÉDIAS POR CLASSIFICAÇÃO",margin,y+9,12,C.ink,750);
          const cellW=(inner-8)/2;
          item.means.forEach((m,i)=>{const l=margin+(i%2)*(cellW+8),t=y+25+Math.floor(i/2)*36,[tint,accent]=groupPalette(m.cls);
            rect(l,t,cellW,31,tint,5);rect(l+5,t+7,2.5,17,accent,1);
            text(m.cls,l+14,t+15,13,C.ink,650,"left",cellW-150);
            text(units(m.count,false),l+cellW-80,t+15,11,C.muted,500,"right",80);text(vfPct(m.mean),l+cellW-10,t+15,15,C.ink,750,"right",68);
          });y+=item.height;continue;
        }
        if(item.kind==="contentorHead"){
          text("RESULTADOS POR CONTENTOR",margin,y+9,12,C.ink,750);rect(margin,y+19,inner,23,C.tint,4);
          const headers=["Contentor","Cheio (kg)","Vazio (kg)","Uva (kg)","Degrana (kg)","Degrana (%)"];
          headers.forEach((v,i)=>text(v,contentCols[i],y+30.5,11,C.muted,700,"center",i===0?78:100));rowNo=0;y+=item.height;continue;
        }
        if(item.kind==="group"){
          const g=item.g,y0=y+3,[tint,accent]=groupPalette(g.cls||g.label);
          rect(margin,y0,inner,28,tint,5);rect(margin+6,y0+6,3,16,accent,1);
          text(g.label+(item.continuation?" (continuação)":""),margin+15,y0+14,14,C.ink,700,"left",inner-228);
          text(units(g.rows.length,false),right-120,y0+14,11,C.muted,500,"right",92);
          text("Média "+vfPct(vfAvg(g.rows)),right-12,y0+14,14,C.ink,750,"right",106);
          const detailed=g.rows.some(b=>vfSpecific(b,shared));boxCols=detailed?[margin+43,mid,right-59]:[margin+inner*.25,mid,margin+inner*.75];
          text("Caixa",boxCols[0],y0+40,11,C.muted,700,"center",78);
          if(detailed)text("Identificação complementar",boxCols[1],y0+40,11,C.muted,700,"center",inner-200);
          text("Degrana (%)",boxCols[2],y0+40,11,C.muted,700,"center",108);
          rule(margin,y0+50,inner);rowNo=0;y+=item.height;continue;
        }
        const b=item.row;
        if(rowNo++%2===1)rect(margin,y,inner,item.height,C.alt);
        if(item.kind==="contentor"){
          text(String(b.index),contentCols[0],y+15.5,14,C.ink,700,"center",78);
          [b.full,b.empty,b.net,b.loose].forEach((v,i)=>text(vfKg(v).replace(/\s*kg$/i,""),contentCols[i+1],y+15.5,14,C.ink,650,"center",100));
          text(vfPct(b.value),contentCols[5],y+15.5,15,C.ink,750,"center",105);
        }else{
          text(String(b.index),boxCols[0],y+item.height/2,14,C.ink,700,"center",78);
          item.lines.forEach((line,i)=>text(line,boxCols[1],y+item.height/2+(i-(item.lines.length-1)/2)*16,13,C.ink,500,"center",inner-200));
          text(vfPct(vfNum(b.value)),boxCols[2],y+item.height/2,15,C.ink,750,"center",108);
        }
        rule(margin,y+item.height-1,inner);y+=item.height;
      }
      // Retain the exact mathematical meaning and repeat pagination, without duplicating the brand.
      text(r.contentor?"Cálculo: degrana total ÷ peso total da uva × 100.":"Cálculo: média aritmética dos percentuais das caixas avaliadas.",margin,H-62,11,C.muted,500,"left",inner);rule(margin,H-47,inner);
      text("Página "+(pageIndex+1)+" de "+sections.length,right,H-27,11,C.muted,600,"right");
      canvas.vfVector={pdf,width:W,height:H};return canvas;
    });
  }
  // Mobile decimal keypad: type raw centesimal percentages or gram weights.
  function vfMask(input,places,event){
    const raw=String(input.value||"").trim();if(!raw){input.value="";return "";}
    let digits;
    const explicit=(event?.inputType==="insertFromPaste"||String(event?.data||"").length>1||!event?.inputType)&&/^\d+[.,]\d{1,4}$/.test(raw);
    if(explicit){const [whole,fraction]=raw.split(/[.,]/),base=Number(whole)*10**places+Number(fraction.padEnd(places,"0").slice(0,places));digits=String(base+(Number(fraction[places]||"0")>=5?1:0));}
    else digits=raw.replace(/\D/g,"").replace(/^0+(?=\d)/,"");
    if(!digits||(/^0+$/.test(digits)&&event?.inputType?.startsWith("delete"))){input.value="";return "";}
    digits=digits.padStart(places+1,"0");
    const value=digits.slice(0,-places)+","+digits.slice(-places);
    input.value=value;try{input.setSelectionRange(value.length,value.length);}catch{}return value;
  }
  const vfHistoryPrefix=owner=>{if(!owner?.username&&!owner?.id)throw Error("Conta não identificada");return "vitra:degrana:v1:"+encodeURIComponent(JSON.stringify([owner.username||"",owner.id||null]))+":";};
  const vfHistoryTime=h=>new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Recife",hour:"2-digit",minute:"2-digit"}).format(new Date(h.at));
  const vfHistoryId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
  const vfClone=x=>JSON.parse(JSON.stringify(x));
  function vfHistoryRead(owner,storage=localStorage){
    const prefix=vfHistoryPrefix(owner),items=[];
    for(let i=0;i<storage.length;i++){const k=storage.key(i);if(!k?.startsWith(prefix))continue;try{const v=JSON.parse(storage.getItem(k));if(v?.version===1&&v.id===k.slice(prefix.length)&&Array.isArray(v.d?.lines)&&Array.isArray(v.report?.rows)&&v.report.rows.length&&Array.isArray(v.report.groups)&&Number.isFinite(v.report.mean)&&Number.isFinite(v.at))items.push(v);}catch{}}
    return items.sort((a,b)=>b.at-a.at||b.id.localeCompare(a.id));
  }
  function vfHistorySave(owner,id,d,r,storage=localStorage){
    if(!d?.lines||!r?.rows?.length||!Number.isFinite(r.mean)||r.rows.some(b=>b.valid===false))throw Error("Avaliação incompleta");
    const key=vfHistoryPrefix(owner)+id,old=storage.getItem(key);let at=Date.now();if(old){const prev=JSON.parse(old);if(prev?.version!==1||prev.id!==id)throw Error("Registro anterior inválido");at=prev.at;}
    const val={version:1,id,at,updatedAt:Date.now(),d:vfClone(d),report:vfClone(r)};storage.setItem(key,JSON.stringify(val));return val;
  }
  // Cloud registry is shared across authorized accounts and remains locally cached per session.
  let vfCloud=null,vfCloudAccount="",vfProjectionJson="";
  const vfCanReadType=type=>vfTypeAllowed(type,"view");
  const vfCanWriteType=(type,record=null,op="create")=>vfTypeAllowed(type,op,record);
  const vfCanResults=()=>!!me&&window.VITRA_MODULE_ALLOWED?.("titulation")===true;
  async function vfCloudRequest(owner,payload){
    if(!sameAccount(owner,me)||!navigator.onLine||offlineMode)throw serviceError("Sem conexão para sincronizar.",503);
    await freshSession();
    if(!sameAccount(owner,me)||!session?.access_token)throw Error("Sessão alterada.");
    const response=await timedFetch(settings.url+"/functions/v1/vitra-reports",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json","apikey":settings.publishableKey,"Authorization":"Bearer "+session.access_token},body:JSON.stringify(payload)});
    const result=await response.json().catch(()=>null);
    if(!sameAccount(owner,me))throw Error("Sessão alterada.");
    if(!response.ok||!result?.ok){const e=serviceError(result?.message||"Histórico indisponível.",response.status);e.current=result?.current;e.retired_id=result?.retired_id;throw e;}
    return result;
  }
  function vfProjectResults(){
    const rows=vfCloud?.projected()||[],next=JSON.stringify(rows);
    if(next!==vfProjectionJson){vfProjectionJson=next;window.VitraTitulationProjection?.apply(rows);}
    window.dispatchEvent(new Event("vitra:reports-updated"));
  }
  function vfCloudReset(){
    vfCloud?.dispose();vfCloud=null;vfCloudAccount="";vfProjectionJson="";window.VitraTitulationProjection?.clear();
  }
  function vfGetCloud(){
    if(!me||!window.VitraReportSync||(!vfAllowed()&&!vfCanResults())){vfCloudReset();return null;}
    const owner=me,account=JSON.stringify([owner.username,owner.id]);
    if(vfCloud&&vfCloudAccount===account)return vfCloud;
    vfCloudReset();vfCloudAccount=account;
    vfCloud=window.VitraReportSync.create({account,request:p=>vfCloudRequest(owner,p),localEvaluator:()=>sameAccount(owner,me)?me?.display_name:null,
      canRetire:t=>sameAccount(owner,me)&&vfTypeAllowed(t,"delete"),
      onRetired:async ids=>{
        if(!sameAccount(owner,me))return;
        const dead=new Set(ids),prefix=vfHistoryPrefix(owner);
        for(const old of vfHistoryRead(owner)){
          const id=await window.VitraReportSync.idFor(account,String(old.id));
          if(dead.has(id)&&sameAccount(owner,me))localStorage.removeItem(prefix+old.id);
        }
      },
      canRead:t=>sameAccount(owner,me)&&vfCanReadType(t),canWrite:(t,record,op)=>sameAccount(owner,me)&&vfCanWriteType(t,record,op),canResults:()=>sameAccount(owner,me)&&vfCanResults(),legacy:()=>vfHistoryRead(owner),onChange:vfProjectResults});
    return vfCloud;
  }
  async function vfRefreshCloud(){
    const c=vfGetCloud();if(!c)return;
    try{await c.load();if(navigator.onLine&&!offlineMode)await c.sync();}catch(e){console.warn("Vitra: histórico local preservado",e?.message);}
  }
  window.addEventListener("vitra:authenticated",vfRefreshCloud);
  window.addEventListener("vitra:logout",vfCloudReset);
  window.addEventListener("online",vfRefreshCloud);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&me)vfRefreshCloud()});
  setInterval(()=>{if(me&&!document.hidden)vfRefreshCloud()},60000);
  function vfCombinedHistory(owner){
    const store=vfGetCloud(),cloud=store?.list()||[],records=cloud.filter(r=>["caixas","contentores"].includes(r.type)&&r.payload?.report?.rows?.length).map(r=>({...r.payload,id:r.id,_cloud:r}));
    const known=new Set(records.flatMap(r=>[r.id,r.legacyId].filter(Boolean)));
    return [...records,...vfHistoryRead(owner).filter(h=>vfCanReadType(h.report.contentor?"contentores":"caixas")&&!known.has(h.id)&&!store?.isRetired(h.id))].sort((a,b)=>b.at-a.at||b.id.localeCompare(a.id));
  }
  // Presentation registry only. Adding future report kinds here supplies their full
  // name to the picker; backend permissions and record rendering remain separate.
  const vfHistoryTypes=Object.freeze([
    {key:"caixas",title:"Degrana por caixa",search:"Degrana caixa"},
    {key:"contentores",title:"Degrana por contentor",search:"Degrana contentor"},
    {key:"titulacao",title:"Brix e Acidez",search:"Brix Acidez Titulação",permission:"reports_titulation"}
  ]);
  function vfHistoryState(){
    const s=vfCloud?.status();
    if(!s?.loaded)return "Carregando histórico da conta…";
    if(s.conflicts)return s.conflicts+" revisão(ões) em conflito; cópias locais preservadas.";
    if(s.pending)return s.pending+" avaliação(ões) aguardando sincronização.";
    if(s.error)return "Histórico local disponível; sincronização pendente.";
    if(!s.lastSync&&navigator.onLine&&!offlineMode)return "Consultando histórico na nuvem…";
    return navigator.onLine&&!offlineMode?"Histórico da nuvem sincronizado.":"Histórico disponível neste aparelho · offline.";
  }
  async function openFormsPilot(){
    if(!vfAllowed()||q("#va-management-modal"))return;
    const owner=me;
    if(!await vfVerify(owner,"view"))return;
    if(q("#va-management-modal"))return;
    const fresh=mode=>({date:vfDate(),mode,area:"",variety:"",origin:"internal",producer:"EXPOFRUT",identityVersion:1,pack:"",cls:"",selectedClasses:[],selectedLines:[],lines:mode==="contentor"?[{line:1,count:1,boxes:[]}]:[]});
    let d=fresh("box"),step=0,notice="",url=null,filename="",closed=false,exported=false,draftId=null,viewing=null,historySelected=[],picker=null,pickValues=[],titulacaoMount=null,editingRevision=null,historyFilters={query:"",type:"all",variety:"",date:""},historyLimit=40,historyTypeOpen=false,historyTypeQuery="";
    const dialog=document.createElement("dialog");dialog.id="va-management-modal";dialog.className="vf-dialog";dialog.setAttribute("aria-label","Relatórios VITRA");
    document.body.append(dialog);dialog.showModal();
    const permitted=()=>!closed&&dialog.isConnected&&vfAllowed()&&sameAccount(owner,me);
    // PDF é parte da consulta: usa a autorização de visualização verificada no servidor.
    // Edição, cópia de texto e backup/restauração continuam independentes.
    const activeType=()=>vfContainer(d)?"contentores":"caixas";
    const activeRecord=()=>viewing?._cloud||(draftId?vfGetCloud()?.list(activeType()).find(r=>r.id===draftId):null);
    const actionAllowed=(key,type=null,record=null)=>{
      if(!permitted())return false;
      if(key==="reports_restore")return vfActionAllowed(key);
      if(key==="reports_titulation")return vfTypeAllowed("titulacao","view");
      if(key==="reports_write"){
        if(step===0&&!type)return vfTypeKeys.some(t=>vfTypeAllowed(t,"create"));
        type ||= activeType();record ||= activeRecord();return vfTypeAllowed(type,record?"edit":"create",record);
      }
      if(key==="reports_export")return vfTypeAllowed(type||activeType(),"share");
      if(key==="download")return vfTypeAllowed(type||activeType(),"download");
      if(key==="view"&&!type)return step===3?vfTypeAllowed(activeType(),"view"):true;
      return vfTypeAllowed(type,key,record);
    };
    let actionBusy=false;
    const denyAction=()=>{notice="Ação não autorizada ou não foi possível verificar a permissão. Atualize a conexão e tente novamente.";const n=q(".vf-notice",dialog);if(n)n.textContent=notice;return false;};
    const verifyAction=async (key,type=null,record=null)=>{
      if(!actionAllowed(key,type,record))return denyAction();
      if(key==="reports_write"){type ||= activeType();record ||= activeRecord();key=record?"edit":"create";}
      else if(key==="reports_titulation"){type="titulacao";key="view";}
      else if(key==="reports_export"){type ||= activeType();key="share";}
      else if(key==="download")type ||= activeType();
      return await vfVerify(owner,key,type,record)&&permitted()||denyAction();
    };
    const authChanged=()=>{if(!permitted()||(step===6&&!actionAllowed("reports_titulation"))||([1,2,3,5].includes(step)&&!vfCanReadType(activeType())))close();else if(!actionBusy&&step!==6)render();else if(!actionBusy&&step===6)titulacaoMount?.refreshPermissions?.();};
    const report=()=>viewing?.report||vfReport(d);
    const resetPdf=()=>{if(url){const old=url;setTimeout(()=>URL.revokeObjectURL(old),60000);}url=null;filename="";};
    const saveCurrent=async()=>{if(viewing||!await verifyAction("reports_write"))return false;try{if(identityIssue())throw Error(identityIssue());
      draftId ||= vfHistoryId();const type=vfContainer(d)?"contentores":"caixas",r=report();
      const old=vfCombinedHistory(owner).find(h=>h.id===draftId);
      const cloud=vfGetCloud();
      if(!cloud)throw Error("Histórico sincronizado indisponível.");
      const payload={version:1,id:draftId,at:old?.at||Date.now(),updatedAt:Date.now(),d:vfClone(d),report:vfClone(r)};
      // Persist in the new offline queue before any remote request.
      const saved=await cloud.save(type,payload,editingRevision);
      draftId=saved.record.id;editingRevision=cloud.list(type).find(h=>h.id===draftId)?.revision??null;
      exported=true;notice=saved.message;return true;
    }catch(e){notice=String(e?.message||"Não foi possível salvar. Confira a conexão e tente novamente.");return false;}};
    let fullHeight=Math.max(window.innerHeight,window.visualViewport?.height||0),viewportTimer=0,viewportWidth=window.innerWidth;
    const viewport=()=>{if(closed)return;const vv=window.visualViewport,height=vv?.height||window.innerHeight,top=vv?.offsetTop||0,active=document.activeElement;const editing=dialog.contains(active)&&active?.matches?.("input:not([readonly]):not([type=checkbox]),textarea");if(Math.abs(viewportWidth-window.innerWidth)>100){viewportWidth=window.innerWidth;fullHeight=Math.max(window.innerHeight,height);}if(!editing)fullHeight=Math.max(window.innerHeight,height,fullHeight);const keyboard=editing&&Math.max(fullHeight,window.innerHeight)-height>100;dialog.classList.toggle("vf-keyboard",keyboard);dialog.style.setProperty("--vf-height",Math.max(120,Math.floor(height))+"px");dialog.style.setProperty("--vf-offset-top",step===6?Math.max(0,Math.floor(top))+"px":"0px");clearTimeout(viewportTimer);if(keyboard&&step===6)viewportTimer=setTimeout(()=>{if(closed||document.activeElement!==active)return;const body=q("[data-titulation-host]",dialog);if(!body)return;const r=active.getBoundingClientRect(),b=body.getBoundingClientRect(),bottom=Math.min(b.bottom,top+height);if(r.bottom>bottom-12)body.scrollTop+=r.bottom-bottom+18;else if(r.top<b.top+10)body.scrollTop-=b.top+10-r.top;},80);else if(keyboard&&step!==6)active.scrollIntoView({block:"nearest",inline:"nearest"});};
    function close(){if(closed)return;closed=true;titulacaoMount?.destroy();window.removeEventListener("vitra:reports-updated",cloudChanged);resetPdf();dialog.close();dialog.remove();window.removeEventListener("vitra:authenticated",authChanged);window.removeEventListener("vitra:logout",close);window.removeEventListener("resize",viewport);window.visualViewport?.removeEventListener("resize",viewport);window.visualViewport?.removeEventListener("scroll",viewport);dialog.removeEventListener("focusin",viewport);dialog.removeEventListener("focusout",viewport);clearTimeout(viewportTimer);}
    const cloudChanged=()=>{if(permitted()&&step===4&&!actionBusy&&!document.activeElement?.hasAttribute?.("data-history-filter")&&!document.activeElement?.closest?.(".vf-history-type"))render();};
    window.addEventListener("vitra:reports-updated",cloudChanged);
    vfRefreshCloud();
    window.addEventListener("vitra:authenticated",authChanged);window.addEventListener("vitra:logout",close);window.addEventListener("resize",viewport);window.visualViewport?.addEventListener("resize",viewport);window.visualViewport?.addEventListener("scroll",viewport);dialog.addEventListener("focusin",viewport);dialog.addEventListener("focusout",viewport);
    const hasMeasurement=b=>[b.value,b.full,b.empty,b.loose].some(v=>v!==undefined&&v!=="");
    const hasValues=()=>d.lines.some(l=>l.boxes?.some(hasMeasurement));
    const dirtyDraft=()=>!viewing&&!exported&&[1,2,3,5].includes(step)&&(hasValues()||!!(d.area||d.variety||d.pack)||d.selectedClasses.length>0||d.selectedLines.length>0||(vfContainer(d)&&count()>1)||(step===5&&pickValues.length>0));
    const askClose=()=>{if(!dirtyDraft()||confirm("Descartar esta avaliação ainda não salva?"))close();};
    dialog.addEventListener("cancel",e=>{e.preventDefault();if(step===4&&historyTypeOpen){historyTypeOpen=false;historyTypeQuery="";render();q("[data-act=history-type-toggle]",dialog)?.focus({preventScroll:true});return;}if(step===6){titulacaoMount?.navigate("home");return;}if(step===5){picker=null;step=1;render(true);}else askClose();});
    const field=(label,options,value,attr)=>'<label class="vf-field"><span>'+label+'</span><select '+attr+'><option value="">Selecione</option>'+options.map(v=>'<option '+(v===value?'selected ':'')+'value="'+safe(v)+'">'+safe(v)+'</option>').join("")+'</select></label>';
    const count=()=>d.lines.reduce((n,l)=>n+l.count,0);
    const sorted=()=>d.lines.sort((a,b)=>a.line-b.line);
    const active=()=>sorted().filter(l=>l.count>0);
    const validRows=()=>active().flatMap(l=>l.boxes.map((b,i)=>vfRow(d,l,b,i))).filter(b=>b.valid);
    const plural=(n,sg,pl)=>n+" "+(n===1?sg:pl);
    const fieldAreas=()=>window.VitraTitulationProjection?.areas()||[];
    const ownCode=v=>String(v??"").toUpperCase().replace(/\s/g,"");
    const ownProducer=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/gi,"").toUpperCase()==="EXPOFRUT";
    const exactArea=()=>fieldAreas().find(a=>ownCode(a.area)===ownCode(d.area));
    const identityIssue=()=>!String(d.area||"").trim()?"Informe a válvula.":d.origin==="external"?(!String(d.producer||"").trim()?"Informe o produtor externo.":ownProducer(d.producer)?"EXPOFRUT é produtor próprio. Escolha a origem Fazenda.":!d.variety?"Selecione a variedade.":""):(!exactArea()?"Código incompleto ou não localizado. Selecione a válvula completa.":d.variety!==exactArea().variety?"A variedade deve corresponder à válvula.":"");
    const areaSuggestions=()=>{const code=ownCode(d.area);if(!code||d.origin==="external"||exactArea())return "";return fieldAreas().filter(a=>ownCode(a.area).includes(code)).slice(0,6).map(a=>'<button type="button" class="vf-area-choice" data-degrana-area="'+safe(a.area)+'"><b>'+safe(a.area)+'</b><span>'+safe(a.variety)+'</span></button>').join("");};
    const refreshIdentity=()=>{if(step!==1)return;const a=exactArea();if(d.origin!=="external"){d.producer="EXPOFRUT";d.variety=a?.variety||"";const v=q('[data-own-variety]',dialog);if(v)v.value=d.variety;}const input=q('[data-meta="area"]',dialog);if(input)input.setAttribute("aria-invalid",String(!!d.area&&d.origin!=="external"&&!a));const producer=q('[data-meta="producer"]',dialog);if(producer)producer.setAttribute("aria-invalid",String(ownProducer(d.producer)));const issue=q('[data-field-issue]',dialog);if(issue){issue.textContent=identityIssue();issue.hidden=!identityIssue();}const suggestions=q('[data-area-suggestions]',dialog);if(suggestions){const markup=areaSuggestions();if(suggestions._vfAreaSuggestions!==markup){if(suggestions.innerHTML!==markup)suggestions.innerHTML=markup;suggestions._vfAreaSuggestions=markup;}}liveSetup();};
    const ready=()=>step===1?!identityIssue()&&count()>0&&count()<=100&&(vfContainer(d)||!!d.selectedClasses.length&&!!d.selectedLines.length):step===2?!identityIssue()&&count()>0&&validRows().length===count():true;
    const currentLabels=()=>[d.variety,d.area?"Área "+d.area:"",d.origin==="external"?d.producer:"",d.pack].filter(Boolean).map(safe).join(" · ");
    const icon=(kind)=>'<span class="vf-icon vf-icon-'+kind+'" aria-hidden="true"></span>';
    const reportHead=title=>'<header class="vf-head"><button type="button" class="vf-back vf-nav-button" data-act="back" aria-label="Voltar" title="Voltar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button><div class="vf-head-title"><span>VITRA · RELATÓRIOS</span><h2>'+safe(title)+'</h2></div><button type="button" class="vf-home vf-nav-button" data-act="home" aria-label="Tela inicial" title="Tela inicial"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7M5.5 9v11h13V9M9.5 20v-6h5v6"/></svg></button></header>';
    const primary=(label,action,disabled=false)=>'<button type="button" class="vf-primary" data-act="'+action+'" '+(disabled?'disabled':'')+'>'+label+(action==="next"?icon("arrow"):"")+'</button>';
    const countInput=(l,label)=>'<div class="vf-count"><button type="button" data-qty="'+l.line+'" data-delta="-1" aria-label="Diminuir quantidade">−</button><input aria-label="'+safe(label)+'" data-count="'+l.line+'" inputmode="numeric" type="text" maxlength="3" pattern="[0-9]*" value="'+l.count+'"><button type="button" data-qty="'+l.line+'" data-delta="1" aria-label="Aumentar quantidade">+</button></div>';
    const pickerButton=(type,label,items)=>'<button type="button" class="vf-pick-button" data-pick="'+type+'"><span><strong>'+label+'</strong><small>'+(items.length?safe(items.join(" · ")):"Selecione as opções")+'</small></span><b>'+(items.length?items.length:"+")+'</b>'+icon("arrow")+'</button>';
    function applyPicker(){
      const classes=picker==="classes"?vfClasses.filter(c=>pickValues.includes(c)):d.selectedClasses.slice();
      const lines=picker==="lines"?Array.from({length:8},(_,i)=>i+1).filter(n=>pickValues.includes(String(n))):d.selectedLines.slice();
      const groups=lines.flatMap(lineNo=>classes.map(cls=>{const line=lineNo*10+vfClasses.indexOf(cls)+1;return d.lines.find(l=>l.line===line)||{line,lineNo,cls,count:0,boxes:[]};}));
      if(d.lines.some(l=>!groups.some(x=>x.line===l.line)&&l.boxes.some(hasMeasurement))&&!confirm("Remover as seleções também remove as respectivas medições desta avaliação. Continuar?"))return false;
      d.selectedClasses=classes;d.selectedLines=lines;d.lines=groups;exported=false;resetPdf();return true;
    }
    function historyMarkup(){
      let list=[];try{list=vfCombinedHistory(owner);}catch{notice="Histórico indisponível neste aparelho.";}
      const nrm=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLocaleLowerCase("pt-BR"),selected=list.filter(h=>historySelected.includes(h.id)).sort((a,b)=>a.at-b.at);
      const dateIso=v=>{const m=String(v||"").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?m[3]+"-"+m[2]+"-"+m[1]:String(v||"").slice(0,10)};
      const dateBr=v=>{const iso=dateIso(v);return /^\d{4}-\d\d-\d\d$/.test(iso)?iso.split("-").reverse().join("/"):String(v||"")};
      const allTit=actionAllowed("reports_titulation")?(vfCloud?.list("titulacao")||[]):[];
      const varieties=[...new Map([...list.map(h=>h.d.variety),...allTit.map(h=>h.payload.variety)].filter(Boolean).map(v=>[nrm(v),v])).values()].sort((a,b)=>a.localeCompare(b,"pt-BR"));
      const evaluatorOf=h=>window.VitraReportSync.evaluatorDisplayName(h?._cloud?.evaluator_name??h?.evaluator_name);
      const metadata=(summary,h)=>'<small class="vf-history-meta"><span>'+summary+'</span>'+(evaluatorOf(h)?'<span class="vf-history-evaluator">Avaliador: <b>'+safe(evaluatorOf(h))+'</b></span>':'')+'</small>';
      const f=historyFilters,options=[{key:"all",title:"Todos os relatórios",search:"Todos"},...vfHistoryTypes.filter(t=>vfCanReadType(t.key))],typeInfo=key=>options.find(t=>t.key===key);if(!typeInfo(f.type))f.type="all";const match=(d,type,h)=> (f.type==="all"||f.type===type)&&(!f.date||dateIso(d.date)===f.date)&&(!f.variety||nrm(d.variety)===nrm(f.variety))&&(!f.query||nrm(f.query).split(/\s+/).every(term=>nrm([d.area,d.variety,d.producer,evaluatorOf(h),dateBr(d.date),dateIso(d.date),typeInfo(type)?.search||typeInfo(type)?.title||type].filter(Boolean).join(" ")).includes(term)));
      const tit=allTit.filter(h=>match(h.payload,"titulacao",h)).sort((a,b)=>dateIso(b.payload.date).localeCompare(dateIso(a.payload.date))||String(b.updated_at).localeCompare(String(a.updated_at)));
      list=list.filter(h=>match(h.d,h.report.contentor?"contentores":"caixas",h)).sort((a,b)=>dateIso(b.d.date).localeCompare(dateIso(a.d.date))||b.at-a.at);
      const total=list.length+tit.length;

      const activeFilters=!!(f.query||f.type!=="all"||f.variety||f.date);
      const selectedType=typeInfo(f.type)||options[0],typeKey=nrm(historyTypeQuery),shownTypes=options.filter(t=>!typeKey||typeKey.split(/\s+/).every(term=>nrm(t.title+" "+(t.search||"")).includes(term)));
      const documentIcon='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM14 3v5h5M9 13h6M9 17h6"/></svg>';
      const typePicker='<div class="vf-history-type"><span class="vf-history-label" id="vf-history-type-label">Tipo de relatório</span><button type="button" class="vf-history-type-toggle" data-act="history-type-toggle" aria-expanded="'+historyTypeOpen+'" aria-controls="vf-history-type-panel" aria-labelledby="vf-history-type-label vf-history-current-type">'+documentIcon+'<span id="vf-history-current-type">'+safe(selectedType.title)+'</span><svg class="vf-type-chevron" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m7 10 5 5 5-5"/></svg></button><div class="vf-history-type-panel" id="vf-history-type-panel" '+(!historyTypeOpen?'hidden':'')+' role="region" aria-label="Tipos disponíveis">'+(historyTypeOpen?((options.length>8||historyTypeQuery)?'<label class="vf-history-type-search"><span class="vf-history-type-search-label">Buscar tipo de relatório</span><input type="search" data-history-type-search aria-label="Buscar tipo de relatório" placeholder="Nome do relatório" value="'+safe(historyTypeQuery)+'" autocomplete="off"></label>':'')+'<div class="vf-history-type-options" role="group" aria-label="Selecionar tipo">'+(shownTypes.map(t=>'<button type="button" class="vf-history-type-option" data-history-type="'+safe(t.key)+'" aria-pressed="'+(f.type===t.key)+'"><span>'+safe(t.title)+'</span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg></button>').join("")||'<p role="status" class="vf-history-type-empty">Nenhum tipo encontrado.</p>')+'</div>':'')+'</div></div>';
      const filterPanel='<section class="vf-history-filters" aria-label="Pesquisar histórico"><label class="vf-history-search"><span class="vf-history-label">Buscar avaliação</span><div class="vf-history-searchbox"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" data-history-filter="query" placeholder="Área, variedade ou nome" value="'+safe(f.query)+'" autocomplete="off"></div></label>'+typePicker+'<div class="vf-history-filter-grid"><label><span>Variedade</span><select data-history-filter="variety"><option value="">Todas</option>'+varieties.map(v=>'<option value="'+safe(v)+'" '+(nrm(v)===nrm(f.variety)?"selected":"")+'>'+safe(v)+'</option>').join("")+'</select></label><label><span>Data</span><input type="date" lang="pt-BR" data-history-filter="date" value="'+safe(f.date)+'"></label></div><div class="vf-history-filter-foot"><strong>'+total+' '+(total===1?"avaliação":"avaliações")+'</strong>'+(activeFilters?'<button type="button" class="vf-history-clear" data-act="history-clear">Limpar filtros</button>':"")+'</div></section>';

      let comparison="";
      if(selected.length===2){const [a,b]=selected,compatible=a.report.contentor===b.report.contentor&&!!nrm(a.d.area)&&!!nrm(a.d.variety)&&nrm(a.d.area)===nrm(b.d.area)&&nrm(a.d.variety)===nrm(b.d.variety);
        if(compatible){const delta=b.report.mean-a.report.mean,n=delta.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});comparison='<section class="vf-block vf-history-comparison"><h3>Comparação · '+safe(a.d.variety)+" · "+safe(a.d.area)+'</h3><div class="vf-compare-grid"><div><span>'+safe(a.d.date+" · "+vfHistoryTime(a))+'</span><strong>'+vfPct(a.report.mean)+'</strong></div><div><span>'+safe(b.d.date+" · "+vfHistoryTime(b))+'</span><strong>'+vfPct(b.report.mean)+'</strong></div></div><div class="vf-delta"><span>Variação</span><b>'+(delta>0?"+":"")+n+' p.p.</b></div><p>Amostras distintas; considere as classificações e o volume avaliado.</p></section>';}
        else comparison='<p class="vf-empty">Selecione avaliações do mesmo tipo, área e variedade para comparar.</p>';}
      const editButton=(type,h)=>h?._cloud&&!h._cloud.conflict&&vfTypeAllowed(type,"edit",h._cloud)?'<button type="button" class="vf-secondary" data-hist-edit="'+safe(h.id)+'">Editar</button>':"";
      const deleteButton=(id,type,entry)=>vfTypeAllowed(type,"delete")&&permitted()&&(vfOwner(me)||(entry?.revision>0&&!entry?.localArchive))?'<button type="button" class="vf-secondary vf-retire-button" data-hist-retire="'+safe(id)+'" aria-label="Excluir esta avaliação" '+(navigator.onLine&&!offlineMode?'':'disabled')+' style="color:#9b3535">Excluir</button>':"";
      const records=[...tit.map(h=>({kind:"titulacao",date:dateIso(h.payload.date),at:Date.parse(h.updated_at)||h.payload.updatedAt||0,h})),...list.map(h=>({kind:h.report.contentor?"contentores":"caixas",date:dateIso(h.d.date),at:h.at,h}))].sort((a,b)=>b.date.localeCompare(a.date)||b.at-a.at||a.h.id.localeCompare(b.h.id));
      let previousDate="";
      const cards=records.slice(0,historyLimit).map(({kind,date,h})=>{
        const day=date!==previousDate?'<div class="vf-history-day">'+safe(dateBr(date)||"Sem data")+'</div>':"";previousDate=date;
        if(kind==="titulacao"){
          const state=h.conflict?"Conflito":h.rejected?"Não sincronizada":h.pending?"Pendente":"Sincronizada";
          const sampleCount=(h.payload.groups||[]).reduce((n,g)=>n+(g.rows?.length||0),0);
          const external=h.payload.origin==='external'||(h.payload.producer&&String(h.payload.producer).trim().toUpperCase()!=='EXPOFRUT');
          return day+'<article class="vf-history-row vf-history-entry"><div class="vf-history-top"><div><span>'+safe(typeInfo(kind)?.title||"Brix e Acidez")+'</span><strong>'+safe((external?'Válvula ':'')+h.payload.area)+' <small>'+safe(h.payload.variety)+'</small></strong></div><span class="vf-history-state '+(h.pending||h.conflict?"is-pending":"")+'">'+safe(state)+'</span></div>'+metadata(plural(sampleCount,"amostra","amostras")+(external?' · '+safe(h.payload.producer||'Produtor externo'):''),h)+'<div class="vf-actions"><button type="button" class="vf-primary" data-tit-open="'+safe(h.id)+'">Abrir</button>'+(h.conflict&&h.remote?'<button type="button" class="vf-secondary" data-tit-remote="'+safe(h.id)+'">Nuvem</button>':"")+deleteButton(h.id,kind,kind==="titulacao"?h:h._cloud)+'</div></article>';
        }
        return day+'<article class="vf-history-row vf-history-entry"><div class="vf-history-top"><div><span>'+safe(typeInfo(kind)?.title||kind)+'</span><strong>'+safe(h.d.area||"Sem área")+' <small>'+safe(h.d.variety||"")+'</small></strong></div><b>'+vfPct(h.report.mean)+'</b></div>'+metadata(plural(h.report.rows.length,h.report.contentor?"contentor":"caixa",h.report.contentor?"contentores":"caixas")+' · '+safe(vfHistoryTime(h)),h)+'<div class="vf-actions"><button type="button" class="vf-secondary" data-hist-toggle="'+safe(h.id)+'" aria-pressed="'+historySelected.includes(h.id)+'">'+(historySelected.includes(h.id)?"✓ Marcada":"Comparar")+'</button><button type="button" class="vf-primary" data-hist-open="'+safe(h.id)+'">Abrir</button>'+editButton(kind,h)+deleteButton(h.id,kind,kind==="titulacao"?h:h._cloud)+'</div></article>';
      }).join("");
      return '<div class="vf-history-heading"><h3>Avaliações salvas</h3><p>'+safe(vfHistoryState())+'</p></div>'+filterPanel+comparison+'<div class="vf-history-list">'+(cards||'<div class="vf-history-empty"><strong>Nenhuma avaliação encontrada</strong><span>'+(activeFilters?"Tente outro termo ou limpe os filtros.":"Os relatórios salvos aparecem aqui.")+'</span></div>')+'</div>'+(records.length>historyLimit?'<button type="button" class="vf-secondary vf-history-more" data-act="history-more">Mostrar mais avaliações</button>':"");
    }
    function render(reset=false){
      if(!permitted()){close();return;}
      if(step===6)return;
      const scroll=reset?0:q(".vf-body",dialog)?.scrollTop||0,completed=step===2?validRows().length:0;
      const title=step===0?"Relatórios":step===4?"Histórico":step===5?(picker==="classes"?"Classificações":"Linhas"):vfContainer(d)?"Degrana por contentor":"Degrana por caixa";
      const header=reportHead(title)+((step>=1&&step<=3)?'<div class="vf-steps" aria-label="Etapa '+step+' de 3">'+["Amostra","Medições","Relatório"].map((s,i)=>'<div class="vf-step '+(i+1===step?'is-current':i+1<step?'is-done':'')+'" '+(i+1===step?'aria-current="step"':'')+'><i></i><span>'+s+'</span></div>').join("")+'</div>':"");
      let body="",footer="";
      if(step===0){
        body='<section class="vf-intro vf-landing"><span class="vf-kicker">CONTROLE DE QUALIDADE</span><h3>Nova avaliação</h3><p>Escolha o formulário de acordo com a amostra.</p></section><div class="vf-models vf-landing-models">'+(vfTypeAllowed("caixas","create")?'<button class="vf-model" type="button" data-open-mode="box"><span class="vf-model-tag">EMBALAMENTO</span><strong>Degrana por caixa</strong><small>Classificações e linhas na mesma avaliação.</small><i aria-hidden="true">›</i></button>':"")+(vfTypeAllowed("contentores","create")?'<button class="vf-model" type="button" data-open-mode="contentor"><span class="vf-model-tag">RECEPÇÃO</span><strong>Degrana por contentor</strong><small>Pesos em kg e cálculo automático.</small><i aria-hidden="true">›</i></button>':"")+(vfTypeAllowed("titulacao","create")?'<button class="vf-model" type="button" data-act="titulacao"><span class="vf-model-tag">LABORATÓRIO</span><strong>Análise de Brix e Acidez</strong><small>Leituras, cálculos e publicação automática.</small><i aria-hidden="true">›</i></button>':"")+'<button class="vf-model vf-history-model" type="button" data-act="history"><span class="vf-model-tag">CONSULTA</span><strong>Histórico de avaliações</strong><small>Consulte relatórios salvos e compare resultados.</small><i aria-hidden="true">›</i></button></div>';
      }else if(step===4){
        body=historyMarkup();footer="";
      }else if(step===5){
        const classes=picker==="classes",opts=classes?vfClasses:Array.from({length:8},(_,i)=>String(i+1));
        body='<div class="vf-intro"><h3>Selecione '+(classes?"as classificações":"as linhas")+'</h3><p>Marque todas as opções que deseja avaliar, depois confirme.</p></div><section class="vf-block vf-picker-list">'+opts.map(v=>'<label class="vf-pick-option"><span>'+safe(classes?v:"Linha "+v)+'</span><input type="checkbox" data-pick-value="'+safe(v)+'" '+(pickValues.includes(v)?"checked":"")+'><i aria-hidden="true"></i></label>').join("")+'</section>';
        footer='<div class="vf-total"><span>Selecionadas</span><strong data-picked>'+pickValues.length+'</strong></div>'+primary("Confirmar seleção","pick-confirm")+'<button type="button" class="vf-new" data-act="pick-cancel">Cancelar</button>';
      }else if(step===1){
        const contentor=vfContainer(d),unit=contentor?"contentor":"caixa",pluralUnit=contentor?"contentores":"caixas";
        body='<div class="vf-intro"><h3>'+(contentor?"Amostra de contentores":"Amostra de caixas")+'</h3><p>'+(contentor?"Escolha a variedade e informe quantos contentores.":"Escolha as classificações e linhas. Informe as caixas de cada combinação.")+'</p></div>'+
          '<section class="vf-block vf-setup"><div class="vf-section-head"><h3>Identificação</h3></div><div class="vf-grid"><label class="vf-field"><span>Origem</span><select data-meta="origin"><option value="internal" '+(d.origin!=="external"?"selected":"")+'>Fazenda · EXPOFRUT</option><option value="external" '+(d.origin==="external"?"selected":"")+'>Produtor externo</option></select></label><label class="vf-field"><span>Válvula</span><input data-meta="area" maxlength="40" autocomplete="off" value="'+safe(d.area)+'" aria-describedby="vf-area-issue" aria-invalid="'+String(!!d.area&&d.origin!=="external"&&!exactArea())+'"></label></div><div class="vf-area-suggestions" data-area-suggestions>'+areaSuggestions()+'</div>'+(d.origin==="external"?'<div class="vf-grid"><label class="vf-field"><span>Produtor</span><input data-meta="producer" maxlength="100" autocomplete="off" value="'+safe(d.producer)+'" aria-describedby="vf-area-issue" aria-invalid="'+String(ownProducer(d.producer))+'"></label>'+field("Variedade",vfVarieties,d.variety,'data-meta="variety"')+'</div>':'<label class="vf-field"><span>Variedade</span><input data-own-variety readonly value="'+safe(d.variety)+'"></label>')+'<p id="vf-area-issue" class="vf-identity-error" role="status" data-field-issue '+(!identityIssue()?'hidden':'')+'>'+safe(identityIssue())+'</p>'+
          (contentor?"":'<div class="vf-product-options">'+field("Embalagem (opcional)",vfPacks,d.pack,'data-meta="pack"')+'</div>')+'</section>'+
          (contentor?'<section class="vf-block vf-sampling"><div class="vf-section-head"><h3>Contentores</h3></div><div class="vf-selected-row vf-single-row"><div><strong>Quantidade da amostra</strong></div>'+countInput(d.lines[0],"Quantidade de contentores")+'</div></section>':
            '<section class="vf-block vf-sampling"><div class="vf-section-head"><h3>Seleção da amostra</h3></div><div class="vf-pick-list">'+pickerButton("classes","Classificações",d.selectedClasses)+pickerButton("lines","Linhas",d.selectedLines.map(n=>"Linha "+n))+'</div></section>'+
            (d.lines.length?'<section class="vf-block vf-sampling"><div class="vf-section-head"><h3>Caixas por linha</h3><span>0 = não avaliada</span></div><div class="vf-matrix">'+d.selectedLines.map(n=>'<div class="vf-matrix-line"><h4>Linha '+n+'</h4>'+d.lines.filter(l=>l.lineNo===n).map(l=>'<div class="vf-matrix-row"><span>'+safe(l.cls)+'</span>'+countInput(l,"Caixas Linha "+n+" · "+l.cls)+'</div>').join("")+'</div>').join("")+'</div></section>':''));
        footer='<div class="vf-total"><span>Total da amostra</span><strong data-total>'+count()+' <small>'+(count()===1?unit:pluralUnit)+'</small></strong></div>'+primary("Iniciar avaliação","next",!ready());
      }else if(step===2){
        const contentor=vfContainer(d),unit=contentor?"Contentor":"Caixa";
        const idInput=(l,b,i)=>'<label class="vf-number"><span>'+unit+'</span><input aria-label="'+unit+' número '+(i+1)+'" data-box-number="'+l.line+':'+i+'" inputmode="numeric" maxlength="3" value="'+safe(vfId(b,i))+'" aria-invalid="'+!vfIdValid(l,b,i)+'"></label>';
        const weightField=(l,b,i,k,label)=>'<label class="vf-field"><span>'+label+' (kg)</span><input data-weight="'+l.line+':'+i+':'+k+'" type="text" inputmode="numeric" enterkeyhint="next" maxlength="8" placeholder="0,000" value="'+safe(b[k]||"")+'"></label>';
        body='<div class="vf-intro"><h3>'+(contentor?"Informe os pesos":"Informe a degrana")+'</h3><p>'+(contentor?"Digite apenas números: 1800 = 1,800 kg; 800 = 0,800 kg.":"Digite apenas números: 514 = 5,14%; 100 = 1,00%.")+'</p></div>'+
          (currentLabels()?'<div class="vf-context"><span>'+currentLabels()+'</span><button class="vf-link" data-act="back" type="button">Editar</button></div>':'')+
          '<section class="vf-block vf-measurements">'+(contentor?'':'<div class="vf-measure-title"><span>Caixa / número</span><span>Degrana (%)</span><span aria-hidden="true"></span></div>')+active().map(l=>'<div class="vf-line-group">'+(contentor?'':'<div class="vf-entry-heading"><strong>'+safe(vfGroupLabel(d,l))+'</strong><span data-line-progress="'+l.line+'">'+l.boxes.filter((b,i)=>vfRow(d,l,b,i).valid).length+'/'+l.count+'</span></div>')+
          l.boxes.map((b,i)=>contentor?'<div class="vf-contentor-entry"><div class="vf-contentor-head">'+idInput(l,b,i)+'<strong data-weight-result="'+l.line+':'+i+'">'+(vfWeight(b).valid?vfPct(vfWeight(b).value):"—")+'</strong></div><div class="vf-weight-grid">'+weightField(l,b,i,"full","Cheio")+weightField(l,b,i,"empty","Vazio")+weightField(l,b,i,"loose","Degrana")+'</div><div class="vf-net">Peso da uva <b data-net="'+l.line+':'+i+'">'+(vfWeight(b).valid?vfKg(vfWeight(b).net):"—")+'</b></div></div>':
          '<div class="vf-entry-row"><span class="vf-box-id"><i class="vf-valid-dot '+(vfRow(d,l,b,i).valid?'is-valid':'')+'" aria-hidden="true"></i>'+idInput(l,b,i)+'</span><label class="vf-percent"><input aria-label="Degrana '+safe(vfGroupLabel(d,l))+' caixa '+(i+1)+'" data-value="'+l.line+':'+i+'" type="text" inputmode="numeric" enterkeyhint="next" maxlength="8" placeholder="0,00" value="'+safe(b.value||"")+'" aria-invalid="'+(b.value!==""&&!vfValid(b.value))+'"><span>%</span></label><button type="button" class="vf-edit '+(b.pack&&b.pack!==d.pack?'has-override':'')+'" data-edit="'+l.line+':'+i+'" aria-expanded="'+!!b.override+'" aria-label="Alterar embalagem da caixa '+(i+1)+'">'+icon("edit")+'</button></div><div class="vf-override" data-override="'+l.line+':'+i+'" '+(!b.override?'hidden':'')+'>'+field("Embalagem",vfPacks,b.pack||d.pack,'data-extra="'+l.line+':'+i+':pack"')+'</div>').join("")+'</div>').join("")+'</section>';
        const good=validRows(),avg=completed?(contentor?vfWeighted(good).mean:vfAvg(good)):NaN;
        footer='<div class="vf-entry-status"><div><span>Preenchidos</span><strong data-progress>'+completed+'/'+count()+'</strong></div><div><span>'+(contentor?"Percentual geral":"Média parcial")+'</span><strong data-average>'+(completed?vfPct(avg):"—")+'</strong></div></div><div class="vf-fill-track"><i data-fill style="width:'+100*completed/count()+'%"></i></div><p class="vf-invalid-note" data-invalid hidden></p>'+primary("Revisar relatório","next",!ready());
      }else{
        const r=report(),shared=vfShared(r),common=vfContext(shared),contentor=r.contentor,meta=[d.variety,d.area?"Área "+d.area:"",d.origin==="external"?d.producer:""].filter(Boolean).join(" · ");
        const detail=contentor?r.rows.map(b=>'<div class="vf-contentor-summary"><div class="vf-summary-line"><strong>Contentor '+safe(b.index)+'</strong><span>Degrana</span><b>'+vfPct(b.value)+'</b></div><div class="vf-summary-weights"><span>Cheio <b>'+vfKg(b.full)+'</b></span><span>Vazio <b>'+vfKg(b.empty)+'</b></span><span>Peso da uva <b>'+vfKg(b.net)+'</b></span><span>Degrana <b>'+vfKg(b.loose)+'</b></span></div></div>').join(""):r.groups.map(g=>'<div class="vf-summary-line"><strong>'+safe(g.label)+'</strong><span>'+plural(g.rows.length,"caixa","caixas")+'</span><b>'+vfPct(vfAvg(g.rows))+'</b></div>'+g.rows.map(b=>{const info=vfSpecific(b,shared);return '<div class="vf-summary-box"><span>Caixa '+safe(b.index)+(info?'<small>'+safe(info)+'</small>':'')+'</span><strong>'+vfPct(vfNum(b.value))+'</strong></div>'}).join("")).join("");
        const byClass=!contentor&&r.mode==="box"?[...new Set(r.rows.map(b=>b.cls))].map(cls=>{const rows=r.rows.filter(b=>b.cls===cls);return '<div class="vf-class-result"><span>'+safe(cls)+'</span><small>'+plural(rows.length,"caixa","caixas")+'</small><b>'+vfPct(vfAvg(rows))+'</b></div>'}).join(""):"";
        body='<section class="vf-result"><div class="vf-result-main"><span>'+(contentor?"Percentual geral de degrana":"Média geral de degrana")+'</span><strong>'+vfPct(r.mean)+'</strong><div>'+plural(r.rows.length,contentor?"contentor":"caixa",contentor?"contentores":"caixas")+(contentor?"":" · "+plural(r.groups.length,"grupo","grupos"))+'</div></div><div class="vf-range">'+(contentor?'<div><span>Uva</span><b>'+vfKg(r.net)+'</b></div><div><span>Degrana</span><b>'+vfKg(r.loose)+'</b></div>':'<div><span>Menor</span><b>'+vfPct(r.min)+'</b></div><div><span>Maior</span><b>'+vfPct(r.max)+'</b></div>')+'</div></section>'+
          (byClass?'<section class="vf-block vf-class-results"><h3>Médias por classificação</h3>'+byClass+'</section>':"")+
          '<section class="vf-block vf-summary"><div class="vf-section-head"><h3>'+(contentor?"Por contentor":r.mode==="box"?"Por linha e classificação":"Resultado")+'</h3><span>'+safe(d.date)+'</span></div><div class="vf-summary-meta">'+(meta?'<strong>'+safe(meta)+'</strong>':'')+(viewing?'<span>Registro salvo</span>':'')+(common?'<span>'+safe((shared.hasExceptions?"Padrão: ":"")+common)+'</span>':'')+'</div>'+detail+'</section>'+
          '<details class="vf-visual-preview vf-block"><summary>Ver prévia do PDF</summary><div class="vf-preview-images"></div></details><details class="vf-whatsapp-preview vf-block"><summary>Ver texto para WhatsApp</summary><pre class="vf-copy-preview" tabindex="0">'+safe(vfText(d,r)).replace(/\*([^*\n]+)\*/g,'<strong>$1</strong>').replace(/_([^_\n]+)_/g,'<em>$1</em>')+'</pre><textarea class="vf-copy-source" readonly hidden aria-label="Texto para copiar manualmente">'+safe(vfText(d,r))+'</textarea></details>';
        footer='<button class="vf-primary" data-act="pdf" type="button">'+icon("file")+'Baixar PDF</button>'+((window.parent?.VitraNative||window.Capacitor?.isNativePlatform?.())?'<button class="vf-secondary" data-act="pdf-picker" type="button">Salvar em…</button>':'')+(url?'<a class="vf-pdf-link" href="'+safe(url)+'" download="'+safe(filename)+'">Toque aqui para baixar o arquivo PDF</a>':'')+'<div class="vf-actions"><button class="vf-secondary" data-act="copy" type="button">'+icon("copy")+'Copiar para WhatsApp</button><button class="vf-secondary" data-act="history" type="button">Histórico</button></div>'+((exported||viewing)?'<button class="vf-new-report" data-act="new" type="button"><span aria-hidden="true">+</span> Nova avaliação</button>':"");
      }
      dialog.dataset.step=String(step);
      const footerNotice=notice||(step!==4&&vfLocal()?"Modo offline · dados salvos neste aparelho.":"");dialog.innerHTML=header+'<div class="vf-body">'+body+'</div>'+(footer||footerNotice?'<div class="vf-footer"><div class="vf-notice" role="status">'+safe(footerNotice)+'</div>'+footer+'</div>':"");
      q(".vf-body",dialog).scrollTop=scroll;viewport();if(step===2)live();
      for(const [selector,key] of [
        ['[data-act="next"]','reports_write'],
        ['[data-act="pdf"],[data-act="pdf-picker"],.vf-pdf-link','download'],
        ['[data-act="copy"],.vf-whatsapp-preview','reports_export'],
        ['.vf-history-backup,[data-act="backup-copy"],[data-act="backup-restore"],[data-backup-input]','reports_restore']]){
        dialog.querySelectorAll(selector).forEach(el=>{if(!actionAllowed(key)){el.hidden=true;el.style.setProperty("display","none","important");if("disabled" in el)el.disabled=true;}});
      }
      if(step===3){const btn=q('[data-act="new"]',dialog);if(btn&&!vfTypeAllowed(activeType(),"create"))btn.remove();}
      if([1,2,5].includes(step)&&!actionAllowed("reports_write"))dialog.querySelectorAll(".vf-body input,.vf-body select,.vf-body textarea,.vf-body button").forEach(el=>el.disabled=true);
      q(".vf-visual-preview",dialog)?.addEventListener("toggle",e=>{if(!e.target.open||!permitted())return;const host=q(".vf-preview-images",e.target);if(host.childElementCount)return;try{for(const canvas of vfVisualPages(d,report())){const img=document.createElement("img");img.alt="Relatório visual VITRA";img.src=canvas.toDataURL("image/png");host.append(img);}}catch{host.textContent="Não foi possível renderizar a prévia.";}});
    }
    const lookup=s=>{const [l,i]=s.split(":").map(Number);return d.lines.find(x=>x.line===l)?.boxes[i]};
    function liveSetup(){const total=q("[data-total]",dialog);if(total)total.innerHTML=count()+' <small>'+(vfContainer(d)?(count()===1?"contentor":"contentores"):(count()===1?"caixa":"caixas"))+'</small>';const next=q('[data-act="next"]',dialog);if(next)next.disabled=!ready();}
    function live(){
      if(step!==2)return;const good=validRows(),contentor=vfContainer(d),all=active().flatMap(l=>l.boxes.map((b,i)=>vfRow(d,l,b,i))),invalid=all.some(b=>!b.valid&&[b.value,b.full,b.empty,b.loose].some(v=>v!==undefined&&v!==""));
      const avg=good.length?(contentor?vfWeighted(good).mean:vfAvg(good)):NaN;
      q("[data-progress]",dialog).textContent=good.length+"/"+count();q("[data-average]",dialog).textContent=good.length?vfPct(avg):"—";q("[data-fill]",dialog).style.width=100*good.length/count()+"%";const note=q("[data-invalid]",dialog);note.hidden=!invalid;note.textContent=contentor?"Confira os pesos (até 999 kg): cheio > vazio e degrana ≤ peso da uva. Use números únicos.":"Confira os percentuais (0 a 100) e os números das caixas (sem repetição no grupo).";q('[data-act="next"]',dialog).disabled=!ready();
      for(const l of active()){const progress=q('[data-line-progress="'+l.line+'"]',dialog);if(progress)progress.textContent=l.boxes.filter((b,i)=>vfRow(d,l,b,i).valid).length+"/"+l.count;l.boxes.forEach((b,i)=>{const id=l.line+":"+i,input=q('[data-box-number="'+id+'"]',dialog);if(input)input.setAttribute("aria-invalid",String(!vfIdValid(l,b,i)));const dot=input?.closest(".vf-entry-row")?.querySelector(".vf-valid-dot");if(dot)dot.classList.toggle("is-valid",vfRow(d,l,b,i).valid);
        if(contentor){const w=vfWeight(b);q('[data-weight-result="'+id+'"]',dialog).textContent=w.valid?vfPct(w.value):"—";q('[data-net="'+id+'"]',dialog).textContent=Number.isFinite(w.net)&&w.net>0?vfKg(w.net):"—";}});}
    }
    function commitCount(t){const l=d.lines.find(x=>x.line===+t.dataset.count),n=Number(t.value),min=vfContainer(d)?1:0;if(l&&/^\d+$/.test(t.value)&&Number.isInteger(n)&&n>=min){const qty=Math.min(n,100-(count()-l.count));if(l.count!==qty){l.count=qty;exported=false;resetPdf();}}if(l)t.value=l.count;liveSetup();}
    function startNew(mode="box"){resetPdf();d=fresh(mode);draftId=null;editingRevision=null;viewing=null;historySelected=[];picker=null;pickValues=[];exported=false;}
    dialog.addEventListener("focusin",()=>requestAnimationFrame(viewport));
    dialog.addEventListener("focusout",()=>requestAnimationFrame(viewport));
    dialog.addEventListener("keydown",e=>{
      if(step!==4||!historyTypeOpen||!e.target.closest?.(".vf-history-type"))return;
      if(e.key==="Escape"){e.preventDefault();e.stopPropagation();historyTypeOpen=false;historyTypeQuery="";render();q("[data-act=history-type-toggle]",dialog)?.focus({preventScroll:true});return;}
      if(!e.target.matches?.("[data-history-type]")||!["ArrowDown","ArrowUp","Home","End"].includes(e.key))return;
      const choices=[...dialog.querySelectorAll("[data-history-type]")],i=choices.indexOf(e.target);if(!choices.length)return;e.preventDefault();
      choices[e.key==="Home"?0:e.key==="End"?choices.length-1:(i+(e.key==="ArrowDown"?1:choices.length-1))%choices.length]?.focus();
    });
    dialog.addEventListener("input",e=>{if(!permitted()){close();return;}if(actionBusy||step>=1&&step<=2&&!actionAllowed("reports_write"))return;const t=e.target;if(step===4&&t.hasAttribute("data-history-type-search")){historyTypeQuery=t.value;const caret=t.selectionStart;render();const input=q("[data-history-type-search]",dialog);input?.focus({preventScroll:true});try{if(caret!=null)input?.setSelectionRange(caret,caret)}catch{}return;}if(step===4&&t.dataset.historyFilter==="query"){historyFilters.query=t.value;historySelected=[];historyLimit=40;const caret=t.selectionStart;render();const input=q('[data-history-filter="query"]',dialog);input?.focus({preventScroll:true});try{if(caret!=null)input?.setSelectionRange(caret,caret)}catch{}return;}if(t.dataset.boxNumber){lookup(t.dataset.boxNumber).boxNumber=t.value;exported=false;resetPdf();live();}else if(t.dataset.weight){const [l,i,k]=t.dataset.weight.split(":");lookup(l+":"+i)[k]=vfMask(t,3,e);exported=false;resetPdf();live();}else if(t.dataset.value){const b=lookup(t.dataset.value);b.value=vfMask(t,2,e);exported=false;resetPdf();t.setAttribute("aria-invalid",String(t.value!==""&&!vfValid(t.value)));live();}else if(t.dataset.meta==="area"||t.dataset.meta==="producer"){if(t.dataset.meta==="area"){d.area=d.origin==="external"?t.value:ownCode(t.value);if(t.value!==d.area)t.value=d.area;}else d.producer=t.value;exported=false;resetPdf();refreshIdentity();}});
    dialog.addEventListener("change",e=>{
      if(!permitted()){close();return;}if(actionBusy||step!==4&&!actionAllowed("reports_write"))return;const t=e.target;
      if(step===4&&t.dataset.historyFilter&&t.dataset.historyFilter!=="query"){historyFilters[t.dataset.historyFilter]=t.value;historySelected=[];historyLimit=40;render();return;}
      if(t.hasAttribute("data-pick-value")){const v=t.dataset.pickValue;pickValues=t.checked?[...new Set([...pickValues,v])]:pickValues.filter(x=>x!==v);q("[data-picked]",dialog).textContent=pickValues.length;return;}
      if(t.dataset.meta){const k=t.dataset.meta;if(k==="origin"&&t.value!==d.origin){if(hasValues()&&!confirm("Alterar a origem? Confira se as medições correspondem à nova identificação.")){t.value=d.origin;return;}d.origin=t.value;d.producer=d.origin==="external"?"":"EXPOFRUT";d.area="";d.variety="";exported=false;resetPdf();render();return;}d[k]=k==="area"&&d.origin!=="external"?ownCode(t.value):t.value;exported=false;resetPdf();refreshIdentity();}
      else if(t.dataset.count)commitCount(t);
      else if(t.dataset.extra){const [l,i,k]=t.dataset.extra.split(":"),box=lookup(l+":"+i);box[k]=t.value||d[k];exported=false;resetPdf();q('[data-edit="'+l+':'+i+'"]',dialog).classList.toggle("has-override",!!(box.pack&&box.pack!==d.pack));}
    });
    dialog.addEventListener("keydown",e=>{if(e.key!=="Enter"||actionBusy)return;const t=e.target;if(t.dataset.weight||t.dataset.value){e.preventDefault();if(t.dataset.weight?!Number.isFinite(vfNum(t.value)):!vfValid(t.value))return;const inputs=[...dialog.querySelectorAll(t.dataset.weight?"[data-weight]":"[data-value]")],next=inputs[inputs.indexOf(t)+1];if(next){next.focus();next.scrollIntoView({block:"nearest"});}else t.blur();}else if(t.dataset.count){e.preventDefault();commitCount(t);t.blur();}});
    dialog.addEventListener("click",async e=>{
      const b=e.target.closest("button");if(!b||!permitted()||actionBusy||e.composedPath().some(x=>x?.hasAttribute?.("data-titulation-host")))return;const act=b.dataset.act;if(step===6){if(act==="back"||act==="home")titulacaoMount?.navigate(act);return;}actionBusy=true;notice="";
      try{
      if(act==="titulacao"||b.dataset.titOpen||b.dataset.titRemote){historyTypeOpen=false;historyTypeQuery="";
        if(!await verifyAction("reports_titulation"))return;
        if(act==="titulacao"&&!await verifyAction("create","titulacao"))return;
        const store=vfGetCloud();if(!store||!window.VitraTitulacao)throw Error("Módulo laboratorial indisponível.");
        const key=b.dataset.titOpen||b.dataset.titRemote;const located=key?store.list("titulacao").find(x=>x.id===key):null;const entry=b.dataset.titRemote?located?.remote:located;
        if(key&&!entry)throw Error("Avaliação não encontrada.");
        step=6;dialog.dataset.step="6";
        dialog.innerHTML=reportHead("Análise de Brix e Acidez")+'<div class="vf-body" data-titulation-host></div>';
        const host=q("[data-titulation-host]",dialog);let rev=entry?.revision??null,recordId=entry?.id??null;viewport();
        titulacaoMount=window.VitraTitulacao.mount(host,{areas:window.VitraTitulationProjection?.areas()||[],varieties:vfVarieties,factor:0.15,record:entry?.payload,
          canWrite:()=>!b.dataset.titRemote&&(recordId?vfTypeAllowed("titulacao","edit",store.list("titulacao").find(x=>x.id===recordId))&&!store.list("titulacao").find(x=>x.id===recordId)?.conflict:vfTypeAllowed("titulacao","create")),
          canCreate:()=>vfTypeAllowed("titulacao","create"),canExport:()=>vfTypeAllowed("titulacao","download"),verifyExport:()=>verifyAction("download","titulacao"),sharedHeader:true,onHome:close,onNew:()=>{rev=null;recordId=null;},onBack:()=>{titulacaoMount?.destroy();titulacaoMount=null;step=key?4:0;render(true)},
          onSave:async record=>{const current=recordId?store.list("titulacao").find(x=>x.id===recordId):null;if(!await verifyAction(recordId?"edit":"create","titulacao",current))throw Error("Sem autorização.");
            const result=await store.save("titulacao",record,recordId===record.id?rev:null);recordId=result.record.id;rev=store.list("titulacao").find(x=>x.id===recordId)?.revision??null;return result;}
        });return;
      }
      if(b.dataset.degranaArea&&step===1){const a=fieldAreas().find(a=>a.area===b.dataset.degranaArea);if(!a)return;d.area=a.area;d.variety=a.variety;d.producer="EXPOFRUT";d.origin="internal";exported=false;resetPdf();render();return;}
      if(b.dataset.openMode){if(!await verifyAction("create",b.dataset.openMode==="contentor"?"contentores":"caixas"))return;startNew(b.dataset.openMode);step=1;render(true);return;}
      if(b.dataset.pick){if(!actionAllowed("reports_write"))return;picker=b.dataset.pick;pickValues=picker==="classes"?d.selectedClasses.slice():d.selectedLines.map(String);step=5;render(true);return;}
      if(b.dataset.qty){if(!actionAllowed("reports_write"))return;const l=d.lines.find(x=>x.line===+b.dataset.qty);l.count=Math.max(vfContainer(d)?1:0,Math.min(100-(count()-l.count),l.count+Number(b.dataset.delta)));exported=false;resetPdf();render();return;}
      if(b.dataset.edit){if(!actionAllowed("reports_write"))return;const box=lookup(b.dataset.edit);box.override=!box.override;b.setAttribute("aria-expanded",String(box.override));q('[data-override="'+b.dataset.edit+'"]',dialog).hidden=!box.override;return;}
      if(b.dataset.histRetire){
        if(!permitted())return;
        const id=b.dataset.histRetire,store=vfGetCloud(),entry=store?.list().find(x=>x.id===id),legacy=entry?null:vfCombinedHistory(owner).find(x=>x.id===id);
        if(!store||(!entry&&!legacy))return;
        const type=entry?.type||(legacy.report.contentor?"contentores":"caixas");
        const meta=entry?.payload?.d||entry?.payload||legacy?.d||{};
        const revision=entry?.localArchive?0:(entry?.revision??0);
        if(!vfTypeAllowed(type,"delete")||(!vfOwner(me)&&revision<1))return;
        if(!confirm("Excluir esta avaliação do histórico? "+[meta.area,meta.variety,meta.date].filter(Boolean).join(" · ")+"\nO registro será retirado em todos os dispositivos. Esta ação não apaga os dados oficiais do estoque."))return;
        if(!navigator.onLine||offlineMode){notice="Conecte-se para confirmar a exclusão na nuvem.";render();return;}
        actionBusy=true;
        try{
          if(!await verifyAction("delete",type,entry))throw Error("Sem autorização para excluir esta avaliação.");
          await store.retireReport(id,type,revision);
          historySelected=historySelected.filter(x=>x!==id);notice="Avaliação excluída do histórico.";
        }catch(e){
          notice=String(e.message||"Não foi possível excluir.");
          if(e.status===409)await store.sync();
        }finally{actionBusy=false;render(true);}
        return;
      }
      if(b.dataset.histToggle){const id=b.dataset.histToggle;historySelected=historySelected.includes(id)?historySelected.filter(x=>x!==id):[...historySelected.slice(-1),id];render();return;}
      if(b.dataset.histEdit){const record=vfCombinedHistory(owner).find(h=>h.id===b.dataset.histEdit),entry=record?._cloud;if(!entry||entry.conflict||!await verifyAction("edit",entry.type,entry))return;resetPdf();d=vfClone(record.d);d.selectedClasses ||= [];d.selectedLines ||= [];draftId=entry.id;editingRevision=entry.revision;viewing=null;exported=false;step=identityIssue()?1:2;render(true);return;}
      if(b.dataset.histOpen){historyTypeOpen=false;historyTypeQuery="";try{const record=vfCombinedHistory(owner).find(h=>h.id===b.dataset.histOpen);if(!record)throw Error();resetPdf();viewing=record;draftId=null;d=vfClone(record.d);exported=true;step=3;render(true);}catch{notice="Não foi possível abrir a avaliação.";render();}return;}
      if(act==="pick-confirm"||act==="pick-cancel"){if(!actionAllowed("reports_write"))return;if(act==="pick-confirm"&&!applyPicker())return;picker=null;step=1;render(true);return;}
      if(act==="history-type-toggle"&&step===4){historyTypeOpen=!historyTypeOpen;if(!historyTypeOpen)historyTypeQuery="";render();(historyTypeOpen?q("[data-history-type-search]",dialog)||q('[data-history-type][aria-pressed="true"]',dialog):q("[data-act=history-type-toggle]",dialog))?.focus({preventScroll:true});return;}
      if(b.dataset.historyType&&step===4){const allowed=b.dataset.historyType==="all"||vfHistoryTypes.some(t=>t.key===b.dataset.historyType&&vfCanReadType(t.key));if(!allowed)return;historyFilters.type=b.dataset.historyType;historySelected=[];historyLimit=40;historyTypeOpen=false;historyTypeQuery="";render();q("[data-act=history-type-toggle]",dialog)?.focus({preventScroll:true});return;}
      if(act==="history-clear"){historyFilters={query:"",type:"all",variety:"",date:""};historySelected=[];historyLimit=40;historyTypeOpen=false;historyTypeQuery="";render();q("[data-history-filter=query]",dialog)?.focus({preventScroll:true});return;}
      if(act==="history-more"){historyLimit+=40;render();return;}
      if(act==="history"){historyTypeOpen=false;historyTypeQuery="";if(step===3&&!viewing&&!exported&&!await saveCurrent()){render();return;}resetPdf();viewing=null;historySelected=[];step=4;render(true);vfRefreshCloud();return;}
      if(act==="home"){askClose();return;}
      if(act==="back"){if(step===5){picker=null;step=1;render(true);}else if(step===4){startNew();step=0;render(true);}else if(step===3&&viewing){viewing=null;resetPdf();step=4;render(true);}else if(step>1){resetPdf();step--;render(true);}else if(step===1){if(dirtyDraft()&&!confirm("Voltar aos formulários e descartar a avaliação?"))return;startNew();step=0;render(true);}else askClose();return;}
      if(act==="next"&&!b.disabled&&ready()){if(!await verifyAction("reports_write"))return;
        if(step===1){for(const l of d.lines){if(l.boxes.slice(l.count).some(hasMeasurement)&&!confirm("Remover valores das caixas excluídas?"))return;}for(const l of d.lines)l.boxes=Array.from({length:l.count},(_,i)=>l.boxes[i]||{value:"",full:"",empty:"",loose:"",boxNumber:String(i+1).padStart(2,"0")});}
        step++;if(step===3&&!await saveCurrent()){step=2;render();return;}render(true);return;
      }
      if(act==="new"){if(step!==3||!await verifyAction("create",activeType()))return;if(dirtyDraft()&&!confirm("Começar outra avaliação sem salvar esta?"))return;const mode=vfContainer(d)?"contentor":"box";startNew(mode);step=1;render(true);return;}
      if(act==="backup-copy"){if(!await verifyAction("reports_restore"))return;
        try{const data=JSON.stringify({version:1,account:[owner.username,owner.id||null],records:vfHistoryRead(owner)});if(data.length>1000000)throw Error("Backup muito grande");let ok=false;
          try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(data);ok=true;}}catch{}
          if(!ok&&permitted()){const t=document.createElement("textarea");t.value=data;t.setAttribute("readonly","");dialog.append(t);try{t.focus();t.select();t.setSelectionRange(0,t.value.length);ok=!!document.execCommand("copy");}finally{t.remove();}}
          notice=ok?"Backup copiado. Guarde em local privado.":"Não foi possível copiar o backup.";
        }catch{notice="Não foi possível exportar o backup.";}if(permitted())render();return;
      }
      if(act==="backup-restore"){if(!await verifyAction("reports_restore"))return;
        try{const raw=q("[data-backup-input]",dialog)?.value||"";if(raw.length>1000000)throw Error();const backup=JSON.parse(raw);
          if(backup?.version!==1||JSON.stringify(backup.account)!==JSON.stringify([owner.username,owner.id||null])||!Array.isArray(backup.records)||backup.records.length>500)throw Error();
          const valid=h=>h?.version===1&&/^[a-zA-Z0-9-]{1,100}$/.test(h.id)&&Number.isFinite(h.at)&&Number.isFinite(h.updatedAt)&&Array.isArray(h.d?.lines)&&Array.isArray(h.report?.rows)&&h.report.rows.length>0&&h.report.rows.length<=100&&Array.isArray(h.report.groups)&&Number.isFinite(h.report.mean)&&Number.isFinite(h.report.min)&&Number.isFinite(h.report.max)&&h.report.groups.every(g=>Array.isArray(g.rows)&&g.rows.length&&typeof g.label==="string")&&h.report.rows.every(b=>typeof b.index==="string"&&Number.isFinite(vfNum(b.value))&&vfNum(b.value)>=0&&vfNum(b.value)<=100&&(!h.report.contentor||[b.full,b.empty,b.loose,b.net].every(Number.isFinite)));
          if(!backup.records.every(valid))throw Error();const prefix=vfHistoryPrefix(owner);let added=0;for(const h of backup.records){const k=prefix+h.id;if(localStorage.getItem(k)!==null)continue;try{localStorage.setItem(k,JSON.stringify(h));added++;}catch{notice=added+" avaliações restauradas; espaço insuficiente para o restante. Nenhum registro foi apagado.";render();return;}}notice=added+" avaliações restauradas. As existentes foram preservadas.";
        }catch{notice="Backup inválido ou de outra conta. Nenhum registro foi alterado.";}render();return;
      }
      if(act==="copy"){if(!viewing&&identityIssue()){notice=identityIssue();render();return;}if(!await verifyAction("reports_export"))return;
        const v=vfText(d,report());let ok=false;
        try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(v);ok=true;}}catch{}
        if(!ok&&permitted()){const t=document.createElement("textarea");t.value=v;t.setAttribute("readonly","");t.style.cssText="position:absolute;left:0;top:0;opacity:0;width:1px;height:1px";dialog.append(t);try{t.focus();t.select();t.setSelectionRange(0,t.value.length);ok=!!document.execCommand("copy");}catch{}finally{t.remove();}}
        if(!permitted())return;exported=ok||exported;notice=ok?"Relatório copiado. Cole na conversa do WhatsApp.":"Não foi possível copiar automaticamente. Selecione o texto na prévia.";render();if(!ok){const preview=q(".vf-whatsapp-preview",dialog);preview.open=true;preview.scrollIntoView({block:"nearest"});const manual=q(".vf-copy-source",dialog);manual.hidden=false;manual.focus();manual.select();manual.setSelectionRange(0,manual.value.length);}return;
      }
      if(act==="pdf"||act==="pdf-picker"){if(!viewing&&identityIssue()){notice=identityIssue();render();return;}if(!await verifyAction("download"))return;
        const pick=act==="pdf-picker",status=m=>{notice=m;const n=q(".vf-notice",dialog);if(n)n.textContent=m;};
        const controls=[...dialog.querySelectorAll('[data-act="pdf"],[data-act="pdf-picker"]')];
        controls.forEach(x=>x.disabled=true);
        let blob;
        resetPdf();status("Preparando PDF…");
        try{
          blob=vfPdf(d,report());
          if(!blob||blob.size<10||blob.type!=="application/pdf")throw Error("Documento vazio ou inválido.");
          const [day,month,rawYear]=String(d.date||vfDate()).replace(/[^0-9/]/g,"").split("/");const year=rawYear?.length===2?"20"+rawYear:rawYear;
          if(!/^\d{1,2}$/.test(day)||!/^\d{1,2}$/.test(month)||!/^\d{4}$/.test(year))throw Error("Data inválida.");
          filename="VITRA-degrana-"+(vfContainer(d)?"contentor-":"caixa-")+year+"-"+month.padStart(2,"0")+"-"+day.padStart(2,"0")+".pdf";
        }catch(err){
          status("Falha ao gerar PDF: "+String(err?.message||"erro na composição").replace(/[\r\n]+/g," ").slice(0,140)+". A avaliação continua no histórico.");
          if(permitted())render();return;
        }
        try{
          const host=window.parent?.VitraNative,cap=window.Capacitor?.Plugins?.VitraPdfExport||window.Capacitor?.PluginHeaders?.some?.(p=>p.name==="VitraPdfExport")?window.Capacitor:window.parent?.Capacitor;
          const bridge=cap?.Plugins?.VitraPdfExport,method=pick?"savePdfAs":"savePdf",header=cap?.PluginHeaders?.find?.(h=>h.name==="VitraPdfExport"&&h.methods?.some(m=>m.name===method));
          const fallback=typeof bridge?.[method]==="function"?args=>bridge[method](args):header&&typeof cap.nativePromise==="function"?args=>cap.nativePromise("VitraPdfExport",method,args):null;
          const nativeSave=host?.hasPdfChannel?.()&&typeof host.savePdf==="function"?args=>host.savePdf(args,pick):fallback;
          if(nativeSave){
            status(pick?"Escolha a pasta e confirme o salvamento.":"Gravando PDF em Downloads/VITRA…");
            const bytes=new Uint8Array(await blob.arrayBuffer());if(!actionAllowed("download"))return;if(bytes[0]!==37||bytes[1]!==80||bytes[2]!==68||bytes[3]!==70||bytes[4]!==45)throw Error("PDF inválido.");
            let bin="";for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
            let timer;let result;
            try{result=await Promise.race([Promise.resolve(nativeSave({filename,base64:btoa(bin)})),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("O Android não respondeu ao pedido.")),pick?180000:22000);})]);}
            finally{clearTimeout(timer);}
            if(result?.saved===true){exported=true;status(pick?"PDF salvo: "+(result.filename||filename):"PDF salvo em Downloads/VITRA: "+(result.filename||filename));}
            else if(result?.cancelled===true){status("Salvamento cancelado. A avaliação permanece no histórico.");}
            else{status(String(result?.message||"Android não confirmou o salvamento.").slice(0,180)+(pick?" Tente outra pasta.":" Use Salvar em…"));}
          }else if(host||window.Capacitor?.isNativePlatform?.()){
            status("Canal de salvamento indisponível nesta versão do app. A avaliação permanece no histórico. Abra o Vitra atualizado ou o site no Chrome.");
          }else if(typeof window.showSaveFilePicker==="function"&&window.top===window){
            try{const handle=await window.showSaveFilePicker({suggestedName:filename,types:[{description:"Documento PDF",accept:{"application/pdf":[".pdf"]}}]});const stream=await handle.createWritable();await stream.write(blob);await stream.close();exported=true;status("PDF salvo: "+filename);}
            catch(err){if(err?.name==="AbortError"){status("Salvamento cancelado.");}else{url=URL.createObjectURL(blob);status("Arquivo preparado. Toque no link abaixo para salvar o PDF.");}}
          }else{
            url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;dialog.append(a);a.click();a.remove();status("PDF preparado. Confira os Downloads ou toque no link abaixo.");
          }
        }catch(err){
          const msg=String(err?.message||"O dispositivo não confirmou o salvamento.").replace(/[\r\n]+/g," ").slice(0,150);
          if(window.parent?.VitraNative||window.Capacitor?.isNativePlatform?.()){status("Falha ao salvar PDF: "+msg+(pick?" Tente outra pasta.":" Use Salvar em…"));}
          else{url=URL.createObjectURL(blob);status("Falha no download: "+msg+" Toque no link abaixo para salvar.");}
        }
        if(permitted())render();return;
      }
      }finally{actionBusy=false;}
    });
    render(true);
  }

  // Official stock: existing stock permission; performance has its own independent permission.
  const stockGrant=p=>p?.enabled===true&&(p.role==="master"||p.module_access?.stock!==false);
  const vpAllowed=()=>stockGrant(me)&&(offlineMode||!navigator.onLine?sameAccount(me,offlineProfile())&&stockGrant(offlineProfile()):!!session?.access_token);
  const vpKey="vitra_panorama_test_owner_v1",vpPhotoKey="vitra_panorama_opened_photos_v1",vpIndexKey="vitra_stock_indices_v1";
  let vpPhotoQueue=Promise.resolve();
  let vpCacheEpoch=0;
  const stockMem={stock:null,index:null},stockPending={stock:null,index:null};
  async function vpStore(mode,op){
    const db=await new Promise((resolve,reject)=>{const req=indexedDB.open("vitra-panorama-private-v2",1);req.onupgradeneeded=()=>req.result.createObjectStore("owner");req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Cache indisponível"));});
    try{return await new Promise((resolve,reject)=>{const tx=db.transaction("owner",mode);let req;tx.oncomplete=()=>resolve(req?.result);tx.onabort=()=>reject(tx.error||Error("Cache cancelado"));tx.onerror=()=>reject(tx.error||Error("Cache indisponível"));try{req=op(tx.objectStore("owner"));}catch(e){tx.abort();reject(e);}});}finally{db.close();}
  }
  const vpClear=()=>{vpCacheEpoch++;stockMem.stock=stockMem.index=null;stockPending.stock=stockPending.index=null;try{localStorage.removeItem(vpKey);localStorage.removeItem(vpIndexKey)}catch{};void vpStore("readwrite",s=>{s.delete(vpPhotoKey);s.delete(vpIndexKey);return s.delete(vpKey)}).catch(()=>{});};
  window.addEventListener("vitra:logout",vpClear);
  async function vpCrypt(data,read=false,kind="stock"){
    const grant=offlineGrant(),allowed=kind==="index"?canPerformance:vpAllowed,k=kind==="index"?grant?.stockIndexKey:grant?.stockKey||(vfOwner(me)?grant?.labelKey:null);
    if(!k||!sameAccount(grant.profile,me)||!allowed())return null;
    const key=await crypto.subtle.importKey("raw",Uint8Array.from(atob(k),c=>c.charCodeAt(0)),"AES-GCM",false,[read?"decrypt":"encrypt"]);
    if(read){
      const parsed=JSON.parse(data),iv=Uint8Array.from(atob(parsed.iv),c=>c.charCodeAt(0)),bytes=Uint8Array.from(atob(parsed.data),c=>c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv},key,bytes)));
    }
    const iv=crypto.getRandomValues(new Uint8Array(12)),bytes=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(JSON.stringify(data))));
    let raw="";for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return JSON.stringify({iv:btoa(String.fromCharCode(...iv)),data:btoa(raw)});
  }
  async function vpReadCache(kind="stock"){
    const allowed=kind==="index"?canPerformance:vpAllowed,key=kind==="index"?vpIndexKey:vpKey;
    if(!allowed())return null;
    try{const encrypted=await vpStore("readonly",s=>s.get(key));if(encrypted&&allowed()){const data=await vpCrypt(encrypted,true,kind);if(data)return data;}}catch{}
    try{return await vpCrypt(localStorage.getItem(key),true,kind)}catch{return null}
  }
  async function vpWriteCache(data,kind="stock"){
    const allowed=kind==="index"?canPerformance:vpAllowed,key=kind==="index"?vpIndexKey:vpKey;
    const epoch=vpCacheEpoch,owner=me;const valid=()=>epoch===vpCacheEpoch&&sameAccount(owner,me)&&allowed();
    try{const encrypted=await vpCrypt(data,false,kind);if(!encrypted||!valid())return false;
      try{await vpStore("readwrite",s=>{if(!valid())throw Error("Sessão alterada");return s.put(encrypted,key)});if(!valid())return false;try{localStorage.removeItem(key)}catch{};return true;}
      catch{if(!valid())return false;localStorage.setItem(key,encrypted);return true;}
    }catch{return false}
  }
  // Pré-colheita: titular exclusivo, cache separado do estoque e sem gravação nos módulos oficiais.
  // Official field source; existing grants, no new editing permission.
  const fieldPilotKey="vitra_field_pilot_owner_v1",fieldPilotPhotosKey="vitra_field_pilot_photos_v1";
  let fieldPilotMem=null,fieldPilotPending=null,fieldPilotEpoch=0,fieldPhotoQueue=Promise.resolve(),fieldSessionSignature="";
  const fieldPilotAllowed=()=>fieldGrant(me)&&(vfLocal()?sameAccount(me,offlineProfile())&&fieldScope(me)===fieldScope(offlineProfile()):!!session?.access_token);
  window.VITRA_FIELD_PILOT_ALLOWED=fieldPilotAllowed;
  window.VITRA_FIELD_PILOT_OWNER=()=>vfOwner(me);
  function fieldCacheKey(key,owner=me){return key+":official:"+encodeURIComponent(String(owner?.id||owner?.username||""));}
  function fieldClear(owner,removeCache=false){
    fieldPilotEpoch++;fieldPilotMem=null;fieldPilotPending=null;
    const z=document.querySelector(".vf-pilot-zoom");if(z?.open)z.close();z?.remove();window.VITRA_FIELD_PILOT_CLEAR?.();
    if(removeCache&&owner)void vpStore("readwrite",s=>{s.delete(fieldCacheKey(fieldPilotPhotosKey,owner));s.delete(fieldCacheKey(fieldPilotKey,owner));if(vfOwner(owner)){s.delete(fieldPilotPhotosKey);s.delete(fieldPilotKey);}}).catch(()=>{});
  }
  window.addEventListener("vitra:logout",()=>{const owner=fieldPilotMem?.owner||fieldPilotPending?.owner||me||offlineProfile();fieldSessionSignature="";fieldClear(owner,true)});
  async function fieldCrypt(data,read=false){
    const grant=offlineGrant(),k=grant?.fieldKey||(vfOwner(me)?grant?.stockKey||grant?.labelKey:null);
    if(!k||!sameAccount(grant?.profile,me)||fieldScope(grant.profile)!==fieldScope(me)||!fieldPilotAllowed())return null;
    const key=await crypto.subtle.importKey("raw",Uint8Array.from(atob(k),c=>c.charCodeAt(0)),"AES-GCM",false,[read?"decrypt":"encrypt"]);
    if(read){const p=JSON.parse(data),iv=Uint8Array.from(atob(p.iv),c=>c.charCodeAt(0)),bytes=Uint8Array.from(atob(p.data),c=>c.charCodeAt(0));return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv},key,bytes)));}
    const iv=crypto.getRandomValues(new Uint8Array(12)),bytes=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(JSON.stringify(data))));
    let raw="";for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));return JSON.stringify({iv:btoa(String.fromCharCode(...iv)),data:btoa(raw)});
  }
  async function fieldPilotRead(key){
    if(!fieldPilotAllowed())return null;const owner=me,scope=fieldScope(me),epoch=fieldPilotEpoch,valid=()=>epoch===fieldPilotEpoch&&sameAccount(owner,me)&&scope===fieldScope(me)&&fieldPilotAllowed();
    try{
      let encrypted=await vpStore("readonly",s=>s.get(fieldCacheKey(key,owner)));if(!encrypted&&vfOwner(owner))encrypted=await vpStore("readonly",s=>s.get(key));
      if(!encrypted||!valid())return null;const data=await fieldCrypt(encrypted,true);return valid()?data:null;
    }catch{return null}
  }
  async function fieldPilotWrite(key,data,valid){try{const owner=me,encrypted=await fieldCrypt(data);if(!encrypted||!valid())return false;await vpStore("readwrite",s=>{if(!valid())throw Error("Sessão alterada");return s.put(encrypted,fieldCacheKey(key,owner))});return valid()}catch{return false}}
  function fieldPilotAcquire(){
    if(!fieldPilotAllowed())return Promise.reject(Error("Sem autorização."));
    const owner=me,scope=fieldScope(me),complete=fieldModules(me).length===4,epoch=fieldPilotEpoch,valid=()=>epoch===fieldPilotEpoch&&sameAccount(owner,me)&&scope===fieldScope(me)&&fieldPilotAllowed();
    const sameCache=fieldPilotMem?.scope===scope&&sameAccount(fieldPilotMem?.owner,owner);
    if(fieldPilotPending?.scope===scope&&sameAccount(owner,fieldPilotPending.owner))return fieldPilotPending.promise;
    const pending={owner,scope,promise:null};
    pending.promise=(async()=>{
      const cached=sameCache?null:await fieldPilotRead(fieldPilotKey);
      const accepted=cached&&(cached.scope===scope||(!cached.scope&&vfOwner(owner)&&complete));
      const prior=sameCache?fieldPilotMem.data:accepted?{...cached,scope,complete,cacheSaved:true}:null;
      if(!valid())throw Error("Sessão alterada.");
      if(vfLocal()){if(!prior)throw Error("Nenhuma cópia offline disponível.");const next={...prior,offline:true};fieldPilotMem={owner,scope,data:next};return next;}
      try{
        await freshSession();if(!valid())throw Error("Sessão alterada.");
        const res=await timedFetch(settings.url+"/functions/v1/vitra-field-pilot",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json",apikey:settings.publishableKey,Authorization:"Bearer "+session.access_token},body:JSON.stringify({action:"list",known:prior?.status?.fingerprint||null})});
        const data=await res.json();if(!valid())throw Error("Sessão alterada.");
        if(res.status===401||res.status===403){fieldClear(owner,true);throw Object.assign(Error("Sem autorização."),{denied:true});}
        if(!res.ok||!data.ok)throw Error(data.message||"Consulta indisponível.");
        if(data.scope!==scope||data.complete!==complete)throw Error("Escopo da consulta inválido.");
        if(data.unchanged&&prior){const next={...prior,status:data.status,scope,complete,offline:false};if(prior.cacheSaved===false||cached&&!cached.scope||prior.status?.last_success!==data.status?.last_success)next.cacheSaved=await fieldPilotWrite(fieldPilotKey,{ok:true,status:next.status,rows:next.rows,scope,complete},valid);if(!valid())throw Error("Sessão alterada.");fieldPilotMem={owner,scope,data:next};return next;}
        if(!Array.isArray(data.rows))throw Error("Histórico incompleto.");
        const ids=new Set(data.rows.map(r=>r.id));if(ids.size!==data.rows.length||data.rows.length!==data.status.source_rows||complete&&prior?.rows?.some(r=>!ids.has(r.id)))throw Error("Histórico incompleto.");
        const next={...data,offline:false,cacheSaved:await fieldPilotWrite(fieldPilotKey,data,valid)};if(!valid())throw Error("Sessão alterada.");fieldPilotMem={owner,scope,data:next};
        // Data may leave a partial module after a harvest movement. Never keep
        // an opened photo accessible in the local cache after its read scope ends.
        fieldPhotoQueue=fieldPhotoQueue.catch(()=>{}).then(async()=>{if(!valid())return;const old=await fieldPilotRead(fieldPilotPhotosKey);if(!Array.isArray(old)||!valid())return;const authorized=new Set(data.rows.flatMap(r=>(r.photos||[]).map(p=>r.id+"|"+r.revision+"|"+p.url))),legacy=new Set(data.rows.filter(r=>Number(r.revision)===1).flatMap(r=>(r.photos||[]).map(p=>p.url)));const keep=old.filter(x=>x.key?authorized.has(x.key):legacy.has(x.url));if(keep.length!==old.length)await fieldPilotWrite(fieldPilotPhotosKey,keep,valid);}).catch(()=>{});
        return next;
      }catch(e){if(!valid()||e.denied)throw e;if(prior){const next={...prior,offline:true};fieldPilotMem={owner,scope,data:next};return next;}throw e;}
    })().finally(()=>{if(fieldPilotPending===pending)fieldPilotPending=null});fieldPilotPending=pending;return pending.promise;
  }
  function refreshFieldPilot(){
    const sig=me?String(me.id||me.username)+"|"+fieldScope(me):"";
    if(sig!==fieldSessionSignature){fieldClear(fieldPilotMem?.owner||fieldPilotPending?.owner,!!fieldSessionSignature);fieldSessionSignature=sig;}
    if(!document.hidden&&fieldPilotAllowed())void fieldPilotAcquire().then(data=>window.VITRA_FIELD_PILOT_UPDATE?.(data)).catch(()=>{window.VITRA_FIELD_PILOT_FALLBACK?.()});
  }
  window.VITRA_FIELD_REFRESH=refreshFieldPilot;
  window.addEventListener("online",refreshFieldPilot);
  window.addEventListener("offline",refreshFieldPilot);
  document.addEventListener("visibilitychange",refreshFieldPilot);
  setInterval(refreshFieldPilot,60000);
  // The source serves several photos as octet-stream. Decode their real format,
  // using the same source path as stock, with an authenticated proxy fallback.
  const fieldPhotoMime=b=>b[0]===255&&b[1]===216&&b[2]===255?"image/jpeg":b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10?"image/png":String.fromCharCode(...b.slice(0,4))==="RIFF"&&String.fromCharCode(...b.slice(8,12))==="WEBP"?"image/webp":null;
  const fieldPhotoContext=(url,recordId,revision)=>{
    if(!fieldPilotAllowed()||fieldPilotMem?.scope!==fieldScope(me)||!fieldPilotMem?.data.rows.some(r=>r.id===recordId&&Number(r.revision)===Number(revision)&&r.photos?.some(p=>p.url===url)))throw Error("Foto sem autorização ou avaliação atualizada.");
    const allowedImage=u=>typeof u==="string"&&/^https:\/\/download\.paripassu\.com\.br\/(?:public\/clicq\/(?:[A-Za-z0-9_-]+\/)+[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)|backup\/checklist2\/files\/aplicacao_questionario\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/\d{10,17}\.(?:jpg|jpeg|png|webp))$/i.test(u);if(!allowedImage(url))throw Error("Foto inválida.");
    const owner=me,epoch=fieldPilotEpoch;
    return ()=>epoch===fieldPilotEpoch&&fieldPilotAllowed()&&sameAccount(owner,me)&&fieldPilotMem?.scope===fieldScope(me)&&fieldPilotMem?.data.rows.some(r=>r.id===recordId&&Number(r.revision)===Number(revision)&&r.photos?.some(p=>p.url===url));
  };
  async function fieldPhotoResponse(url,options,timeout){
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout),max=12*1024*1024;
    try{
      const res=await fetch(url,{...options,signal:ctrl.signal});
      if(!res.ok||Number(res.headers.get("content-length"))>max)throw Error("Foto indisponível.");
      let blob;
      if(res.body?.getReader){const reader=res.body.getReader(),chunks=[];let size=0;
        try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw Error("Foto muito grande.");}chunks.push(value);}}finally{reader.releaseLock()}
        blob=new Blob(chunks);
      }else blob=await res.blob();
      if(!blob.size||blob.size>max)throw Error("Foto indisponível.");
      const mime=fieldPhotoMime(new Uint8Array(await blob.slice(0,12).arrayBuffer()));if(!mime)throw Error("Formato de foto indisponível.");
      return new Blob([blob],{type:mime});
    }finally{clearTimeout(timer);}
  }
  async function fieldPhotoBlob(url,valid,needCache,recordId,revision){
    const stored=await fieldPilotRead(fieldPilotPhotosKey),cacheKey=recordId+"|"+revision+"|"+url,cached=Array.isArray(stored)?stored.find(p=>p.key===cacheKey||(!p.key&&Number(revision)===1&&p.url===url)):null;
    if(!valid())throw Error("Sessão alterada.");
    if(cached)return new Blob([Uint8Array.from(atob(cached.data),c=>c.charCodeAt(0))],{type:cached.mime});
    if(!navigator.onLine||offlineMode)throw Error("Foto ainda não aberta neste aparelho. Disponível quando voltar à internet.");
    let blob;
    try{blob=await fieldPhotoResponse(url,{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",cache:"no-store"},12000);}
    catch(e){if(!valid())throw Error("Sessão alterada.");await freshSession();if(!valid())throw Error("Sessão alterada.");
      blob=await fieldPhotoResponse(settings.url+"/functions/v1/vitra-field-pilot",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json",apikey:settings.publishableKey,Authorization:"Bearer "+session.access_token},body:JSON.stringify({action:"photo",url,recordId,revision})},35000);}
    if(!valid())throw Error("Sessão alterada.");
    if(needCache){const copy=blob;fieldPhotoQueue=fieldPhotoQueue.catch(()=>{}).then(async()=>{if(!valid())return;const arr=new Uint8Array(await copy.arrayBuffer());let raw="";for(let i=0;i<arr.length;i+=8192)raw+=String.fromCharCode(...arr.subarray(i,i+8192));if(!valid())return;const item={key:cacheKey,url,mime:copy.type,data:btoa(raw)},prev=await fieldPilotRead(fieldPilotPhotosKey)||[];let total=item.data.length;const next=[item];for(const x of prev){if(x.key!==cacheKey&&!(x.url===url&&!x.key)&&total+x.data.length<20*1024*1024){next.push(x);total+=x.data.length}}await fieldPilotWrite(fieldPilotPhotosKey,next,valid)});}
    return blob;
  }
  async function fieldPhotoDataURL(blob){
    // Data URLs avoid Blob URL decoding inconsistencies on mobile Safari/WebKit.
    const bytes=new Uint8Array(await blob.arrayBuffer());let raw="";
    for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return "data:"+blob.type+";base64,"+btoa(raw);
  }
  window.VITRA_FIELD_PILOT_THUMB=async(button,url,label,recordId,revision)=>{
    const valid=fieldPhotoContext(url,recordId,revision);if(!button.isConnected||!valid())return;
    button.textContent="Carregando…";
    try{
      const blob=await fieldPhotoBlob(url,()=>valid()&&button.isConnected,false,recordId,revision);
      if(!valid()||!button.isConnected)return;
      const data=await fieldPhotoDataURL(blob),im=document.createElement("img");im.alt=label;if(!valid()||!button.isConnected)return;
      button.replaceChildren(im);
      await new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(Error("Não foi possível decodificar a miniatura."));im.src=data;});
      if(valid()&&button.isConnected)button.dataset.ready="true";
    }catch(e){if(valid()&&button.isConnected){button.textContent=navigator.onLine?"Toque para abrir":"Disponível online";button.dataset.photoState=e?.message==="Não foi possível decodificar a miniatura."?"decode":"unavailable";}}
  };
  window.VITRA_FIELD_PILOT_OPEN_PHOTO=(url,label,recordId,revision,collection,index=0)=>{
    try{fieldPhotoContext(url,recordId,revision)}catch{return;}
    const entries=Array.isArray(collection)&&collection.length?collection:[{url,label}];
    const old=document.querySelector(".vf-pilot-zoom");if(old){if(old.open)old.close();old.remove();}
    const d=document.createElement("dialog");d.className="vf-pilot-zoom";d.dataset.recordId=recordId;d.dataset.revision=String(revision);d.setAttribute("aria-labelledby","vf-pilot-photo-group");
    d.innerHTML='<header><div><strong id="vf-pilot-photo-group" data-photo-group></strong></div><button type="button" data-photo-close aria-label="Fechar foto">✕</button></header><div class="vf-pilot-view-body" aria-live="polite"></div><footer><button type="button" data-photo-prev aria-label="Foto anterior">‹ <span>Anterior</span></button><span data-photo-counter></span><button type="button" data-photo-next aria-label="Próxima foto"><span>Próxima</span> ›</button></footer>';
    document.body.append(d);const content=d.querySelector(".vf-pilot-view-body"),previous=d.querySelector("[data-photo-prev]"),next=d.querySelector("[data-photo-next]"),counter=d.querySelector("[data-photo-counter]");
    let cursor=Math.max(0,Math.min(entries.length-1,index)),generation=0;
    function message(text){const p=document.createElement("p");p.textContent=text;content.replaceChildren(p);}
    async function view(){
      const turn=++generation,entry=entries[cursor];let valid;
      try{valid=fieldPhotoContext(entry.url,recordId,revision)}catch{message("Avaliação atualizada. Feche a foto e abra novamente.");return;}
      const active=()=>valid()&&d.isConnected&&generation===turn;
      d.querySelector("[data-photo-group]").textContent=entry.group||String(entry.label||"Foto").replace(/ · foto \d+$/i,"");counter.textContent=(cursor+1)+" de "+entries.length;previous.disabled=cursor===0;next.disabled=cursor===entries.length-1;message("Carregando foto…");
      try{
        const blob=await fieldPhotoBlob(entry.url,valid,true,recordId,revision);if(!active())return;
        const data=await fieldPhotoDataURL(blob),im=document.createElement("img");im.alt=entry.label;if(!active())return;
        content.replaceChildren(im);
        await new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(Error("Não foi possível decodificar esta foto."));im.src=data;});
      }catch(e){if(active()){message(e?.message||"Não foi possível exibir esta foto.");if(navigator.onLine&&!offlineMode){const retry=document.createElement("button");retry.type="button";retry.className="vf-pilot-view-retry";retry.textContent="Tentar novamente";retry.onclick=view;content.append(retry);}}}
    }
    function move(delta){const candidate=cursor+delta;if(candidate<0||candidate>=entries.length)return;cursor=candidate;void view();}
    previous.onclick=()=>move(-1);next.onclick=()=>move(1);d.querySelector("[data-photo-close]").onclick=()=>d.close();d.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"){e.preventDefault();move(-1)}else if(e.key==="ArrowRight"){e.preventDefault();move(1)}});
    d.addEventListener("close",()=>{generation++;d.remove()},{once:true});d.showModal();void view();
  };

  // One authenticated cache pipeline for both official views. Fetch only on a new source revision.
  function acquireStock(kind="stock"){
    const allow=kind==="index"?canPerformance:vpAllowed;
    if(!allow())return Promise.reject(Error("Sem autorização."));
    const owner=me,epoch=vpCacheEpoch,valid=()=>epoch===vpCacheEpoch&&sameAccount(owner,me)&&allow();
    if(stockPending[kind]&&sameAccount(stockPending[kind].owner,owner))return stockPending[kind].promise;
    const pending={owner,promise:null};
    pending.promise=(async()=>{
      const inMemory=stockMem[kind],prior=(inMemory&&sameAccount(inMemory.owner,owner)?inMemory.data:null)||await vpReadCache(kind);
      if(!valid())throw Error("Sessão alterada.");
      if(offlineMode||!navigator.onLine){
        if(!prior)throw Error("Não há cópia offline disponível neste aparelho.");
        stockMem[kind]={owner,data:prior};return {data:prior,offline:true,warning:""};
      }
      try{
        await freshSession();if(!valid())throw Error("Sessão alterada.");
        const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),65000);
        let response,data;try{
          response=await fetch(settings.url+"/functions/v1/vitra-panorama-test",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json",apikey:settings.publishableKey,Authorization:"Bearer "+session.access_token},body:JSON.stringify({action:kind==="index"?"stock-index":"stock-list",known:prior?.status?.last_success||null}),signal:controller.signal});
          data=await response.json().catch(()=>null);
        }finally{clearTimeout(timer)}
        if(!valid())throw Error("Sessão alterada.");
        if(response.status===401||response.status===403){stockMem[kind]=null;throw Object.assign(Error("Sem autorização."),{denied:true})}
        if(!response.ok||!data?.ok)throw Error(data?.message||"Consulta indisponível.");
        if(data.unchanged&&prior){stockMem[kind]={owner,data:prior};return {data:prior,offline:false,warning:""};}
        if(!Array.isArray(data.rows))throw Error("Histórico inválido.");
        const ids=new Set(data.rows.map(r=>r.id)),vendors=new Set(data.rows.map(r=>String(r.inspectionId??"").replace(/\./g,"")));
        const count=Number(data.status?.source_rows);
        if(ids.size!==data.rows.length||vendors.size!==data.rows.length||vendors.has("")||data.rows.some(r=>!r.id||!perfISO(r.date))||(Number.isFinite(count)&&count>data.rows.length)||prior?.rows?.some(r=>!ids.has(r.id)))throw Error("Histórico recebido incompleto.");
        stockMem[kind]={owner,data};
        const saved=await vpWriteCache(data,kind);
        if(!valid())throw Error("Sessão alterada.");
        return {data,offline:false,warning:saved?"":"Dados online; cópia offline indisponível."};
      }catch(e){
        if(!valid()||e.denied)throw e;
        if(prior){stockMem[kind]={owner,data:prior};return {data:prior,offline:true,warning:"Consulta indisponível; exibindo o histórico preservado."};}
        throw e;
      }
    })().finally(()=>{if(stockPending[kind]===pending)stockPending[kind]=null;});
    stockPending[kind]=pending;return pending.promise;
  }
  const stockCountUI=data=>{
    const node=q('#vitraKpis [data-section="stock"] .kpi-total');if(!node)return;
    const count=data?.rows?.length;const strong=q("strong",node),unit=q("span",node);
    if(strong)strong.textContent=Number.isFinite(count)?String(count):"—";
    if(unit)unit.textContent=count===1?"avaliação":"avaliações";
  };
  function updateOfficialPerformance(root,result){
    if(!root?.isConnected||!canPerformance())return;
    const rs=perfPanoramaRecords(result.data.rows);
    const latest=perfLatest(rs);if(root.dataset.latest&&perfState.date===root.dataset.latest)perfState.date=latest;
    const signature=result.data.status?.last_success||result.data.rows.map(r=>r.id+":"+r.revision).join("|");
    if(root.dataset.signature===signature&&root.dataset.offline===String(result.offline))return;
    root.dataset.signature=signature;root.dataset.offline=String(result.offline);root.dataset.latest=latest;
    perfMarkup(root,rs,{subtitle:result.offline?"Câmara fria · Consulta offline":"Câmara fria"});
  }
  function refreshOfficialStock(){
    if(vpAllowed())void acquireStock("stock").then(r=>stockCountUI(r.data)).catch(()=>{if(!stockMem.stock)stockCountUI(null)});
    else stockCountUI(null);
    if(canPerformance())void acquireStock("index").then(r=>updateOfficialPerformance(q("#panel > .vip-card"),r)).catch(()=>{});
  }
  window.addEventListener("online",refreshOfficialStock);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshOfficialStock()});
  setInterval(()=>{if(!document.hidden)refreshOfficialStock()},60000);
  // Only enlarged photos are retained, with encryption and a bounded local cache.
  // No bulk download; explicit logout clears both pilot caches.
  async function vpOpenedPhotos(){
    if(!vpAllowed())return [];
    try{const value=await vpStore("readonly",s=>s.get(vpPhotoKey));if(!value)return [];const decoded=await vpCrypt(value,true);return Array.isArray(decoded)?decoded:[];}catch{return []}
  }
  function vpRememberPhoto(url,blobUrl){
    const localBlob=fetch(blobUrl).then(r=>r.blob()).catch(()=>null);
    const epoch=vpCacheEpoch,owner=me,valid=()=>epoch===vpCacheEpoch&&sameAccount(me,owner)&&vpAllowed();
    vpPhotoQueue=vpPhotoQueue.catch(()=>{}).then(async()=>{
      if(!valid())return;
      try{
        const blob=await localBlob;if(!valid()||!blob?.size||blob.size>12*1024*1024||!["image/jpeg","image/png","image/webp"].includes(blob.type))return;
        const bytes=new Uint8Array(await blob.arrayBuffer());let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
        const item={url,mime:blob.type,data:btoa(binary)},existing=(await vpOpenedPhotos()).filter(x=>x.url!==url&&typeof x.data==="string");
        let total=item.data.length;const next=[item];for(const x of existing){if(total+x.data.length>24*1024*1024)continue;next.push(x);total+=x.data.length;}
        if(!valid())return;const encrypted=await vpCrypt(next);if(!encrypted||!valid())return;
        await vpStore("readwrite",s=>{if(!valid())throw Error("Sessão alterada");return s.put(encrypted,vpPhotoKey)});
      }catch{}
    });
  }
  function openOfficialStock(){
    if(!vpAllowed()||q("#va-management-modal"))return;
    window.markMain?.("stock");
    const owner=me;
    const dialog=document.createElement("dialog");dialog.id="va-management-modal";dialog.className="vf-dialog vp-test-dialog";dialog.setAttribute("aria-label","Estoque câmara fria");
    const css=`
    #va-management-modal.vf-dialog.vp-test-dialog{width:100%!important;max-width:100%!important;margin:0!important}
    #va-management-modal.vf-dialog.vp-test-dialog>.vp-host{display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden}
    #va-management-modal.vf-dialog.vp-test-dialog .vp-main{margin:0!important;width:100%!important;max-width:none!important;padding-block:10px!important;gap:10px!important}
    #va-management-modal.vf-dialog.vp-test-dialog .vp-main>*:first-child{margin-top:0!important}
    #va-management-modal.vp-test-dialog .vp-main h3{font-size:15px!important;margin:0!important}
    #va-management-modal.vp-test-dialog .vp-main p{margin:0}
    #va-management-modal.vp-test-dialog .vp-main .vp-sheet{background:var(--vf-paper);border:1px solid var(--vf-border);border-radius:13px;padding:12px;box-shadow:none}
    #va-management-modal.vp-test-dialog .vp-sync{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px;color:var(--vf-muted)}
    #va-management-modal.vp-test-dialog .vp-sync button{border:1px solid #cbd9ce!important;background:#f9fbf8!important;border-radius:9px!important;padding:7px 10px!important;min-height:36px!important;font-size:12px!important}
    #va-management-modal.vp-test-dialog .vp-searchbox{display:flex;align-items:center;gap:8px;background:white;border:1px solid #cbd9ce;border-radius:11px;padding:0 10px}
    #va-management-modal.vp-test-dialog .vp-searchbox svg{width:18px;height:18px;flex:none;stroke:#567462}
    #va-management-modal.vp-test-dialog .vp-searchbox input{width:100%!important;background:transparent!important;border:0!important;min-height:44px!important;padding:0!important;font-size:15px!important;margin:0!important}
    #va-management-modal.vp-test-dialog .vp-list-controls{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center}
    #va-management-modal.vp-test-dialog .vp-date{display:flex;align-items:center;gap:7px;background:#fff;border:1px solid #cbd9ce;border-radius:10px;padding:0 9px;min-height:40px}
    #va-management-modal.vp-test-dialog .vp-date svg{width:17px;height:17px;flex:none;stroke:#597963}
    #va-management-modal.vp-test-dialog .vp-date select{width:100%!important;border:0!important;background:transparent!important;font-size:14px!important;padding:0!important;min-height:38px!important;margin:0!important}
    #va-management-modal.vp-test-dialog .vp-filterbtn{display:flex;align-items:center;gap:6px;background:#f5f8f3!important;border:1px solid #b8cdb9!important;border-radius:10px!important;padding:8px 11px!important;min-height:40px!important;font-size:13px!important}
    #va-management-modal.vp-test-dialog .vp-filterbtn svg{width:17px;height:17px;stroke:currentColor;flex:none}
    #va-management-modal.vp-test-dialog .vp-filterpanel{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px;border:1px solid #d9e3d9;border-radius:10px;background:white}
    #va-management-modal.vp-test-dialog .vp-filterpanel label{display:grid;gap:4px;color:#536b60;font-size:11px;font-weight:650}
    #va-management-modal.vp-test-dialog .vp-filterpanel select{width:100%!important;min-height:38px!important;border:1px solid #cbd9ce!important;background:#f1f5ef!important;border-radius:8px!important;padding:4px!important;font-size:12px!important;margin:0!important}
    #va-management-modal.vp-test-dialog .vp-chips{display:flex;flex-wrap:wrap;gap:5px}
    #va-management-modal.vp-test-dialog .vp-chip{background:#e3eee2!important;border:1px solid #b8cdb9!important;border-radius:16px!important;font-size:11px!important;padding:6px 9px!important;min-height:30px!important}
    #va-management-modal.vp-test-dialog .vp-overview{background:#fffefa;border:1px solid #d9e3d9;border-radius:13px;padding:12px}
    #va-management-modal.vp-test-dialog .vp-overview-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
    #va-management-modal.vp-test-dialog .vp-overview-head strong{font-size:22px;line-height:1;color:#143b2d;font-variant-numeric:tabular-nums}
    #va-management-modal.vp-test-dialog .vp-overview-head span{font-size:12px;color:#536b60}
    #va-management-modal.vp-test-dialog .vp-outcomes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:7px}
    #va-management-modal.vp-test-dialog .vp-outcomes>div{display:flex;align-items:center;gap:5px;min-width:0;line-height:1.1;flex-wrap:wrap}
    #va-management-modal.vp-test-dialog .vp-outcomes b{font-size:18px;font-variant-numeric:tabular-nums}#va-management-modal.vp-test-dialog .vp-outcomes span{font-size:10px;color:#536b60}
    #va-management-modal.vp-test-dialog .vp-good{color:#267552!important}#va-management-modal.vp-test-dialog .vp-warn{color:#926315!important}#va-management-modal.vp-test-dialog .vp-bad{color:#a54848!important}
    #va-management-modal.vp-test-dialog .vp-bar{display:flex;overflow:hidden;height:4px;border-radius:4px;background:#e3e8e2}
    #va-management-modal.vp-test-dialog .vp-bar i{display:block}
    #va-management-modal.vp-test-dialog .vp-list{display:grid;gap:7px}
    #va-management-modal.vp-test-dialog .vp-day{font-size:11px;color:#536b60;font-weight:700;letter-spacing:.3px;margin-top:5px}
    #va-management-modal.vp-test-dialog .vp-row{display:grid!important;grid-template-columns:minmax(0,1fr) auto 13px;gap:6px;align-items:center;text-align:left!important;background:#fffefa!important;border:1px solid #d9e3d9!important;border-radius:11px!important;padding:9px 10px!important;min-height:60px!important;width:100%!important}
    #va-management-modal.vp-test-dialog .vp-row>div{min-width:0}#va-management-modal.vp-test-dialog .vp-row strong{display:block;font-size:15px!important;font-weight:760!important;overflow-wrap:anywhere;line-height:1.2}
    #va-management-modal.vp-test-dialog .vp-row small{display:block;font-size:11px!important;color:#536b60!important;margin-top:4px;line-height:1.3;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-row svg{stroke:#617b65;width:13px;height:13px}
    #va-management-modal.vp-test-dialog .vp-tag{font-size:10px!important;font-weight:720!important;border-radius:7px;padding:5px 7px;display:inline-flex;align-items:center;justify-content:center;text-align:center;background:#edf3eb;color:#305745;line-height:1.15;max-width:105px;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-tag.bad{background:#fae9e7!important;color:#a54848!important}#va-management-modal.vp-test-dialog .vp-tag.warn{background:#f7eed6!important;color:#80581c!important}#va-management-modal.vp-test-dialog .vp-tag.good{background:#e2f0e4!important;color:#267552!important}
    #va-management-modal.vp-test-dialog .vp-detail-title{background:#fffefa;border:1px solid #d9e3d9;border-left:3px solid #3c7654;border-radius:12px;padding:12px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px;align-items:start}
    #va-management-modal.vp-test-dialog .vp-detail-title h3{font-size:22px!important;line-height:1.12!important;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-detail-title p{font-size:12px;color:#536b60!important;overflow-wrap:anywhere;margin:4px 0 0!important}
    #va-management-modal.vp-test-dialog .vp-detail-title .vp-jump{grid-column:1/-1;display:flex;gap:6px;flex-wrap:wrap}
    #va-management-modal.vp-test-dialog .vp-jump button{border:1px solid #cbd9ce!important;background:#f3f7f1!important;border-radius:8px!important;font-size:11px!important;min-height:33px!important;padding:6px 9px!important}
    #va-management-modal.vp-test-dialog .vp-sectionhead{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px}
    #va-management-modal.vp-test-dialog .vp-sectionhead small{font-size:11px;color:#536b60}
    #va-management-modal.vp-test-dialog .vp-pairs:empty{display:none!important}.vp-pairs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-bottom:9px}
    #va-management-modal.vp-test-dialog .vp-pair{background:#edf3eb;border-radius:9px;padding:8px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-pair:only-child{grid-column:1/-1;display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
    #va-management-modal.vp-test-dialog .vp-pair strong{font-size:14px;display:block;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-pair span{font-size:11px;color:#536b60;display:block;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:12px}
    #va-management-modal.vp-test-dialog .vp-line{display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:5px 0;border-bottom:1px solid #e1e8df;min-width:0;font-size:12px}
    #va-management-modal.vp-test-dialog .vp-line:last-child{border-bottom:0}
    #va-management-modal.vp-test-dialog .vp-line>span{color:#536b60;min-width:0;overflow-wrap:anywhere}#va-management-modal.vp-test-dialog .vp-line>b{font-weight:700;text-align:right;min-width:0;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-line.vp-wide{grid-column:1/-1}
    #va-management-modal.vp-test-dialog .vp-note{font-size:11px;line-height:1.4;background:#f2f5ef;border-radius:7px;padding:6px 8px;margin:6px 0 0!important;color:#536b60;overflow-wrap:anywhere;white-space:pre-wrap}
    #va-management-modal.vp-test-dialog .vp-samples{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin:7px 0}
    #va-management-modal.vp-test-dialog .vp-samples>div{background:#edf3eb;border-radius:6px;padding:5px 2px;text-align:center}
    #va-management-modal.vp-test-dialog .vp-samples small{display:block;font-size:9px;color:#536b60}#va-management-modal.vp-test-dialog .vp-samples b{font-size:12px;font-weight:680;font-variant-numeric:tabular-nums}
    #va-management-modal.vp-test-dialog .vp-reading-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-bottom:8px}
    #va-management-modal.vp-test-dialog .vp-reading-summary>div{background:#edf3eb;border-radius:8px;padding:8px;text-align:center}
    #va-management-modal.vp-test-dialog .vp-reading-summary strong{display:block;font-size:19px;line-height:1.15;font-variant-numeric:tabular-nums}
    #va-management-modal.vp-test-dialog .vp-reading-summary span{display:block;font-size:10px;color:#536b60}
    #va-management-modal.vp-test-dialog .vp-boxlist{display:grid;gap:8px}
    #va-management-modal.vp-test-dialog .vp-box{background:#fffefa;border:1px solid #d9e3d9;border-radius:10px;overflow:hidden}
    #va-management-modal.vp-test-dialog .vp-boxhead{display:flex;justify-content:space-between;align-items:center;gap:7px;padding:8px 10px;background:#eff3eb}
    #va-management-modal.vp-test-dialog .vp-boxhead>b{font-size:14px}#va-management-modal.vp-test-dialog .vp-boxhead.bad{background:#f8edeb}#va-management-modal.vp-test-dialog .vp-boxhead.warn{background:#fcf2de}#va-management-modal.vp-test-dialog .vp-boxhead.good{background:#eaf3e7}
    #va-management-modal.vp-test-dialog .vp-boxbody{padding:7px 10px 9px}
    #va-management-modal.vp-test-dialog .vp-boxbody .vp-line{font-size:12px;padding:4px 0}
    #va-management-modal.vp-test-dialog .vp-boxbody .vp-line>b{max-width:62%}
    #va-management-modal.vp-test-dialog .vp-boxbody .vp-line.critical>span{color:#9f4c46;font-weight:700}#va-management-modal.vp-test-dialog .vp-boxbody .vp-line.light>span{color:#80581c;font-weight:700}
    #va-management-modal.vp-test-dialog .vp-boxbody .vp-line.vp-damage{align-items:start}
    #va-management-modal.vp-test-dialog .vp-inline-photo{display:flex;gap:8px;align-items:flex-start;margin:5px 0 7px;padding:0 0 4px;border-bottom:1px solid #e1e8df}
    #va-management-modal.vp-test-dialog .vp-compact-photos{display:block!important;flex:0 0 76px;margin:0!important}
    #va-management-modal.vp-test-dialog .vp-compact-photos .vp-photo{width:76px!important;display:block!important;min-height:57px!important}
    #va-management-modal.vp-test-dialog .vp-gallery-note{flex:1;min-width:0;font-size:11px;line-height:1.3;padding-top:3px}
    #va-management-modal.vp-test-dialog .vp-gallery-note>b,#va-management-modal.vp-test-dialog .vp-gallery-note>span{display:block}#va-management-modal.vp-test-dialog .vp-gallery-note>span{color:#536b60}
    #va-management-modal.vp-test-dialog .vp-gallery-note .vp-photo-details{border:0;margin:2px 0 0}
    #va-management-modal.vp-test-dialog .vp-photo-details{border-top:1px solid #dbe4d8;margin-top:7px}
    #va-management-modal.vp-test-dialog .vp-photo-details summary{font-size:11px!important;font-weight:700!important;padding:7px 0 1px;cursor:pointer;color:#315d40}
    #va-management-modal.vp-test-dialog .vp-photos{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:6px;margin-top:6px}
    #va-management-modal.vp-test-dialog .vp-photo{min-width:0;position:relative;border:1px solid #d7e2d7!important;background:#edf2ed!important;border-radius:8px!important;padding:0!important;overflow:hidden;aspect-ratio:4/3;color:#42614b!important;font-size:11px!important;cursor:pointer}
    #va-management-modal.vp-test-dialog .vp-photo img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0}
    #va-management-modal.vp-test-dialog .vp-photo span{display:grid;place-items:center;height:100%;padding:4px;overflow-wrap:anywhere}#va-management-modal.vp-test-dialog .vp-photo[data-ready=true] span{display:none}
    #va-management-modal.vp-test-dialog .vp-photo-caption{margin:5px 0 0!important;font-size:10px;color:#536b60}
    #va-management-modal.vp-test-dialog .vp-zoom{position:absolute;inset:0;z-index:60;background:#102d21f5;color:white;display:flex;flex-direction:column;padding:12px;gap:12px}
    #va-management-modal.vp-test-dialog .vp-zoom header{display:flex;justify-content:space-between;align-items:center;gap:12px;background:transparent!important;color:white!important;padding:0!important;font-size:13px}
    #va-management-modal.vp-test-dialog .vp-zoom button{border:1px solid #ffffff60!important;background:#ffffff16!important;color:white!important;-webkit-text-fill-color:white!important;border-radius:8px!important;padding:8px!important;min-height:40px!important}
    #va-management-modal.vp-test-dialog .vp-zoom img{width:100%;min-height:0;flex:1;object-fit:contain}
    #va-management-modal.vp-test-dialog .vp-alert{background:#f9f0dd;border:1px solid #ead8b5;color:#725020;border-radius:9px;padding:9px 10px;font-size:12px}
    #va-management-modal.vp-test-dialog .vp-alert ul{margin:4px 0 0;padding-left:16px}
    #va-management-modal.vp-test-dialog .vp-empty,#va-management-modal.vp-test-dialog .vp-footer{color:#536b60;text-align:center;font-size:11px;padding:5px}
    @media(max-width:390px){#va-management-modal.vp-test-dialog .vp-meta{grid-template-columns:1fr}#va-management-modal.vp-test-dialog .vp-main .vp-sheet{padding:10px}#va-management-modal.vp-test-dialog .vp-row{padding:8px!important}#va-management-modal.vp-test-dialog .vp-tag{max-width:86px}}
    @media(min-width:901px){#va-management-modal.vf-dialog.vp-test-dialog{width:100%!important}#va-management-modal.vp-test-dialog .vp-main{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-content:start;align-items:start}#va-management-modal.vp-test-dialog .vp-main>*{grid-column:1/-1}#va-management-modal.vp-test-dialog .vp-identification{grid-column:1}#va-management-modal.vp-test-dialog .vp-fruit{grid-column:2}#va-management-modal.vp-test-dialog .vp-boxlist{grid-template-columns:repeat(2,minmax(0,1fr))}#va-management-modal.vp-test-dialog .vp-list{grid-template-columns:repeat(2,minmax(0,1fr))}#va-management-modal.vp-test-dialog .vp-list>.vp-day,#va-management-modal.vp-test-dialog .vp-list>.vp-empty{grid-column:1/-1}}
    #va-management-modal.vp-test-dialog .vp-main{gap:9px!important}
    #va-management-modal.vp-test-dialog .vp-origin-controls{display:grid;grid-template-columns:.75fr 1.15fr 1.2fr 1fr;gap:4px;background:#e6ede4;padding:4px;border:1px solid #d1ded0;border-radius:11px}
    #va-management-modal.vp-test-dialog .vp-origin-controls button{background:transparent!important;border:1px solid transparent!important;border-radius:8px!important;min-height:49px!important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px!important;padding:5px 2px!important;font-size:11px!important;line-height:1.1!important}
    #va-management-modal.vp-test-dialog .vp-origin-controls button b{font-size:17px;line-height:1;font-variant-numeric:tabular-nums}
    #va-management-modal.vp-test-dialog .vp-origin-controls button[aria-pressed=true]{background:#fffefa!important;border-color:#b6c8b4!important;box-shadow:0 1px 3px #1f47351a!important;color:#184f36!important}
    #va-management-modal.vp-test-dialog .vp-origin-label{display:inline-flex!important;align-items:center;gap:5px;font-size:10px!important;font-weight:720!important;letter-spacing:.35px;color:#315d40!important;line-height:1.2;text-transform:uppercase;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-origin-label::before{content:"";width:6px;height:6px;border-radius:50%;background:#477f58;flex:none}
    #va-management-modal.vp-test-dialog .vp-origin-label.external{color:#826226!important}#va-management-modal.vp-test-dialog .vp-origin-label.external::before{background:#b18a42}
    #va-management-modal.vp-test-dialog .vp-origin-label.unknown{color:#74685a!important}#va-management-modal.vp-test-dialog .vp-origin-label.unknown::before{background:#918170}
    #va-management-modal.vp-test-dialog .vp-row{border-inline-start-width:3px!important;border-inline-start-color:#9bb79a!important}
    #va-management-modal.vp-test-dialog .vp-row.external{border-inline-start-color:#c5a66c!important}
    #va-management-modal.vp-test-dialog .vp-row.unknown{border-inline-start-color:#b7ab95!important}
    #va-management-modal.vp-test-dialog .vp-row strong{margin-top:3px}
    #va-management-modal.vp-test-dialog .vp-filterpanel{grid-template-columns:minmax(0,1fr)}
    #va-management-modal.vp-test-dialog .vp-hero{background:#fffefa;border:1px solid #d9e3d9;border-radius:13px;padding:12px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px;align-items:start;border-left:3px solid #3c7654}
    #va-management-modal.vp-test-dialog .vp-hero.external{border-left-color:#b18a42}
    #va-management-modal.vp-test-dialog .vp-hero.unknown{border-left-color:#918170}
    #va-management-modal.vp-test-dialog .vp-hero h3{font-size:23px!important;line-height:1.2!important;margin:5px 0 3px!important;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-hero.vp-hero-compact h3{font-size:18px!important;margin:3px 0!important}
    #va-management-modal.vp-test-dialog .vp-hero p{font-size:12px!important;color:#536b60!important;overflow-wrap:anywhere;line-height:1.4!important}
    #va-management-modal.vp-test-dialog .vp-hero .vp-origin-label{margin-bottom:2px}
    #va-management-modal.vp-test-dialog .vp-hero-meta{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 2px}
    #va-management-modal.vp-test-dialog .vp-hero-meta span{background:#edf3eb;border-radius:7px;padding:5px 7px;font-size:11px;font-weight:650;color:#3a5845}
    #va-management-modal.vp-test-dialog .vp-hero-summary{grid-column:1/-1;padding-top:8px;border-top:1px solid #dfe7dd}
    #va-management-modal.vp-test-dialog .vp-hero-summary .vp-overview-head{margin-bottom:7px}
    #va-management-modal.vp-test-dialog .vp-trace{display:grid;gap:10px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-trace-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
    #va-management-modal.vp-test-dialog .vp-trace-top h3{margin:0!important}
    #va-management-modal.vp-test-dialog .vp-hero-meta .vp-evaluator{background:#e3eee4;color:#274d37;border:1px solid #bdd0be;padding:5px 8px;font-weight:680}
    #va-management-modal.vp-test-dialog .vp-row .vp-row-eval{color:#315d44!important;font-weight:750}
    #va-management-modal.vp-test-dialog .vp-evaluator{display:flex;align-items:center;gap:5px;padding:5px 8px;border:1px solid #d0dfd0;border-radius:8px;background:#edf3eb;font-size:11px;color:#547162}
    #va-management-modal.vp-test-dialog .vp-evaluator b{font-size:12px;color:#244e39}
    #va-management-modal.vp-test-dialog .vp-trace-times{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:9px 0;border-top:1px solid #e0e8de;border-bottom:1px solid #e0e8de}
    #va-management-modal.vp-test-dialog .vp-trace-times>div{min-width:0;display:grid;gap:3px}
    #va-management-modal.vp-test-dialog .vp-trace-times small{font-size:10px;color:#5b7164}
    #va-management-modal.vp-test-dialog .vp-trace-times b{font-size:13px;color:#254b37;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
    #va-management-modal.vp-test-dialog .vp-document-ref{padding:10px;border:1px solid #d9e2d7;border-radius:10px;background:#f6f8f3;min-width:0;display:grid;gap:6px}
    #va-management-modal.vp-test-dialog .vp-doc-head{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
    #va-management-modal.vp-test-dialog .vp-doc-head b{font-size:12px;color:#254b37}
    #va-management-modal.vp-test-dialog .vp-doc-head small{font-size:10px;color:#64786a}
    #va-management-modal.vp-test-dialog .vp-doc-value{font-size:12px;font-weight:620;line-height:1.45;color:#274736;overflow-wrap:anywhere;word-break:break-word;user-select:text}
    #va-management-modal.vp-test-dialog .vp-doc-missing{font-size:11px;line-height:1.4;color:#68756a}
    #va-management-modal.vp-test-dialog .vp-trace-id{font-size:11px;color:#5e7163;display:flex;align-items:center;justify-content:space-between;gap:7px}
    #va-management-modal.vp-test-dialog .vp-trace-id b{color:#2d4b39;font-weight:680;font-variant-numeric:tabular-nums}
    #va-management-modal.vp-test-dialog .vp-trace-compact{gap:6px}
    #va-management-modal.vp-test-dialog .vp-trace-compact .vp-trace-top small{font-size:11px;color:#63766a}
    #va-management-modal.vp-test-dialog .vp-trace-period{display:flex;gap:12px;flex-wrap:wrap;align-items:center;padding:3px 0 7px;border-bottom:1px solid #e0e8de}
    #va-management-modal.vp-test-dialog .vp-trace-period span{font-size:11px;color:#5b7164}#va-management-modal.vp-test-dialog .vp-trace-period b{font-size:12px;color:#254b37;font-variant-numeric:tabular-nums}
    #va-management-modal.vp-test-dialog .vp-trace-compact .vp-trace-id{font-size:12px;padding:3px 0}
    #va-management-modal.vp-test-dialog .vp-inspection-line{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-inspection-ref .vp-doc-value{font-size:14px;font-weight:680;font-variant-numeric:tabular-nums;color:#263b31}
    #va-management-modal.vp-test-dialog .vp-file-ref{margin-top:6px}
    #va-management-modal.vp-test-dialog .vp-file-ref .vp-doc-inline{border-top:0}
    #va-management-modal.vp-test-dialog .vp-doc-inline{border-top:1px solid #e0e8de;display:grid;gap:5px;padding-top:7px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-doc-pending{font-size:10.5px;color:#69796e;line-height:1.3}
    #va-management-modal.vp-test-dialog .vp-history-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid #d5e1d3;background:#f8faf5;padding:8px 10px;border-radius:9px;font-size:11px;color:#536b60;flex-wrap:wrap}
    #va-management-modal.vp-test-dialog .vp-history-strip b{font-size:14px;color:#1e4a35;font-variant-numeric:tabular-nums}
    #va-management-modal.vp-test-dialog .vp-history-strip button,#va-management-modal.vp-test-dialog .vp-more{border:1px solid #b9cdb9!important;background:#f9fbf8!important;border-radius:8px!important;padding:7px 10px!important;font-size:11px!important;min-height:34px!important;color:#2d5a42!important}
    #va-management-modal.vp-test-dialog .vp-more{width:100%;margin-top:4px}
    #va-management-modal.vp-test-dialog .vp-period{display:grid;gap:4px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-period>small{color:#536b60;font-size:10px;font-weight:650;padding-left:2px}
    #va-management-modal.vp-test-dialog .vp-main .vp-report-pending{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;font-size:11px;color:#607565;padding-top:1px}
    #va-management-modal.vp-test-dialog .vp-report-pending b{font-weight:600;color:#54675a}
    #va-management-modal.vp-test-dialog .vp-row .vp-row-eval{font-weight:inherit!important;color:inherit!important}
    #va-management-modal.vp-test-dialog .vp-hero-meta span{background:none;border:0;border-radius:0;padding:0;font-weight:600;color:#536b60}
    #va-management-modal.vp-test-dialog .vp-hero-meta span:not(:last-child)::after{content:" · ";color:#a3b0a2;margin-left:5px}
    #va-management-modal.vp-test-dialog .vp-hero-meta{gap:3px 0;line-height:1.4}
    #va-management-modal.vp-test-dialog .vp-list-screen{display:flex!important;flex-direction:column!important;align-items:stretch!important;align-content:initial;gap:12px!important;min-width:0}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-dashboard-top{display:grid;gap:10px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-toolbar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:stretch;min-width:0}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-searchbox{background:#fffefa;border:1px solid #d1dfd1;border-radius:11px;min-width:0;padding:0 11px}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-searchbox input{font-size:14px!important;min-height:44px!important;text-overflow:ellipsis}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-filterbtn{border:1px solid #c8d9c8!important;background:#edf3ea!important;color:#2c563c!important;border-radius:11px!important;min-height:44px!important;padding:0 12px!important;font-weight:650;font-size:12px!important;white-space:nowrap}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-filterbtn[aria-expanded=true],#va-management-modal.vp-test-dialog .vp-list-screen .vp-filterbtn.vp-active{background:#dfece0!important;border-color:#9fbca3!important}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-filterbtn .vp-filter-number{background:#2d6749;color:white;border-radius:50%;width:19px;height:19px;display:grid;place-items:center;font-size:10px}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-refine{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;padding:12px;background:#fffefa;border:1px solid #d7e1d5;border-radius:12px}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-refine label{display:grid;gap:4px;min-width:0;color:#566c5e;font-size:11px;font-weight:620}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-refine label:first-child{grid-column:1/-1}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-refine select{font-size:13px!important;width:100%!important;margin:0!important;min-height:38px!important;border:1px solid #d4e0d1!important;border-radius:8px!important;background:#f7f9f5!important;padding:5px 6px!important}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-refine-end{display:flex;justify-content:flex-end;grid-column:1/-1;gap:7px}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-soft-btn{background:#fffefa!important;color:#315a41!important;border:1px solid #c8d8c5!important;border-radius:8px!important;padding:6px 9px!important;min-height:34px!important;font-size:11px!important}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-chips{display:flex;gap:5px;flex-wrap:wrap}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-chip{background:#eaf1e7!important;border:1px solid #cbd9c7!important;border-radius:8px!important;font-size:11px!important;min-height:29px!important;padding:4px 7px!important}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-overview-new{background:#fffefa;border:1px solid #d7e1d4;border-radius:15px;overflow:hidden;display:grid;gap:12px;padding:13px 14px;box-shadow:0 3px 10px #274b3009}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-main-stats{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0;align-items:stretch}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-main-stats>div{display:grid;gap:4px;min-width:0;align-content:center;text-align:center;padding:4px 8px}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-main-stats>div+div{border-left:1px solid #e1e9de;padding-left:8px}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-main-stats small{color:#607366;font-size:11px;line-height:1.3}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-main-stats strong{font-size:clamp(24px,7vw,33px);color:#1a432f;line-height:1.1;font-weight:760;font-variant-numeric:tabular-nums;letter-spacing:-.5px}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-main-stats .vp-secondary-number{font-size:clamp(24px,7vw,33px)}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-stats-context{font-size:10px;color:#738073;line-height:1.3}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-quality-breakdown{display:grid;gap:8px;padding-top:9px;border-top:1px solid #e0e7dc}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-quality-breakdown .vp-outcomes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-quality-breakdown .vp-outcomes>div{display:grid;gap:3px;min-width:0;align-content:start;text-align:center}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-quality-breakdown .vp-outcomes b{font-size:clamp(17px,5vw,23px);line-height:1.12;font-weight:730;font-variant-numeric:tabular-nums}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-quality-breakdown .vp-outcomes span{font-size:10px;white-space:normal;overflow-wrap:anywhere;color:#66796a}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-bar{height:4px}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-quality-caption{font-size:10px;color:#607366;font-weight:650;letter-spacing:.025em;text-align:center}#va-management-modal.vp-test-dialog .vp-list-screen .vp-summary-reconcile{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;color:#6b7369;font-size:10px;line-height:1.3;text-align:center}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-list-title{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:2px 0 0}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-list-title h3{font-size:16px!important;color:#294e39;margin:0!important}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-list-title small{font-size:10px;color:#6b7c6d}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-list{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-day{grid-column:1/-1;font-size:11px;color:#667c6c;padding:6px 0 1px;margin:0;letter-spacing:.1px}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-row{border-inline-start-width:1px!important;border-inline-start-color:#d7e1d4!important;border-radius:11px!important;min-height:78px!important;grid-template-columns:minmax(0,1fr) auto 11px!important;padding:10px 10px!important;gap:7px!important}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-row strong{font-size:14px!important;font-weight:730;line-height:1.2}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-row small{font-size:11px!important;line-height:1.3;margin-top:3px}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-row .vp-origin-label{font-size:9px;letter-spacing:.1px;margin-bottom:4px}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-row .vp-tag{max-width:86px;border-radius:6px;font-size:10px!important;padding:5px 6px!important}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-more{align-self:center;width:auto;min-width:160px;max-width:100%;padding:8px 14px!important;background:#fffefa!important}
    #va-management-modal.vp-test-dialog .vp-list-screen .vp-history-offline{font-size:11px;color:#607366;border-radius:7px;align-self:start;padding:4px 7px;background:#edf1e9}
    @media(min-width:680px){#va-management-modal.vp-test-dialog .vp-list-screen .vp-refine{grid-template-columns:repeat(3,minmax(0,1fr))}#va-management-modal.vp-test-dialog .vp-list-screen .vp-refine label:first-child{grid-column:auto}#va-management-modal.vp-test-dialog .vp-list-screen .vp-overview-new{grid-template-columns:1fr 1fr;align-items:center;gap:18px}#va-management-modal.vp-test-dialog .vp-list-screen .vp-quality-breakdown{border-top:0;border-left:1px solid #e0e7dc;padding-top:0;padding-left:18px}#va-management-modal.vp-test-dialog .vp-list-screen .vp-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(min-width:901px){#va-management-modal.vf-dialog.vp-test-dialog.vp-list-view{--vf-page-pad:max(24px,calc((100vw - 1180px)/2))}#va-management-modal.vf-dialog.vp-test-dialog .vp-main.vp-list-screen{align-items:stretch!important;padding-block:12px!important}}
    @media(min-width:1200px){#va-management-modal.vp-test-dialog .vp-list-screen .vp-list{grid-template-columns:repeat(3,minmax(0,1fr))}#va-management-modal.vp-test-dialog .vp-list-screen .vp-main-stats strong{font-size:33px}#va-management-modal.vp-test-dialog .vp-list-screen .vp-main-stats .vp-secondary-number{font-size:33px}}
    @media(max-width:350px){#va-management-modal.vp-test-dialog .vp-list-screen .vp-toolbar{gap:5px}#va-management-modal.vp-test-dialog .vp-list-screen .vp-filterbtn{padding:0 8px!important}#va-management-modal.vp-test-dialog .vp-list-screen .vp-overview-new{padding:11px!important}#va-management-modal.vp-test-dialog .vp-list-screen .vp-row{padding:8px!important}#va-management-modal.vp-test-dialog .vp-list-screen .vp-main-stats strong{font-size:25px}}
    #va-management-modal.vp-test-dialog .vp-report-tabs{position:sticky;top:0;z-index:3;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;background:#e1e9df;border:1px solid #d2dfd0;border-radius:11px;box-shadow:0 2px 4px #1935210d}
    #va-management-modal.vp-test-dialog .vp-report-tabs button{background:transparent!important;border:1px solid transparent!important;border-radius:8px!important;min-height:39px!important;font-size:12px!important;padding:5px 3px!important}
    #va-management-modal.vp-test-dialog .vp-report-tabs button[aria-selected=true]{background:#fffefa!important;border-color:#b5c9b4!important;color:#174b32!important;font-weight:740!important}
    #va-management-modal.vp-test-dialog .vp-sectionhead{margin-bottom:6px}
    #va-management-modal.vp-test-dialog .vp-meta{grid-template-columns:1fr}
    #va-management-modal.vp-test-dialog .vp-line{padding:5px 0;line-height:1.3}
    #va-management-modal.vp-test-dialog .vp-line b{max-width:65%;word-break:normal}
    #va-management-modal.vp-test-dialog .vp-line .vp-datevalue{white-space:nowrap!important;overflow-wrap:normal!important;word-break:normal!important}
    #va-management-modal.vp-test-dialog .vp-boxlist{display:grid;gap:7px}
    #va-management-modal.vp-test-dialog .vp-box-summary{padding:8px 10px 9px;display:grid;gap:5px}
    #va-management-modal.vp-test-dialog .vp-box-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;color:#526b58}
    #va-management-modal.vp-test-dialog .vp-box-meta b{font-weight:700;color:#214934}
    #va-management-modal.vp-test-dialog .vp-weightline{font-size:11px;color:#536b60;background:#eef3eb;border-radius:6px;padding:5px 7px;line-height:1.35;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-damage-mini{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px;align-items:start}
    #va-management-modal.vp-test-dialog .vp-damage-mini p{font-size:12px;line-height:1.35!important;overflow-wrap:anywhere;margin:0!important}
    #va-management-modal.vp-test-dialog .vp-damage-mini p+ p{margin-top:4px!important}
    #va-management-modal.vp-test-dialog .vp-damage-mini b{font-size:11px;color:#536b60}
    #va-management-modal.vp-test-dialog .vp-damage-mini .vp-critical b{color:#9f4c46}
    #va-management-modal.vp-test-dialog .vp-damage-mini .vp-light b{color:#80581c}
    #va-management-modal.vp-test-dialog .vp-summary-thumb{display:flex;flex-direction:column;gap:3px;text-align:center;align-items:center;font-size:10px;color:#536b60}
    #va-management-modal.vp-test-dialog .vp-summary-thumb .vp-compact-photos{flex:none}
    #va-management-modal.vp-test-dialog .vp-box-details{border-top:1px solid #dfe6dc;margin:2px 0 0}
    #va-management-modal.vp-test-dialog .vp-box-details summary,#va-management-modal.vp-test-dialog .vp-extra summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:5px;font-weight:700!important;font-size:11px!important;min-height:34px;color:#315d40;padding:6px 1px}
    #va-management-modal.vp-test-dialog .vp-box-details summary::-webkit-details-marker,#va-management-modal.vp-test-dialog .vp-extra summary::-webkit-details-marker{display:none}
    #va-management-modal.vp-test-dialog .vp-box-details summary::after,#va-management-modal.vp-test-dialog .vp-extra summary::after{content:"";width:7px;height:7px;border-right:1.5px solid #58715e;border-bottom:1.5px solid #58715e;transform:rotate(45deg);margin:0 4px 4px 0;flex:none}
    #va-management-modal.vp-test-dialog .vp-box-details[open] summary::after,#va-management-modal.vp-test-dialog .vp-extra[open] summary::after{transform:rotate(225deg);margin-bottom:0}
    #va-management-modal.vp-test-dialog .vp-box-summary:has(.vp-box-details[open]) .vp-summary-thumb{display:none}
    #va-management-modal.vp-test-dialog .vp-gallery-group{padding-top:9px;border-top:1px solid #dce5db;margin-top:9px}
    #va-management-modal.vp-test-dialog .vp-gallery-group:first-of-type{margin-top:0;border-top:0;padding-top:0}
    #va-management-modal.vp-test-dialog .vp-gallery-group h4{font-size:12px;margin:0 0 4px!important;color:#315d40}
    #va-management-modal.vp-test-dialog .vp-gallery-group .vp-photo-caption{display:none}
    #va-management-modal.vp-test-dialog .vp-gallery-group .vp-photos{grid-template-columns:repeat(auto-fill,minmax(94px,1fr))}
    /* Report details: consistent visual hierarchy, restrained palette, no copy action. */
    #va-management-modal.vp-test-dialog .vp-main:not(.vp-list-screen){gap:10px!important}
    #va-management-modal.vp-test-dialog .vp-main:not(.vp-list-screen) .vp-sheet{background:#fffefa;border-color:#dce2d8;box-shadow:0 2px 8px #273c2906}
    #va-management-modal.vp-test-dialog .vp-hero{border-left-width:2px;padding:13px;gap:8px;box-shadow:0 2px 8px #273c2906}
    #va-management-modal.vp-test-dialog .vp-hero-meta{gap:4px 0;font-size:12px}
    #va-management-modal.vp-test-dialog .vp-hero-meta span{font-weight:500!important;color:#52675a!important}
    #va-management-modal.vp-test-dialog .vp-hero-meta span b{font-weight:650;color:#364c3e}
    #va-management-modal.vp-test-dialog .vp-hero-meta .vp-inline-ref{font-variant-numeric:tabular-nums;user-select:text}
    #va-management-modal.vp-test-dialog .vp-report-tabs{background:#fffefa;border-color:#dce2d8;border-radius:11px;padding:3px;box-shadow:0 2px 5px #273c2908;gap:3px}
    #va-management-modal.vp-test-dialog .vp-report-tabs button{min-height:37px!important;border-radius:8px!important;color:#52675a!important}
    #va-management-modal.vp-test-dialog .vp-report-tabs button[aria-selected=true]{background:#e9efe5!important;border-color:#d9e3d5!important;color:#214934!important}
    #va-management-modal.vp-test-dialog .vp-trace-compact{gap:9px}
    #va-management-modal.vp-test-dialog .vp-trace-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;align-items:start;min-width:0}
    #va-management-modal.vp-test-dialog .vp-trace-field{display:grid;gap:3px;min-width:0;padding:2px 0}
    #va-management-modal.vp-test-dialog .vp-trace-field span{font-size:11px;color:#68776d;line-height:1.25}
    #va-management-modal.vp-test-dialog .vp-trace-field b{font-size:13px;line-height:1.35;font-weight:650;font-variant-numeric:tabular-nums;color:#263b31;overflow-wrap:anywhere;user-select:text}
    #va-management-modal.vp-test-dialog .vp-trace-grid .vp-inspection-ref{grid-column:1/-1;border-bottom:1px solid #e4e8df;padding:0 0 8px}
    #va-management-modal.vp-test-dialog .vp-trace-grid .vp-inspection-ref b{font-size:16px;font-weight:700}
    #va-management-modal.vp-test-dialog .vp-file-ref{border-top:1px solid #e4e8df;margin-top:1px}
    #va-management-modal.vp-test-dialog .vp-file-details{display:grid;gap:4px;padding-top:5px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-file-details small{font-size:10px;color:#68776d}
    #va-management-modal.vp-test-dialog .vp-line{border-color:#e7ebe3;padding-top:6px;padding-bottom:6px}
    #va-management-modal.vp-test-dialog .vp-line>b{font-weight:650;color:#263e31}
    #va-management-modal.vp-test-dialog .vp-reading-summary>div{background:#f1f4ee;border:1px solid #e3e9de}
    #va-management-modal.vp-test-dialog .vp-reading-summary>div:first-child{background:#e9f0e6;border-color:#dbe5d8}
    #va-management-modal.vp-test-dialog .vp-box{border-radius:12px;border-color:#dce2d8}
    #va-management-modal.vp-test-dialog .vp-boxhead{background:#f8f8f4;border-bottom:1px solid #e5e9e0}
    #va-management-modal.vp-test-dialog .vp-boxhead.bad{background:#fcf8f6}
    #va-management-modal.vp-test-dialog .vp-boxhead.warn{background:#fbfaf3}
    #va-management-modal.vp-test-dialog .vp-boxhead.good{background:#f6f9f3}
    #va-management-modal.vp-test-dialog .vp-box-summary{padding:9px 11px;gap:7px}
    #va-management-modal.vp-test-dialog .vp-weightline{background:#f3f5f0;border:1px solid #e8ece4;color:#53655a}
    #va-management-modal.vp-test-dialog .vp-photos{gap:7px}
    #va-management-modal.vp-test-dialog .vp-photo{border-color:#dce2d8!important;border-radius:9px!important}
    #va-management-modal.vp-test-dialog .vp-gallery-group h4{font-weight:650;color:#42584a}
    @media(min-width:680px){#va-management-modal.vp-test-dialog .vp-trace-grid{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) minmax(0,1fr);gap:15px}
    #va-management-modal.vp-test-dialog .vp-trace-grid .vp-inspection-ref{grid-column:auto;border-bottom:0;padding:2px 0}
    #va-management-modal.vp-test-dialog .vp-trace-field+.vp-trace-field{border-left:1px solid #e4e8df;padding-left:15px}}
    @media(max-width:350px){#va-management-modal.vp-test-dialog .vp-hero{padding:10px}#va-management-modal.vp-test-dialog .vp-trace-field b{font-size:12px}}
    #va-management-modal.vp-test-dialog .vp-hero-meta span:not(:last-child)::after{content:"·";margin:0 7px;color:#a0aaa0}
    #va-management-modal.vp-test-dialog .vp-photo-board{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-photo-board>.vp-sheet{min-width:0}
    #va-management-modal.vp-test-dialog .vp-mirror-gallery .vp-photos{grid-template-columns:repeat(3,minmax(0,1fr))}
    @media(min-width:680px){#va-management-modal.vp-test-dialog .vp-photo-board{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
    #va-management-modal.vp-test-dialog .vp-photo-board>.vp-mirror-gallery{grid-column:1/-1}
    #va-management-modal.vp-test-dialog .vp-photo-board .vp-gallery-group .vp-photos{grid-template-columns:repeat(auto-fill,minmax(115px,1fr))}
    #va-management-modal.vp-test-dialog .vp-mirror-gallery .vp-photos{grid-template-columns:repeat(auto-fill,minmax(125px,1fr))}}
    @media(min-width:1200px){#va-management-modal.vp-test-dialog .vp-boxlist{grid-template-columns:repeat(6,minmax(0,1fr))}
    #va-management-modal.vp-test-dialog .vp-boxlist>.vp-box{grid-column:span 2}
    #va-management-modal.vp-test-dialog .vp-boxlist>.vp-box:nth-child(3n+1):nth-last-child(2),#va-management-modal.vp-test-dialog .vp-boxlist>.vp-box:nth-child(3n+2):last-child{grid-column:span 3}}


    #va-management-modal.vp-test-dialog .vp-overview .vp-outcomes{margin-bottom:4px}
    @media(max-width:350px){#va-management-modal.vp-test-dialog .vp-origin-controls button{font-size:10px!important}#va-management-modal.vp-test-dialog .vp-origin-controls button b{font-size:15px}#va-management-modal.vp-test-dialog .vp-hero h3{font-size:20px!important}}
    @media(min-width:901px){#va-management-modal.vp-test-dialog .vp-boxlist{grid-template-columns:repeat(2,minmax(0,1fr))}#va-management-modal.vp-test-dialog .vp-meta{grid-template-columns:1fr}#va-management-modal.vp-test-dialog .vp-origin-controls{grid-template-columns:repeat(4,minmax(0,1fr))}}
    @media(min-width:1200px){#va-management-modal.vp-test-dialog .vp-boxlist{grid-template-columns:repeat(6,minmax(0,1fr));align-items:start}}
    #va-management-modal.vp-test-dialog .vp-mirror-gallery .vp-photo-caption{display:none}
    /* Compact report dossier: key facts, unobtrusive traceability and distinct results. */
    #va-management-modal.vp-test-dialog .vp-report-screen{padding-top:10px!important}
    #va-management-modal.vp-test-dialog .vp-report-shell{display:grid;grid-template-columns:minmax(0,1fr);gap:9px;padding:12px;border-left:1px solid #dce2d8;border-radius:13px;background:#fffefa}
    #va-management-modal.vp-test-dialog .vp-report-primary{display:grid;gap:7px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-identity-top{display:flex;justify-content:space-between;align-items:center;gap:8px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-identity-top .vp-tag{max-width:none!important;font-size:10px!important;padding:4px 7px!important;line-height:1.2}
    #va-management-modal.vp-test-dialog .vp-identity-title{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 9px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-report-shell .vp-identity-title h3{margin:0!important;font-size:22px!important;line-height:1.18!important;letter-spacing:-.2px;color:#253d31;min-width:0}
    #va-management-modal.vp-test-dialog .vp-identity-title>span{font-size:12px;color:#68796c;line-height:1.4;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-identity-meta{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.35fr) minmax(0,.8fr);gap:8px}
    #va-management-modal.vp-test-dialog .vp-data-field{min-width:0;display:grid;gap:3px;align-content:start;line-height:1.35}
    #va-management-modal.vp-test-dialog .vp-data-field>span{font-size:10.5px;color:#68786e;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-data-field>b{font-size:12px;color:#294335;font-weight:650;overflow-wrap:anywhere;word-break:normal}
    #va-management-modal.vp-test-dialog .vp-identity-meta .vp-data-field>b{font-size:11px;font-weight:600}
    #va-management-modal.vp-test-dialog .vp-identity-inline{display:grid;gap:3px;min-width:0;border-top:1px solid #e3e7df;padding-top:6px}
    #va-management-modal.vp-test-dialog .vp-trace-list{display:grid;gap:5px;margin:0;min-width:0}
    #va-management-modal.vp-test-dialog .vp-trace-list>div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,auto);align-items:baseline;gap:8px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-trace-list dt,#va-management-modal.vp-test-dialog .vp-trace-list dd{margin:0;font-size:11px;line-height:1.4;min-width:0;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-trace-list dt{color:#68786e}
    #va-management-modal.vp-test-dialog .vp-trace-list dd{text-align:right;color:#31483a;font-weight:550;font-variant-numeric:tabular-nums;user-select:text}
    #va-management-modal.vp-test-dialog .vp-trace-list dd.vp-period-text{font-weight:450;color:#66776b}
    #va-management-modal.vp-test-dialog .vp-trace-list dd.vp-inspection-ref{border:0!important;padding:0!important;font-size:12px;font-weight:650}
    #va-management-modal.vp-test-dialog .vp-identity-inline .vp-file-ref{margin:3px 0 0;border-top:1px solid #e4e8e0}
    #va-management-modal.vp-test-dialog .vp-report-results{border-top:1px solid #e4e8df;padding-top:7px;display:grid;gap:6px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-result-heading{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
    #va-management-modal.vp-test-dialog .vp-result-heading>span{font-size:11px;font-weight:650;color:#53675a}
    #va-management-modal.vp-test-dialog .vp-result-heading>small{font-size:10px;color:#68796c}
    #va-management-modal.vp-test-dialog .vp-result-cells{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;text-align:center;align-items:start}
    #va-management-modal.vp-test-dialog .vp-result-cell{display:grid;gap:2px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-result-cell+.vp-result-cell{border-left:1px solid #e6eae1}
    #va-management-modal.vp-test-dialog .vp-result-cell b{font-size:19px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}
    #va-management-modal.vp-test-dialog .vp-result-cell span{font-size:10px;color:#65766a;line-height:1.3;overflow-wrap:anywhere}
    #va-management-modal.vp-test-dialog .vp-report-results .vp-bar{height:3px;margin:1px 0 0}
    #va-management-modal.vp-test-dialog .vp-lot-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 13px;min-width:0}
    #va-management-modal.vp-test-dialog .vp-lot-grid .vp-data-field{border-bottom:1px solid #e6eae1;padding:7px 0;min-width:0}
    #va-management-modal.vp-test-dialog .vp-lot-grid .vp-data-field>span{font-size:11px}
    #va-management-modal.vp-test-dialog .vp-lot-grid .vp-data-wide{grid-column:1/-1}
    #va-management-modal.vp-test-dialog .vp-lot-grid .vp-data-field:nth-last-child(-n+2){border-bottom:0}
    @media(min-width:901px){
      #va-management-modal.vp-test-dialog .vp-report-shell{grid-template-columns:minmax(0,1fr) minmax(0,.9fr);gap:12px 20px;padding:13px 14px;align-items:start}
      #va-management-modal.vp-test-dialog .vp-identity-inline{align-self:center;border-top:0;border-left:1px solid #e4e8df;padding:3px 0 3px 20px}
      #va-management-modal.vp-test-dialog .vp-report-results{grid-column:1/-1}
      #va-management-modal.vp-test-dialog .vp-report-shell .vp-identity-title h3{font-size:23px!important}
      #va-management-modal.vp-test-dialog .vp-identity-meta .vp-data-field>b{font-size:12px}
      #va-management-modal.vp-test-dialog .vp-result-cell b{font-size:22px}
    }
      #va-management-modal.vp-test-dialog .vp-list-title{align-items:center;gap:8px}
      #va-management-modal.vp-test-dialog .vp-list-title h3{margin-right:auto}
      #va-management-modal.vp-test-dialog .vp-trace-list dt,#va-management-modal.vp-test-dialog .vp-trace-list dd{color:#405c4e}
      #va-management-modal.vp-test-dialog .vp-report-tabs button{min-height:44px}
      #va-management-modal.vp-test-dialog .vp-row:focus-visible{outline:2px solid #46765e;outline-offset:2px}
    @media(max-width:350px){#va-management-modal.vp-test-dialog .vp-report-shell{padding:10px;gap:8px}#va-management-modal.vp-test-dialog .vp-identity-meta{gap:6px}#va-management-modal.vp-test-dialog .vp-trace-list dt,#va-management-modal.vp-test-dialog .vp-trace-list dd{font-size:10px}}

    `;
    const style=document.createElement("style");style.textContent=css;dialog.append(style);const host=document.createElement("div");host.className="vp-host";dialog.append(host);document.body.append(dialog);dialog.showModal();
    let payload=null,selected="",boxIndex=1,date="all",listLimit=50,query="",filter="all",busy=false,message="",offline=false,closed=false;
    const permitted=()=>!closed&&sameAccount(owner,me)&&vpAllowed();
    const close=()=>{if(closed)return;closed=true;disposePhotos();clearInterval(timer);window.removeEventListener("vitra:logout",close);window.removeEventListener("vitra:authenticated",auth);window.removeEventListener("online",autoRefresh);document.removeEventListener("visibilitychange",autoRefresh);if(dialog.open)dialog.close();dialog.remove();if(q(".vitra-shell")?.dataset.view==="stock")window.showHome?.();};
    const auth=()=>{if(!permitted())close();};window.addEventListener("vitra:logout",close);window.addEventListener("vitra:authenticated",auth);
    const fmt=d=>d?d.split("-").reverse().join("/"):"—",n=v=>v===null||v===undefined||v===""?"—":safe(v),norm=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g,""),number=v=>Number(v).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
    let origin="all",showFilters=false,detailTab="overview",photoObserver=null,photoAbort=null,photoBlobs=[],openedPhotoCache=null;
    const disposePhotos=()=>{openedPhotoCache=null;photoObserver?.disconnect();photoObserver=null;photoAbort?.abort();photoAbort=null;photoBlobs.forEach(u=>{if(u.startsWith("blob:"))URL.revokeObjectURL(u)});photoBlobs=[];};
    const photoURL=value=>{try{const u=new URL(value);return u.protocol==="https:"&&u.hostname==="download.paripassu.com.br"&&!u.username&&!u.password&&!u.port&&/^\/public\/clicq\/\d+\/(?:[^/]+\/)*aplicacoes-de-questionario\/[0-9a-f-]{36}\//i.test(u.pathname)?u.href:null;}catch{return null}};
    const photos=value=>[...new Set((String(value??"").match(/https:\/\/download\.paripassu\.com\.br\/[^\s,<>]+/g)||[]).map(photoURL).filter(Boolean))];
    const photoGrid=(values,caption,compact=false)=>{const urls=[...new Set(values.flatMap(photos))];return urls.length?'<div class="vp-photos'+(compact?' vp-compact-photos':'')+'">'+urls.map((u,i)=>'<button type="button" class="vp-photo" data-photo="'+safe(u)+'" aria-label="'+safe(caption+" · foto "+(i+1))+'" data-ready="false"><span>'+(offline||!navigator.onLine?"Conecte-se para carregar":"Foto "+(i+1)+" · carregar")+'</span></button>').join("")+'</div>'+(compact?'':'<p class="vp-photo-caption">'+urls.length+' '+(urls.length===1?'foto':'fotos')+' · toque para ampliar</p>'):""};
    function displayPhoto(btn,blob,localData=""){
      if(!permitted()||!btn.isConnected)return;
      const src=localData||URL.createObjectURL(blob);photoBlobs.push(src);
      const im=document.createElement("img");im.alt=btn.getAttribute("aria-label")||"Foto da avaliação";im.onload=()=>{if(permitted()&&btn.isConnected){btn.dataset.ready="true";btn.dataset.blob=src;}};
      im.onerror=()=>{im.remove();btn.querySelector("span").textContent="Foto indisponível · tentar novamente";};im.src=src;btn.append(im);
    }
    async function loadImage(btn,retry=false){
      if(!permitted()||!btn.isConnected||btn.dataset.ready==="true"||btn.dataset.loading==="true"||(!retry&&btn.dataset.attempted))return;
      const url=photoURL(btn.dataset.photo);if(!url)return;
      if(offline||!navigator.onLine){
        btn.dataset.loading="true";btn.dataset.attempted="true";
        try{
          openedPhotoCache??=vpOpenedPhotos();const items=await openedPhotoCache,hit=items.find(x=>x.url===url);
          if(hit&&["image/jpeg","image/png","image/webp"].includes(hit.mime)&&permitted()&&btn.isConnected){
            if(typeof hit.data==="string"&&/^[A-Za-z0-9+/]+={0,2}$/.test(hit.data)&&hit.data.length<=16*1024*1024){displayPhoto(btn,null,"data:"+hit.mime+";base64,"+hit.data);return;}
          }
        }catch{}finally{delete btn.dataset.loading;}
        if(btn.isConnected)btn.querySelector("span").textContent="Conecte-se para carregar";return;
      }
      const signal=photoAbort?.signal;if(!signal||signal.aborted)return;
      btn.dataset.loading="true";btn.dataset.attempted="true";btn.querySelector("span").textContent="Carregando…";
      try{
        const response=await fetch(url,{signal,credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",cache:"no-store"});
        if(!response.ok||!response.body)throw Error("Foto indisponível");
        const max=12*1024*1024;if(Number(response.headers.get("content-length"))>max)throw Error("Foto muito grande");
        const reader=response.body.getReader(),chunks=[];let size=0;
        try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw Error("Foto muito grande");}chunks.push(value)}}finally{reader.releaseLock()}
        if(signal.aborted||!permitted()||!btn.isConnected)return;
        const sample=new Uint8Array(12);let copied=0;for(const c of chunks){const n=Math.min(12-copied,c.length);sample.set(c.subarray(0,n),copied);copied+=n;if(copied>=12)break;}
        const mime=sample[0]===255&&sample[1]===216&&sample[2]===255?"image/jpeg":sample[0]===137&&sample[1]===80&&sample[2]===78&&sample[3]===71&&sample[4]===13&&sample[5]===10&&sample[6]===26&&sample[7]===10?"image/png":String.fromCharCode(...sample.slice(0,4))==="RIFF"&&String.fromCharCode(...sample.slice(8,12))==="WEBP"?"image/webp":"";
        if(!mime)throw Error("Formato não reconhecido");
        displayPhoto(btn,new Blob(chunks,{type:mime}));
      }catch(e){if(btn.isConnected&&!signal.aborted)btn.querySelector("span").textContent="Foto indisponível · tentar novamente";}
      finally{if(btn.isConnected)delete btn.dataset.loading;}
    }
    function activatePhotos(){
      photoAbort=new AbortController();
      // Offline images already opened are read from the small encrypted cache directly.
      // Safari/WebKit may delay IntersectionObserver events inside a modal.
      if(offline||!navigator.onLine){host.querySelectorAll(".vp-photo").forEach(b=>loadImage(b));return;}
      if("IntersectionObserver" in window){photoObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){photoObserver?.unobserve(e.target);loadImage(e.target);}}),{root:host.querySelector(".vp-main"),rootMargin:"80px"});host.querySelectorAll(".vp-photo").forEach(b=>photoObserver.observe(b));}
    }
    function zoom(btn){
      if(!permitted()||!photoBlobs.includes(btn.dataset.blob))return;
      if(!offline&&navigator.onLine)vpRememberPhoto(photoURL(btn.dataset.photo),btn.dataset.blob);
      host.querySelector(".vp-zoom")?.remove();const panel=document.createElement("div");panel.className="vp-zoom";panel.setAttribute("role","dialog");panel.setAttribute("aria-label","Foto ampliada");
      const hdr=document.createElement("header"),label=document.createElement("b"),closeBtn=document.createElement("button"),img=document.createElement("img");
      label.textContent=btn.getAttribute("aria-label")||"Foto";closeBtn.type="button";closeBtn.dataset.vp="zoom-close";closeBtn.textContent="Fechar";hdr.append(label,closeBtn);img.alt=label.textContent;img.src=btn.dataset.blob;panel.append(hdr,img);host.append(panel);closeBtn.focus();
    }
    const head=title=>'<header class="vf-head"><button type="button" class="vf-back vf-nav-button" data-vp="back" aria-label="Voltar" title="Voltar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button><div class="vf-head-title"><span>VITRA · QUALIDADE</span><h2>'+safe(title)+'</h2></div><button type="button" class="vf-home vf-nav-button" data-vp="home" aria-label="Tela inicial" title="Tela inicial"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7M5.5 9v11h13V9M9.5 20v-6h5v6"/></svg></button></header>';
    const count=r=>(r.boxes||[]).reduce((a,b)=>(a[b.kind]=(a[b.kind]||0)+1,a),{approved:0,restriction:0,rejected:0});
    const status=r=>(r.issues||[]).length?["Em conferência","warn"]:count(r).rejected?["Com reprovação","bad"]:count(r).restriction?["Com restrição","warn"]:count(r).approved?["Aprovada","good"]:["Sem resultado","warn"];
    const kindLabel=k=>({approved:"Aprovada",rejected:"Reprovada",restriction:"Restrição"})[k]||"Pendente";
    const note=(label,val)=>val!==null&&val!==undefined&&val!==""?'<p class="vp-note"><strong>'+safe(label)+': </strong>'+safe(val)+'</p>':"";
    const rawMatch=(r,key,suffix="")=>(r.raw||[]).find(([label])=>norm(label)===norm(key+suffix))?.[1];
    const lotComment=r=>rawMatch(r,"1.10 LOTE"," - Comentários");
    const secondLot=r=>{const c=String(lotComment(r)||"").trim();const m=c.match(/\blote\s*2\s*:\s*(\d{2}\.?\d{3})\b/i)||(r.producer2&&r.variety2?c.match(/^(\d{2}\.?\d{3})$/):null);return m?m[1].replace(/\D/g,"").replace(/^(\d{2})(\d{3})$/,"$1.$2"):"";};
    function historic(r){
      if(typeof stockData==="undefined"||!Array.isArray(stockData))return null;
      const digits=v=>String(v??"").replace(/\D/g,""),words=v=>norm(v).replace(/[^a-z0-9]/g,""),palletKey=v=>(String(v??"").match(/\d+(?:\.\d{3})*/g)||[]).map(digits).sort().join("|"),dateKey=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v))?fmt(v):String(v??"").slice(0,10),hour=v=>String(v??"").match(/\d{1,2}:\d{2}/)?.[0]?.padStart(5,"0")||"";
      const key=[dateKey(r.date),hour(r.time),digits(r.lot),palletKey(r.pallet)];if(key.some(x=>!x))return null;
      const hits=stockData.filter(s=>dateKey(s.date)===key[0]&&hour(s.time)===key[1]&&digits(s.lot)===key[2]&&palletKey(s.pallet)===key[3]);
      if(hits.length!==1)return null;const h=hits[0],validProducer=[words(r.producer),words([r.producer,r.producer2].filter(Boolean).join(" "))].filter(Boolean);
      if(h.producer&&validProducer.length&&!validProducer.includes(words(h.producer)))return null;
      if(h.class&&r.klass&&words(h.class)!==words(r.klass))return null;
      return h;
    }
    const cleanFilename=value=>{const v=String(value??"").trim();return v.length<=240&&/^[^\\/\x00-\x1f<>]+\.pdf$/i.test(v)?v:"";};
    const cleanClicqCode=value=>{const v=String(value??"").trim();return v.length<=240&&/^[\p{L}\p{N}_.:\- ]+$/u.test(v)?v:"";};
    function inspectionReference(r){
      const v=String(r.inspectionId??(r.raw||[]).find(([k])=>norm(k)===norm("ID da inspeção"))?.[1]??"").trim();
      return /^\d+$|^\d{1,3}(?:\.\d{3})+$/.test(v)?{value:v,source:"ID da inspeção · PariPassu",label:"Identificação do relatório"}:null;
    }
    function reportIdentity(r,h){
      const exact=cleanFilename(r.reportFileName)||cleanFilename((r.raw||[]).find(([k])=>/^(?:nome do arquivo(?: pdf| original)?|nome do pdf|nome do relatório original|nome original do arquivo)$/i.test(k))?.[1]);
      if(exact)return {value:exact,source:"PariPassu",label:"Arquivo original"};
      const code=cleanClicqCode(r.clicqIdentifier)||cleanClicqCode((r.raw||[]).find(([k])=>/^(?:código (?:de pesquisa|de busca) (?:no )?clicq|identificação (?:do relatório )?\(?clicq\)?)$/i.test(k))?.[1]);
      if(code)return {value:code,source:"PariPassu",label:"Código de pesquisa"};
      const meta=h?.sourceIdentification,finish=String(r.finishedAt??"");
      const end=finish?reportDate(finish.slice(0,10))+" "+finish.slice(11):"";
      if(meta&&end&&r.evaluator&&norm(meta.avaliador)===norm(r.evaluator)&&String(meta.fimOriginal??"").trim()===end){
        const original=cleanFilename(meta.arquivoEnviado)||cleanFilename(h.file);
        if(original)return {value:original,source:"PDF histórico vinculado",label:"Arquivo original"};
      }
      return null;
    }
    const traceTime=(value,fallback="")=>value?reportDate(value.slice(0,10))+" · "+value.slice(11):fallback||"Não informado";
    function traceCard(r,h){
      const ref=inspectionReference(r),file=reportIdentity(r,h),date=r.startedAt?.slice(0,10)||r.date;
      const start=r.startedAt?.slice(11)||r.time||"",finish=r.finishedAt?.slice(11),same=!!start&&!!r.finishedAt&&r.finishedAt.slice(0,10)===date;
      const period=same?reportDate(date)+" · "+start+" às "+finish:traceTime(r.startedAt,start?reportDate(r.date)+" · "+start:"Início não informado")+" · "+(r.finishedAt?"até "+traceTime(r.finishedAt):"Conclusão não informada");
      return '<div class="vp-trace vp-identity-inline"><dl class="vp-trace-list"><div><dt>Identificação do relatório</dt><dd class="vp-inspection-ref">'+safe(ref?.value||"Não informada")+'</dd></div><div><dt>Data e horário</dt><dd class="vp-period-text">'+safe(period)+'</dd></div></dl>'+(file?'<details class="vp-extra vp-file-ref"><summary>'+safe(file.label)+'</summary><div class="vp-file-details"><small>'+safe(file.source)+'</small><div class="vp-doc-value">'+safe(file.value)+'</div></div></details>':'')+'</div>';
    }
    const sourceKindMemo=new Map();
    const sourceKinds=r=>{
      const keys=[r.producer,r.producer2].filter(Boolean),key=JSON.stringify(keys);if(sourceKindMemo.has(key))return sourceKindMemo.get(key);const known=keys.map(k=>{
        if(typeof stockOriginCatalog!=="undefined"){const known=stockOriginCatalog[norm(k)];if(known==="own"||known==="external")return known;}const area=String(k).replace(/\s+/g,"").toUpperCase();if(typeof A!=="undefined"&&A&&Object.prototype.hasOwnProperty.call(A,area))return "own";return "unknown";
      });
      sourceKindMemo.set(key,known);return known;
    };
    const sourceOrigin=r=>{const known=sourceKinds(r);return known.length&&known.every(x=>x==="own")?"own":known.length&&known.every(x=>x==="external")?"external":"unknown";};
    const tempFmt=v=>v===null||v===undefined||v===""?"":Number.isFinite(Number(String(v).replace(",",".")))?number(Number(String(v).replace(",","."))):v;
    const originName=o=>({own:"Produção própria",external:"Produtores externos",unknown:"Origem a conferir"})[o]||"Todas as origens";
    const originTag=r=>{const known=sourceKinds(r);return known.includes("own")&&known.includes("external")?"Origem mista":originName(sourceOrigin(r));};
    function groupBox(fields){
      const groups=new Map();
      for(const [raw,val] of fields||[]){
        const cleaned=String(raw).replace(/^\d+(?:\.\d+)*\s*/,"").replace(/^\(CAIXA\s*\d+\)\s*[-–]?\s*/i,"").trim();
        const suffix=cleaned.match(/\s*-\s*(Comentários|Fotos)$/i),label=suffix?cleaned.slice(0,suffix.index).trim():cleaned;
        const key=norm(label).replace(/[.\s-]/g,""),entry=groups.get(key)||{label,value:[],comments:[],images:[]};
        (suffix?norm(suffix[1])==="fotos"?entry.images:entry.comments:entry.value).push(val);groups.set(key,entry);
      }
      return [...groups.values()];
    }
    const boxFieldType=label=>{const k=norm(label);return k.includes("danoscriticos")?"critical":k.includes("danosleves")?"light":k.includes("embaladeira")||k.includes("peso")?"process":k.includes("resultadofinal")?"result":"other";};
    const valueAvailable=v=>v!==undefined&&v!==null&&String(v).trim()!=="";
    const line=(label,val,wide=false,kind="")=>'<div class="vp-line '+(wide?'vp-wide ':'')+kind+'"><span>'+safe(label)+'</span><b>'+n(val)+'</b></div>';
    const shortLabel=label=>{const key=norm(label).replace(/[^a-z0-9]/g,"");return key.includes("embaladeira")?"Embaladeira":key.includes("quantidade")&&key.includes("baixopeso")?"Baixo peso (un.)":key.includes("quantidade")&&key.includes("pesoalto")?"Peso alto (un.)":key.includes("pesoforadopadrao")?"Peso fora do padrão":label.replace(/\.$/,"");};
    const imageGroup=(entries,label)=>{const urls=[...new Set(entries.flatMap(e=>e.images.flatMap(photos)))];return urls.length?'<div class="vp-inline-photo">'+photoGrid([urls[0]],label,true)+'<div class="vp-gallery-note"><b>'+urls.length+' '+(urls.length===1?'foto':'fotos')+'</b><span>Toque para ampliar</span>'+(urls.length>1?'<details class="vp-photo-details"><summary>Ver outras '+(urls.length-1)+'</summary>'+photoGrid(urls.slice(1),label)+'</details>':'')+'</div></div>':"";};
    const groupRow=e=>{const typ=boxFieldType(e.label),label=shortLabel(e.label),values=e.value.filter(valueAvailable),comments=e.comments.filter(valueAvailable);return (typ==="result"?"":line(label,values.join(" · ")||"Não informado",true,typ+" vp-damage"))+comments.map(v=>note(typ==="result"?"Observação do resultado":label,v)).join("")+imageGroup([e],label);};
    const brixSlots=r=>{const slots=Array(10).fill(null);let has=false;for(const [label,v] of r.raw||[]){const m=String(label).match(/\bBrix\s*(\d{1,2})\s*-\s*Quantidade/i);if(!m)continue;has=true;const idx=Number(m[1])-1,num=Number(String(v??"").replace(",","."));if(idx>=0&&idx<10&&valueAvailable(v)&&Number.isFinite(num))slots[idx]=num;}return has?slots:Array.from({length:10},(_,i)=>valueAvailable(r.readings?.[i])&&Number.isFinite(Number(r.readings[i]))?Number(r.readings[i]):null);};
    const otherFields=r=>(r.raw||[]).filter(([label,v])=>{if(!valueAvailable(v)||/^\s*4\./.test(label)||/\bBrix\s*\d{1,2}\s*-\s*Quantidade/i.test(label))return false;const k=norm(label);if(/-comentarios$|-fotos$/.test(k))return !["1.10 LOTE - Comentários","1.6 TIPO EMBALAGEM - Comentários","1.3 PALTES AMOSTRADOS - Comentários","1.1 QUANTIDADE DE PALETES DO LOTE - Comentários","1.13 Espelho da caixa - Comentários","1.13 Espelho da caixa - Fotos"].map(norm).includes(k);return !/(?:^Avaliado$|^Data|^Hora|^Avaliador|^ID da inspeção$|^ID do relatório$|^Nome (?:do arquivo|do PDF|original do arquivo|do relatório original)|^Código (?:de pesquisa|de busca)|^Identificação (?:do relatório )?\(?CLICQ|^Revisão(?: do relatório)?$|^Versão(?: do relatório)?$|^Resultado|^1\.(?:1|2|3|4|5|6|7|8|9|10|11|12|13)(?:\s|$)|^2\.(?:1|2|3)(?:\s|$))/i.test(label)});
    const reportDate=v=>String(v??"").includes("-")?fmt(v):String(v??"");
    const svgIcon=(type)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+({search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',date:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/>',filter:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="white"/><circle cx="16" cy="12" r="2" fill="white"/><circle cx="10" cy="17" r="2" fill="white"/>',next:'<path d="m9 5 7 7-7 7"/>'})[type]+'</svg>';
    const tag=(kind,label)=>'<span class="vp-tag '+kind+'">'+safe(label)+'</span>';
    const classifiedCount=c=>c.approved+c.restriction+c.rejected;
    const summaryBar=c=>'<div class="vp-outcomes"><div><b class="vp-good">'+Number(c.approved).toLocaleString("pt-BR")+'</b><span>Aprovadas</span></div><div><b class="vp-warn">'+Number(c.restriction).toLocaleString("pt-BR")+'</b><span>Restrição</span></div><div><b class="vp-bad">'+Number(c.rejected).toLocaleString("pt-BR")+'</b><span>Reprovadas</span></div></div><div class="vp-bar" aria-label="Distribuição dos resultados informados">'+[["#387b59",c.approved],["#d5aa58",c.restriction],["#c77373",c.rejected]].map(([color,v])=>'<i style="background:'+color+';width:'+(classifiedCount(c)?v/classifiedCount(c)*100:0)+'%"></i>').join("")+'</div>';
    const semantic=v=>norm(String(v??"")).replace(/[^a-z0-9]/g,"");
    const statusKind=v=>{const k=semantic(v);if(/^reprovad[oa]s?$|^reprovacao$/.test(k))return "rejected";if(/^aprovad[oa]s?$|^aprovacao$/.test(k))return "approved";if(/restric|restrit/.test(k))return "restriction";return "";};
    const dedup=(vals,against=[])=>{const seen=new Set(against.filter(valueAvailable).map(semantic));return vals.filter(valueAvailable).filter(v=>{const key=semantic(v);if(seen.has(key))return false;seen.add(key);return true;});};
    const normalDamage=v=>/^(?:nao|nenhum|nenhuma|ausente|semocorrencia|semdanos|0|conforme)$/.test(semantic(v));
    const entryValue=e=>e?.value?.filter(valueAvailable).join(" · ")||"";
    const originBadge=r=>'<span class="vp-origin-label '+sourceOrigin(r)+'">'+safe(originTag(r))+'</span>';
    const compactWeight=entries=>{const find=l=>entries.find(e=>shortLabel(e.label)===l),out=entryValue(find("Peso fora do padrão")),low=entryValue(find("Baixo peso (un.)")),high=entryValue(find("Peso alto (un.)"));const normal=normalDamage(out),values=[out?normal?"Peso conforme":"Peso fora do padrão: "+out:"Peso não informado",low?low+" abaixo":"Abaixo: —",high?high+" acima":"Acima: —"];return values.join(" · ");};
    const photosByEntry=entries=>entries.flatMap(e=>{const urls=[...new Set(e.images.flatMap(photos))];return urls.length?[{label:shortLabel(e.label),urls}]:[];});
    const galleryMarkup=(groups)=>groups.map(g=>'<div class="vp-gallery-group"><h4>'+safe(g.label)+' · '+g.urls.length+'</h4>'+photoGrid(g.urls,g.label)+'</div>').join("");
    const extraFor=(entries)=>{const known=new Set(["Embaladeira","Peso fora do padrão","Baixo peso (un.)","Peso alto (un.)","Danos críticos","Danos leves"]);return entries.filter(e=>!known.has(shortLabel(e.label))&&boxFieldType(e.label)!=="result");};
    const reportBox=(x,r)=>{const entries=groupBox(x.fields),result=entries.find(e=>boxFieldType(e.label)==="result"),critical=entries.find(e=>boxFieldType(e.label)==="critical"),light=entries.find(e=>boxFieldType(e.label)==="light"),statusText=["approved","rejected","restriction"].includes(x.kind)?kindLabel(x.kind):"Sem resultado",kind=x.kind==="approved"?"good":x.kind==="rejected"?"bad":"warn",resultValues=result?.value?.filter(valueAvailable)||[],resultDiff=resultValues.filter(v=>statusKind(v)!==x.kind),packer=entryValue(entries.find(e=>shortLabel(e.label)==="Embaladeira")),images=photosByEntry(entries),photoTotal=images.reduce((a,g)=>a+g.urls.length,0),first=images.find(g=>semantic(g.label)==="danoscriticos")||images.find(g=>semantic(g.label)==="danosleves")||images[0],extra=!["approved","rejected","restriction"].includes(x.kind)&&Number(r.evaluated)>0&&x.n>Number(r.evaluated);
      const dv=e=>entryValue(e),damage=(e,label,css)=>{const value=dv(e),comments=dedup(e?.comments||[],e?.value||[]);if(!value&&!comments.length)return "";return '<p class="'+css+'"><b>'+label+':</b> '+safe(value||"Não informado")+(comments.length?' · '+safe(comments.join(" · ")):"")+'</p>';};
      const details=entries.filter(e=>!["critical","light","result"].includes(boxFieldType(e.label))).map(e=>{const comments=dedup(e.comments,e.value);return (extraFor(entries).includes(e)?line(shortLabel(e.label),entryValue(e)||"Não informado",true):"")+comments.map(v=>note(shortLabel(e.label),v)).join("");}).join("");
      const resultNotes=dedup(result?.comments||[],[...entries.filter(e=>boxFieldType(e.label)!=="result").flatMap(e=>[...e.value,...e.comments]),...resultValues]).map(v=>note("Observação do resultado",v)).join("");
      const thumb=first?'<div class="vp-summary-thumb">'+photoGrid([first.urls[0]],first.label,true)+'<span>'+photoTotal+' '+(photoTotal===1?'foto':'fotos')+'</span></div>':"";
      const bodyDamage=damage(critical,"Críticos","vp-critical")+damage(light,"Leves","vp-light");
      return '<article class="vp-box"><div class="vp-boxhead '+kind+'"><b>Caixa '+String(x.n).padStart(2,"0")+'</b>'+tag(kind,statusText)+'</div><div class="vp-box-summary">'+(extra?'<div class="vp-alert">Registro adicional sem classificação, não somado às avaliadas.</div>':'')+'<div class="vp-box-meta"><span>Embaladeira <b>'+n(packer)+'</b></span></div><p class="vp-weightline">'+safe(compactWeight(entries))+'</p><div class="vp-damage-mini"><div>'+(bodyDamage||'<p>Não há danos informados.</p>')+'</div>'+thumb+'</div>'+(resultDiff.length?'<div class="vp-alert">Resultado na origem: '+safe(resultDiff.join(" · "))+'</div>':"")+resultNotes+((details||images.length)?'<details class="vp-box-details"><summary>Detalhes e evidências</summary>'+details+galleryMarkup(images)+'</details>':"")+'</div></article>';};
    function render(){
      if(!permitted()){close();return;}disposePhotos();
      const r=payload?.rows?.find(x=>x.id===selected);
      dialog.classList.toggle("vp-list-view",!r);
      if(r){
        const c=count(r),slots=brixSlots(r),b=slots.filter(x=>x!==null),h=historic(r),avg=b.length?number(b.reduce((a,x)=>a+x,0)/b.length):"—",st=status(r),l2=secondLot(r);
        const tempHigh=rawMatch(r,"2.1 Temperatura alta encontrada"),mirror=rawMatch(r,"1.13 Espelho da caixa"),mirrorComments=rawMatch(r,"1.13 Espelho da caixa"," - Comentários"),mirrorPhotos=rawMatch(r,"1.13 Espelho da caixa"," - Fotos");
        const pair=(p,v,lot)=>'<div class="vp-pair"><div><strong>'+n(p)+'</strong><span>'+n(v)+'</span></div>'+(lot?'<span>Lote <b>'+n(lot)+'</b></span>':'')+'</div>';
        const boxes=r.boxes||[],missing=boxes.filter(x=>!["approved","rejected","restriction"].includes(x.kind)).length,boxMarkup=boxes.map(x=>reportBox(x,r)).join(""),unseen=otherFields(r);
        const lotNote=lotComment(r),exactLotNote=l2&&semantic(lotNote)===semantic("Lote 2:"+l2)||l2&&semantic(lotNote)===semantic(l2);
        const mixed=!!(r.producer2||r.variety2||l2),palletInfo=vitraPalletIdentification(r.pallet);
        const field=(label,val,wide=false)=>'<div class="vp-data-field '+(wide?"vp-data-wide":"")+'"><span>'+safe(label)+'</span><b>'+n(val)+'</b></div>';
        const stat=(v,label,kind="")=>'<div class="vp-result-cell '+kind+'"><b>'+n(v)+'</b><span>'+safe(label)+'</span></div>';
        const total=classifiedCount(c),bar='<div class="vp-bar" aria-label="Distribuição dos resultados informados">'+[["#387b59",c.approved],["#b58a39",c.restriction],["#c76b6b",c.rejected]].filter(([,v])=>v>0).map(([color,v])=>'<span style="flex:'+Number(v)+';background:'+color+'"></span>').join("")+'</div>';
        const results='<div class="vp-report-results"><div class="vp-result-heading"><span>Resultado por caixa</span>'+(total!==Number(r.evaluated)?'<small>'+total+' classificadas</small>':'')+'</div><div class="vp-result-cells">'+stat(r.evaluated,"Avaliadas")+stat(c.approved,"Aprovadas","vp-good")+stat(c.restriction,"Restrições","vp-warn")+stat(c.rejected,"Reprovadas","vp-bad")+'</div>'+(total?bar:"")+(missing?'<p class="vp-note">'+missing+' '+(missing===1?'registro sem classificação':'registros sem classificação')+'</p>':'')+'</div>';
        const hero='<section class="vp-hero vp-report-shell '+sourceOrigin(r)+(detailTab!=="overview"?" vp-report-shell-compact":"")+'"><div class="vp-report-primary"><div class="vp-identity-top">'+originBadge(r)+tag(st[1],st[0])+'</div><div class="vp-identity-title"><h3>'+safe([r.producer,r.producer2].filter(Boolean).join(" / "))+'</h3><span>'+safe([r.variety,r.variety2].filter(Boolean).join(" · "))+'</span></div><div class="vp-identity-meta">'+field("Classificação",r.klass)+field("Mercado",r.market)+field("Avaliador",r.evaluator)+'</div></div>'+traceCard(r,h)+(detailTab==="overview"?results:"")+'</section>';
        const tabs='<nav class="vp-report-tabs" role="tablist" aria-label="Seções da avaliação">'+[["overview","Visão geral"],["boxes","Caixas"],["photos","Fotos"]].map(([t,label])=>'<button type="button" role="tab" data-tab="'+t+'" aria-selected="'+(t===detailTab)+'">'+label+'</button>').join("")+'</nav>';
        const overview='<section class="vp-sheet vp-identification"><div class="vp-sectionhead"><h3>Dados do lote</h3></div>'+(mixed?'<div class="vp-pairs">'+pair(r.producer,r.variety,r.lot)+pair(r.producer2,r.variety2,l2)+'</div>':"")+'<div class="vp-lot-grid">'+(!mixed?field("Lote",r.lot):"")+field(palletInfo.label,palletInfo.text,mixed)+field("Data de embalagem",r.packing)+field("Tipo de caixa",r.boxType)+field("Embalagem",r.pack,true)+field("Pallets do lote",r.pallets)+field("Caixas amostradas",r.sampled)+'</div>'+(!exactLotNote?note("Comentário do lote",lotNote):"")+note("Embalagem",rawMatch(r,"1.6 TIPO EMBALAGEM"," - Comentários"))+note("Pallets amostrados",rawMatch(r,"1.3 PALTES AMOSTRADOS"," - Comentários"))+note("Pallets do lote",rawMatch(r,"1.1 QUANTIDADE DE PALETES DO LOTE"," - Comentários"))+'</section>'+
        '<section class="vp-sheet vp-fruit"><div class="vp-sectionhead"><h3>Qualidade da fruta</h3><small>'+b.length+'/10 leituras</small></div><div class="vp-reading-summary"><div><strong>'+avg+'</strong><span>Brix médio</span></div><div><strong>'+(b.length?number(Math.min(...b)):"—")+'</strong><span>Mínimo</span></div><div><strong>'+(b.length?number(Math.max(...b)):"—")+'</strong><span>Máximo</span></div></div><details class="vp-extra"><summary>Leituras individuais</summary><div class="vp-samples">'+slots.map((v,i)=>'<div><small>'+String(i+1).padStart(2,"0")+'</small><b>'+(v===null?"—":number(v))+'</b></div>').join("")+'</div></details>'+(b.length<10?'<p class="vp-note">Leituras ausentes não entram na média.</p>':'')+'<div class="vp-meta">'+line("Temperatura alta",tempHigh,true)+line("Mínima (°C)",tempFmt(r.tempMin))+line("Máxima (°C)",tempFmt(r.tempMax)||"Não registrada")+'</div>'+
        (mirror||mirrorComments?'<div class="vp-meta">'+line("Espelho da caixa",mirror,true)+'</div>'+note("Observação do espelho",mirrorComments):"")+'</section>'+
        ((r.issues||[]).length?'<div class="vp-alert"><strong>Conferência necessária</strong><ul>'+r.issues.map(x=>'<li>'+safe(x)+'</li>').join("")+'</ul></div>':'')+
        (unseen.length?'<section class="vp-sheet"><details class="vp-extra"><summary>Observações complementares</summary>'+unseen.map(([label,v])=>photos(v).length?photoGrid([v],label.replace(/^\d+(?:\.\d+)*\s*/,"")):note(label.replace(/^\d+(?:\.\d+)*\s*/,""),v)).join("")+'</details></section>':"");
        const boxSection='<section class="vp-sheet"><div class="vp-sectionhead"><h3>Resultado por caixa</h3><small>'+boxes.length+' registros</small></div><div class="vp-boxlist">'+(boxMarkup||'<p class="vp-empty">Ainda sem resultados individuais.</p>')+'</div></section>';
        const photoSection=(mirrorPhotos?'<section class="vp-sheet vp-mirror-gallery"><div class="vp-sectionhead"><h3>Espelho da caixa</h3><small>'+photos(mirrorPhotos).length+' fotos</small></div>'+photoGrid([mirrorPhotos],'Espelho da caixa')+'</section>':'')+boxes.map(x=>{const groups=photosByEntry(groupBox(x.fields));return groups.length?'<section class="vp-sheet"><div class="vp-sectionhead"><h3>Caixa '+String(x.n).padStart(2,"0")+'</h3>'+tag(x.kind==="approved"?"good":x.kind==="rejected"?"bad":"warn",kindLabel(x.kind))+'</div>'+galleryMarkup(groups)+'</section>':"";}).join("")+(unseen.some(([l,v])=>photos(v).length)?'<section class="vp-sheet"><h3>Outras evidências</h3>'+galleryMarkup(unseen.filter(([l,v])=>photos(v).length).map(([label,v])=>({label:label.replace(/^\d+(?:\.\d+)*\s*/,""),urls:photos(v)})))+'</section>':'');
        host.innerHTML=head("Avaliação de estoque")+'<main class="vf-body vp-main vp-report-screen">'+hero+tabs+(detailTab==="boxes"?boxSection:detailTab==="photos"?(photoSection?'<div class="vp-photo-board">'+photoSection+'</div>':'<div class="vp-empty">Sem fotos registradas.</div>'):overview)+'</main>';
        activatePhotos();
      }else{
        const all=payload?.rows||[],dates=[...new Set(all.map(x=>x.date))].sort().reverse();if(date!=="all"&&!dates.includes(date))date="all";
        const day=all.filter(x=>date==="all"||x.date===date),byOrigin=day.filter(x=>origin==="all"||sourceOrigin(x)===origin),filtered=byOrigin.filter(x=>!query||norm([x.producer,x.producer2,x.variety,x.variety2,x.lot,secondLot(x),x.pallet,x.klass,x.evaluator,x.inspectionId,x.reportFileName,x.clicqIdentifier].join(" ")).replace(/[^a-z0-9]/g,"").includes(norm(query).replace(/[^a-z0-9]/g,""))).filter(x=>filter==="all"||(filter==="pending"?(x.issues||[]).length:filter==="rejected"?count(x).rejected:filter==="approved"?count(x).approved&&!count(x).rejected&&!count(x).restriction&&!(x.issues||[]).length:count(x).restriction));
        const total=filtered.reduce((a,x)=>{const c=count(x);for(const k of Object.keys(a))a[k]+=c[k]||0;return a},{approved:0,restriction:0,rejected:0}),evaluated=filtered.reduce((a,x)=>a+(Number(x.evaluated)||0),0);
        const results=[["all","Qualquer resultado"],["approved","Aprovados"],["rejected","Reprovados"],["restriction","Restrições"],["pending","Em conferência"]],origins=[["all","Qualquer origem"],["own","Produção própria"],["external","Produtores externos"],["unknown","A conferir"]],activeCount=Number(date!=="all")+Number(origin!=="all")+Number(filter!=="all"),hasFilter=activeCount>0||!!query.trim(),nf=v=>Number(v).toLocaleString("pt-BR");
        const options=(values,active)=>values.map(([v,l])=>'<option value="'+safe(v)+'" '+(active===v?"selected":"")+'>'+safe(l)+'</option>').join("");
        const missingResults=filtered.reduce((acc,x)=>acc+Math.max(0,(Number(x.evaluated)||0)-classifiedCount(count(x))),0);
        const excessResults=filtered.reduce((acc,x)=>acc+Math.max(0,classifiedCount(count(x))-(Number(x.evaluated)||0)),0);
        const reconciliation=missingResults||excessResults?'<div class="vp-summary-reconcile">'+(missingResults?'<span>'+nf(missingResults)+' '+(missingResults===1?"caixa sem resultado":"caixas sem resultado")+'</span>':"")+(excessResults?'<span>'+nf(excessResults)+' resultado(s) excedente(s) — conferir</span>':"")+'</div>':"";
        const summary='<section class="vp-overview-new" aria-label="Resumo do estoque"><div class="vp-main-stats"><div><small>'+(hasFilter?"Avaliações encontradas":"Avaliações")+'</small><strong data-vp-count>'+nf(filtered.length)+'</strong></div><div><small>Caixas avaliadas</small><strong class="vp-secondary-number">'+nf(evaluated)+'</strong></div></div><div class="vp-quality-breakdown"><div class="vp-quality-caption">Resultado das caixas</div>'+summaryBar(total)+reconciliation+'</div></section>';
        const controls='<div class="vp-toolbar"><label class="vp-searchbox">'+svgIcon("search")+'<input data-vp-search placeholder="Buscar avaliação" aria-label="Buscar área, produtor, lote, avaliador ou identificação" value="'+safe(query)+'"></label><button type="button" class="vp-filterbtn '+(activeCount?"vp-active":"")+'" data-vp="filters" aria-expanded="'+showFilters+'">'+svgIcon("filter")+'Filtros'+(activeCount?'<span class="vp-filter-number">'+activeCount+'</span>':"")+'</button></div>';
        const panel=showFilters?'<section class="vp-refine" aria-label="Filtros de avaliações"><label>Período<select data-vp-date>'+options([["all","Histórico integral"],...dates.map(d=>[d,reportDate(d)])],date)+'</select></label><label>Origem<select data-vp-origin>'+options(origins,origin)+'</select></label><label>Resultado<select data-vp-filter>'+options(results,filter)+'</select></label><div class="vp-refine-end">'+(activeCount?'<button type="button" class="vp-soft-btn" data-vp="clear-filters">Limpar filtros</button>':"")+'<button type="button" class="vp-soft-btn" data-vp="filters">Concluir</button></div></section>':"";
        const chips=activeCount?'<div class="vp-chips">'+(date!=="all"?'<button class="vp-chip" data-vp="all-dates">'+safe(reportDate(date))+' ×</button>':"")+(origin!=="all"?'<button class="vp-chip" data-vp="reset-origin">'+safe(origins.find(x=>x[0]===origin)?.[1])+' ×</button>':"")+(filter!=="all"?'<button class="vp-chip" data-vp="reset-result">'+safe(results.find(x=>x[0]===filter)?.[1])+' ×</button>':"")+'</div>':"";
        let lastDay=null;const rows=filtered.sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).slice(0,listLimit).map(x=>{const st=status(x),lots=[x.lot,secondLot(x)].filter(Boolean).join(" / "),heading=date==="all"&&lastDay!==x.date?'<div class="vp-day">'+reportDate(x.date)+'</div>':"";lastDay=x.date;return heading+'<button type="button" class="vp-row '+sourceOrigin(x)+'" data-id="'+safe(x.id)+'"><div>'+originBadge(x)+'<strong>'+safe([x.producer,x.producer2].filter(Boolean).join(" / "))+'</strong><small>'+safe([x.variety,x.variety2,x.klass].filter(Boolean).join(" · "))+'</small><small>'+safe(x.time)+' · '+safe(x.evaluator||"Avaliador não informado")+' · Lote '+n(lots)+' · '+n(x.evaluated)+' cx.</small></div>'+tag(st[1],st[0]==='Com reprovação'?'Reprovação':st[0]==='Com restrição'?'Restrição':st[0])+svgIcon("next")+'</button>';}).join("");
        host.innerHTML=head("Estoque câmara fria")+'<main class="vf-body vp-main vp-list-screen"><div class="vp-dashboard-top">'+(offline&&!message?'<span class="vp-history-offline">Consulta offline</span>':"")+(message?'<div class="vp-alert" role="status">'+safe(message)+'</div>':"")+controls+panel+chips+(payload?summary:"")+'</div><div class="vp-list-title"><h3>Histórico</h3>'+'</div><div class="vp-list">'+(rows||'<div class="vp-empty">'+(busy?"Consultando avaliações…":payload?"Nenhuma avaliação encontrada.":"Histórico indisponível.")+'</div>')+'</div>'+(filtered.length>listLimit?'<button type="button" class="vp-more" data-vp="more">Carregar mais avaliações</button>':"")+'</main>';
      }
    }
    async function load(){
      if(busy||!permitted())return;
      const before=payload,priorMessage=message,priorOffline=offline;let redraw=!before;busy=true;
      if(!before){message="";render();}
      try{
        const result=await acquireStock("stock");if(!permitted())return;
        const data=result.data,unchanged=before?.rows?.length===data.rows.length&&data.rows.every((r,i)=>r.id===before.rows[i].id&&r.revision===before.rows[i].revision);
        payload=data;offline=result.offline;message=result.warning||"";stockCountUI(data);redraw=!unchanged||priorOffline!==offline||message!==priorMessage;
        if(selected&&before){const old=before.rows.find(r=>r.id===selected),next=data.rows.find(r=>r.id===selected);redraw=!!next&&old?.revision!==next.revision;}
      }catch(e){if(!permitted())return;if(e.denied){vpClear();close();return;}const cache=before||await vpReadCache();if(cache){payload=cache;offline=true;message="Consulta indisponível; exibindo o histórico preservado.";}else message=String(e?.message||"Sem conexão. Tente novamente.");redraw=true;}
      finally{busy=false;if(permitted()&&redraw&&(!selected||!host.querySelector(".vp-zoom"))){const pos=q(".vp-main",host)?.scrollTop||0,active=document.activeElement,search=!!active?.hasAttribute?.("data-vp-search"),selection=search?active.selectionStart:null;render();const main=q(".vp-main",host);if(main)main.scrollTop=pos;if(search){const input=q("[data-vp-search]",host);input?.focus({preventScroll:true});if(selection!==null)input?.setSelectionRange(selection,selection);}}}
    }
    host.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||!permitted())return;const act=b.dataset.vp;if(act==="home")close();if(act==="back"){if(selected){selected="";render();}else close();}if(act==="filters"){showFilters=!showFilters;render();}if(act==="reset-origin"){origin="all";listLimit=50;render()}if(act==="all-dates"){date="all";listLimit=50;render()}if(act==="clear-filters"){date="all";filter="all";origin="all";listLimit=50;render()}if(act==="more"){listLimit+=50;render()}if(act==="reset-result"){filter="all";listLimit=50;render()}if(b.dataset.id){selected=b.dataset.id;detailTab="overview";render();}if(b.dataset.originSelect){origin=b.dataset.originSelect;listLimit=50;render();}if(b.dataset.tab){detailTab=b.dataset.tab;render();}if(b.dataset.jump)host.querySelector(b.dataset.jump)?.scrollIntoView({block:"start",behavior:"smooth"});if(b.classList.contains("vp-photo")){if(b.dataset.ready==="true")zoom(b);else loadImage(b,true);}if(act==="zoom-close")host.querySelector(".vp-zoom")?.remove();});
    host.addEventListener("change",e=>{if(e.target.hasAttribute("data-vp-date")){date=e.target.value;listLimit=50;render()}if(e.target.hasAttribute("data-vp-filter")){filter=e.target.value;listLimit=50;render()}if(e.target.hasAttribute("data-vp-origin")){origin=e.target.value;listLimit=50;render()}});
    host.addEventListener("input",e=>{if(e.target.hasAttribute("data-vp-search")){query=e.target.value;listLimit=50;const pos=e.target.selectionStart;render();const input=q("[data-vp-search]",host);input?.focus();input?.setSelectionRange(pos,pos);}});
    dialog.addEventListener("cancel",e=>{e.preventDefault();if(host.querySelector(".vp-zoom")){host.querySelector(".vp-zoom").remove();return;}if(selected){selected="";detailTab="overview";render()}else close()});
    const autoRefresh=()=>{if(permitted()&&navigator.onLine&&!offlineMode&&!document.hidden&&!host.querySelector(".vp-zoom")&&!document.activeElement?.matches?.("input,select,textarea"))load()};
    const timer=setInterval(autoRefresh,60000);
    window.addEventListener("online",autoRefresh);document.addEventListener("visibilitychange",autoRefresh);
    render();load();
  }

  window.VitraStockOpen=openOfficialStock;
  function unlock() {
    root.innerHTML = "";
    document.documentElement.classList.remove("va-locked");
    removeManagement(true);

    if (!offlineMode && me?.role === "master") {
      const nav = document.createElement("div");
      nav.className = "card va-admin-nav";
      nav.dataset.main = "access";
      nav.innerHTML = '<b><span class="va-admin-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="10" width="18" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/><path d="M12 14v3"/></svg></span>GESTÃO DE ACESSOS</b>';
      nav.setAttribute("role", "button");
      nav.setAttribute("aria-label", "Abrir Gestão de Acessos");
      nav.tabIndex = 0;
      nav.addEventListener("click", openManagement);
      nav.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openManagement(); }});
      nav.classList.toggle("active", !!q(".vitra-shell.va-admin-view"));
      q("#cards")?.appendChild(nav);
    }
    if (labelAllowed()) {
      const navLabels = document.createElement("div");
      navLabels.className = "card vl-nav";
      navLabels.dataset.main = "labels";
      navLabels.innerHTML = '<b><span class="vl-nav-icon" aria-hidden="true">▧</span>VERIFICAÇÃO DE ETIQUETAS <span class="vl-nav-tag">TESTE</span></b>';
      navLabels.setAttribute("role","button");navLabels.setAttribute("aria-label","Abrir verificação de etiquetas");navLabels.tabIndex=0;
      navLabels.addEventListener("click",openLabelReview);
      navLabels.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openLabelReview();}});
      q("#cards")?.appendChild(navLabels);
    }

    const viewingCalendar=!!q("#panel .vag-module");
    agendaNavigation();
    performanceNavigation();
    reportsNavigation();
    if(q("#panel > .vip-card")&&!canPerformance())window.showHome?.();
    if(q("#panel > .vip-card")&&canPerformance()){
      window.markMain?.("performance");
      const subtitle=q("#panel .vip-heading p");if(subtitle)subtitle.textContent=performanceLocal()?"Câmara fria · Consulta offline":"Câmara fria";
    }
    if(viewingCalendar&&canAgenda())window.markMain?.("agenda");
    const sidebar = q(".vitra-sidebar");
    if (!sidebar) return;
    const firstName = String(me?.display_name || me?.username || "Conta").trim().split(/\s+/)[0] || "Conta";
    const avatar = firstName.charAt(0).toLocaleUpperCase("pt-BR");
    const account = document.createElement("details");
    account.className = "va-account";
    account.innerHTML = '<summary class="va-account-toggle" aria-label="Opções da conta">' +
      '<span class="va-avatar" aria-hidden="true">' + safe(avatar) + '</span>' +
      '<span class="va-account-name">' + safe(firstName) + '</span>' +
      '<svg class="va-account-chevron" aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></summary>' +
      '<div class="va-account-options" role="group" aria-label="Ações da conta">' +
      (!offlineMode && me?.role === "master" ? '<button type="button" class="va-account-mobile-access" id="va-mobile-access">Gestão de acessos</button>' : '') +
      (labelAllowed()?'<button type="button" class="va-account-mobile-access" id="va-mobile-labels">Verificação de etiquetas</button>':"") +
      '<button type="button" id="va-update-data">Atualizar dados</button>' +
      '<button type="button" id="va-signout">Sair do VITRA</button></div>';
    sidebar.appendChild(account);
    placeDesktopHeader();
    q("#va-signout", account).addEventListener("click", logout);
    q("#va-update-data", account).addEventListener("click",()=>{
      account.open=false;
      window.VitraUpdates?.check(true);
    });
    q("#va-mobile-access", account)?.addEventListener("click", () => {
      account.open = false;
      openManagement();
    });
    q("#va-mobile-labels", account)?.addEventListener("click", () => {
      account.open = false;
      openLabelReview();
    });
    if (!labelAllowed() && q("#panel .vl-module,#panel .vl2") && typeof window.showHome === "function") window.showHome();
    window.VITRA_ACTION_ALLOWED = (key,moduleKey=null) => !offlineMode && !!me && (me.role==="master"||(key==="area_status"?["field","harvest","paused"].filter(k=>!moduleKey||k===moduleKey).some(k=>me.module_access?.[k]!==false&&(Object.prototype.hasOwnProperty.call(me.action_access||{},"area_status_"+k)?me.action_access["area_status_"+k]===true:me.action_access?.area_status===true)):me.action_access?.[key]===true));
    window.VITRA_MODULE_ALLOWED = key => key==="agenda"?canAgenda():key==="performance"?canPerformance():key==="reports"?vfAllowed():!!me&&(me.role==="master"||(["field","harvest","paused","finished","reception","titulation","stock"].includes(key)?me.module_access?.[key]!==false:me.module_access?.[key]===true));
    document.documentElement.classList.toggle("va-no-titulation",!window.VITRA_MODULE_ALLOWED("titulation"));
    document.documentElement.classList.toggle("va-no-reception",!window.VITRA_MODULE_ALLOWED("reception"));
    applyModuleVisibility();
    document.documentElement.classList.toggle("vitra-offline-mode",offlineMode);
    if(offlineMode){const note=document.createElement("div");note.setAttribute("role","status");note.style.cssText="font-size:12px;padding:6px 10px;color:inherit";note.textContent=navigator.onLine?"Consulta local · sincronização pendente":"Sem internet · consulta local disponível";q(".va-account-options",account)?.prepend(note);if(!session?.access_token){const b=document.createElement("button");b.type="button";b.textContent="Reconectar conta";b.addEventListener("click",()=>{if(navigator.onLine)loginPage("Entre para sincronizar novamente.");});q(".va-account-options",account)?.prepend(b);}}
    window.dispatchEvent(new CustomEvent("vitra:authenticated",{detail:{role:offlineMode?"member":me?.role||"member",offline:offlineMode}}));
    prepareCalendar();prepareLabels();refreshOfficialStock();refreshFieldPilot();
  }
  const moduleKeys={acomp:"field",colh:"harvest",pausa:"paused",fim:"finished","external-reception":"reception",stock:"stock",recep:"reception",titul:"titulation",estoque:"stock"};
  function applyModuleVisibility(){
    const allowed=me?.role==="master"?null:me?.module_access||{};
    q("#cards")?.querySelectorAll("[data-main]").forEach(node=>{
      const raw=node.dataset.main||"";
      const id=moduleKeys[raw]||(/recept|recep/i.test(raw)?"reception":/titula|titul/i.test(raw)?"titulation":/stock|estoque/i.test(raw)?"stock":null);
      if(id)node.hidden=Boolean(allowed&&allowed[id]===false);
    });
    q("#vitraKpis")?.querySelectorAll(":scope > .vitra-kpi:not(.vag-kpi)").forEach(node=>{const id=moduleKeys[node.dataset.section];node.hidden=Boolean(id&&allowed&&allowed[id]===false);});
  }
  async function logout() {
    managementRequestId++;
    labelRequestId++;
    stopLabelCamera();revokeLabelPhoto();
    working=true;forgetOffline();offlineMode=false;me=null;
    window.dispatchEvent(new Event("vitra:logout"));removeManagement();
    try { if (session?.access_token && navigator.onLine) await call("logout", {}, true); } catch { /* Saída local sempre prevalece */ }
    try{await caches.delete("vitra-pdfs-v1")}catch{}
    session = null;
    me = null;
    remember();
    root.innerHTML = "";
    removeManagement();
    if (typeof window.showHome === "function") window.showHome();
    working=false;loginPage();
  }
  async function checkSession() {
    if (working || checkInProgress || !READY || (!session && !offlineMode)) return;
    if (!navigator.onLine){if(!offlineProfile()){lockLocal("Conecte-se à internet para renovar o acesso.");return;}if(!offlineMode)enterOffline();return;}
    if (!session?.access_token){session=storedSession();if(!session?.access_token){if(!offlineProfile())lockLocal("Conecte-se à internet para renovar o acesso.");return;}}
    checkInProgress = true;
    try {
      const info = await call("me");
      if(working||!session)return;
      if (!info.profile?.username || info.profile.enabled !== true) throw new Error("Acesso revogado.");
      saveOffline(info.profile);
      if (offlineMode || !sameAccount(me,info.profile) || info.profile.role !== me.role ||
          JSON.stringify(info.profile.module_access||{})!==JSON.stringify(me.module_access||{}) || JSON.stringify(info.profile.action_access||{})!==JSON.stringify(me.action_access||{}) || JSON.stringify(info.profile.report_access||{})!==JSON.stringify(me.report_access||{})) {
        const keepAgenda=sameAccount(me,info.profile)&&grantFor(info.profile);
        const keepPerformance=sameAccount(me,info.profile)&&perfGrant(info.profile);
        me = info.profile; offlineMode=false;
        if(q(".vitra-shell.va-admin-view")||q("#panel .vl-module,#panel .vl2")||(!keepAgenda&&q("#panel .vag-module"))||(!keepPerformance&&q("#panel .vip-card")))window.showHome?.();
        unlock();
      }else {if(Date.now()-lastSync>120000)prepareCalendar();prepareLabels();}
    } catch (err) {
      if(working||!session)return;
      if (temporaryFailure(err) && enterOffline()) return;
      lockLocal("Sessão encerrada. Entre novamente.");
    } finally { checkInProgress = false; }
  }
  function notify(message, isError = false) {
    const div = q("#va-notice");
    if (!div) return;
    div.className = isError ? "va-error" : "va-toast";
    div.textContent = message;
    div.hidden = false;
  }


  /* VITRA · Verificação experimental de etiquetas
     Referências técnicas: DOC.CQ.056 (12/09/2026), DOC.CQ.055 rev. 02 (29/05/2026).
     Toda decisão automática é indicativa; conferir a foto e o modelo aprovado. */
  const labelClients=[
    ["expofrut","Expofrut / Novo Rumo"],["caco","CACO"],["docemel","Doce Mel"],["trielo","Trielo"],
    ["debrand","Comércio de Frutas Debrand"],["tt","T&T"],["assai","Assaí / Bratrade"],
    ["paguemenos","Pague Menos"],["casaavenida","Casa Avenida"],["gmap","GMAP"],["condor","Condor"],
    ["mambo","Mambo"],["patrulha","Patrulha Canina"],["sangiuseppe","San Giuseppe"],
    ["potiguara","Potiguara"],["cia","CIA PA (SP / RJ / PE / CE)"],["carrefour","Carrefour Mercado"],
    ["sq","Carrefour S&Q"],["outro","Outro cliente / modelo aprovado"]
  ];
  const labelVarieties=[
    ["arra15","ARRA 15 / ARRA Sweeties","AR",["ARRA 15","ARRA SWEETIES","WHITE SEEDLESS"]],
    ["sugar","Sugar Crisp / IFG Eleven","SR",["SUGAR CRISP","IFG ELEVEN","WHITE SEEDLESS"]],
    ["autumn","Autumn Crisp","AC",["AUTUMN CRISP","SUGRATHIRTYFIVE","WHITE SEEDLESS"]],
    ["sweet","Sweet Globe / IFG Ten","SG",["SWEET GLOBE","IFG TEN","WHITE SEEDLESS"]],
    ["timpson","Timpson / Sheegene 2","TI",["TIMPSON","SHEEGENE","WHITE SEEDLESS"]],
    ["vitoria","BRS Vitória","VI",["VITÓRIA","VITORIA","BLACK SEEDLESS"]],
    ["melodia","BRS Melodia","ME",["MELODIA","RED SEEDLESS"]],
    ["nubia","BRS Núbia / Black Seedless","NB",["NÚBIA","NUBIA","BLACK SEEDLESS"]],
    ["isis","BRS Ísis","IS",["ÍSIS","ISIS","RED SEEDLESS"]],
    ["midnight","Midnight Beauty / Sugra 48","MB",["MIDNIGHT BEAUTY","MIDNIGHT","SUGRA 48"]],
    ["scarlotta","Scarlotta Seedless","SC",["SCARLOTTA","SUGRANINETEEN"]],
    ["itum9","Itum 9","I9",["ITUM 9","ITUM"]],
    ["cherry","ARRA Cherry Crush","ACR",["CHERRY CRUSH","ARRA CHERRY"]],
    ["redglobe","Red Globe","RG",["RED GLOBE"]],
    ["ard36","ARD 36","",["ARD 36","ARDTHIRTYSIX"]],
    ["mista","Uva mista","",["UVA MISTA"]]
  ];
  const labelModels=[
    ["caixa","Etiqueta de caixa","5 kg ou 8 kg"],
    ["cumbuca500","Cumbuca de 500 g","500 g"],
    ["cumbuca250","Cumbuca de 250 g","250 g"],
    ["cinta500","Cinta de 500 g","500 g"],
    ["cinta250","Cinta de 250 g","250 g"],
    ["selo","Selo / etiqueta complementar","Variável"],
    ["sacola","Etiqueta de sacola","5 kg ou 8 kg"],
    ["exportacao","Etiqueta de exportação","Conforme destino"],
    ["outro","Outro modelo aprovado","Conforme pedido"]
  ];
  const labelClasses=["Campesita","Happy Tree / Extra A","Extra","Sacola","Selecionada","Outra"];
  const labelBarcodes={
    caco:{white:"7898941149994"},
    docemel:{white:"7898366000542",red:"7898366000429",vitoria:"7898366001754",midnight:"7898366000481"},
    trielo:{white:"7898366000542",red:"7898366000429",vitoria:"7898366001754",midnight:"7898366000481"},
    assai:{white:"7898923868974",red:"7898923868998",vitoria:"7898923868981"}
  };
  const labelFieldNames=[
    ["produto","Nome comercial / produto"],["peso","Peso declarado"],["lote","Lote"],
    ["data","Data de embalagem"],["rastreio","Código de rastreabilidade"],
    ["barcode","Código de barras / GTIN"],["produtor","Produtor"],
    ["cnpj","CNPJ do produtor"],["ggn","GGN (quando aplicável)"],["comercializado","Comercializado por"],
    ["destino","Destino / país de exportação"],["observacao","Observação complementar"]
  ];
  let labelPhotoFile=null,labelPhotoUrl=null,labelLastText="",labelCameraStream=null,labelRequestId=0;
  function labelSelected(id){return q("#"+id)?.value||""}
  function labelNormalize(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/\s+/g," ").trim()}
  function labelEAN(value){let n=String(value||"").replace(/\D/g,"");if(n.length!==13)return false;let sum=0;for(let i=0;i<12;i++)sum+=Number(n[i])*(i%2?3:1);return (10-(sum%10))%10===Number(n[12])}
  function labelOption(rows,placeholder){return '<option value="">'+safe(placeholder)+'</option>'+rows.map(r=>'<option value="'+safe(r[0])+'">'+safe(r[1])+'</option>').join("")}
  function labelNotice(message,error=false){
    const el=q("#vl-message");if(!el)return;
    el.hidden=!message;el.className=error?"vl-notice vl-notice-error":"vl-notice";
    el.textContent=message||"";
  }
  function stopLabelCamera(){
    if(labelCameraStream){labelCameraStream.getTracks().forEach(t=>t.stop());labelCameraStream=null;}
    const v=q("#vl-live");if(v){v.srcObject=null;v.hidden=true;}
    q("#vl-shot")?.setAttribute("hidden","");
    q("#vl-start")?.removeAttribute("hidden");
  }
  function revokeLabelPhoto(){if(labelPhotoUrl){URL.revokeObjectURL(labelPhotoUrl);labelPhotoUrl=null;}labelPhotoFile=null;}
  function chooseLabelPhoto(file){
    if(!file)return;
    if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>10*1024*1024){
      labelNotice("Escolha uma foto JPG, PNG ou WebP de até 10 MB.",true);return;
    }
    revokeLabelPhoto();labelPhotoFile=file;labelPhotoUrl=URL.createObjectURL(file);
    const img=q("#vl-photo");if(img){img.src=labelPhotoUrl;img.hidden=false;}
    q("#vl-photo-empty")?.setAttribute("hidden","");
    labelLastText="";
    const text=q("#vl-ocr-text");if(text)text.value="";
    labelNotice("Foto carregada. Toque em «Ler texto da etiqueta» para analisar.",false);
    stopLabelCamera();labelCheck();
  }
  async function labelStartCamera(){
    if(!navigator.mediaDevices?.getUserMedia){labelNotice("Câmera direta indisponível. Use «Tirar foto ou escolher arquivo».",true);return;}
    try{
      labelCameraStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1600},height:{ideal:1200}}});
      const video=q("#vl-live");if(!video){stopLabelCamera();return;}
      video.srcObject=labelCameraStream;video.hidden=false;await video.play();
      q("#vl-shot")?.removeAttribute("hidden");q("#vl-start")?.setAttribute("hidden","");
      q("#vl-photo")?.setAttribute("hidden","");q("#vl-photo-empty")?.setAttribute("hidden","");
    }catch(e){labelNotice("Não consegui abrir a câmera. Verifique a permissão do navegador ou escolha uma foto.",true);stopLabelCamera();}
  }
  function labelCapture(){
    const video=q("#vl-live");if(!video||!labelCameraStream||!video.videoWidth)return;
    const cn=document.createElement("canvas");const scale=Math.min(1,1800/video.videoWidth);
    cn.width=Math.round(video.videoWidth*scale);cn.height=Math.round(video.videoHeight*scale);
    cn.getContext("2d").drawImage(video,0,0,cn.width,cn.height);
    cn.toBlob(blob=>{if(blob)chooseLabelPhoto(new File([blob],"etiqueta-"+Date.now()+".jpg",{type:"image/jpeg"}));}, "image/jpeg",0.9);
  }
  async function labelEnsureOCR(){
    if(window.Tesseract?.createWorker)return;
    await new Promise((resolve,reject)=>{
      const src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
      const existing=document.querySelector('script[data-vl-ocr]');
      if(existing){existing.addEventListener("load",resolve,{once:true});existing.addEventListener("error",reject,{once:true});return;}
      const script=document.createElement("script");script.src=src;script.async=true;script.dataset.vlOcr="true";
      script.onload=resolve;script.onerror=()=>reject(new Error("Leitor de texto não disponível"));
      document.head.appendChild(script);
    });
    if(!window.Tesseract?.createWorker)throw Error("Reconhecimento não carregado");
  }
  function labelExtract(text){
    const t=String(text||"").replace(/[ \t]+/g," ");
    const normalized=labelNormalize(t);
    const bar=t.match(/(?:\d[\s-]*){13}/g)||[];
    const ean=bar.map(x=>x.replace(/\D/g,"")).find(labelEAN)||bar.map(x=>x.replace(/\D/g,""))[0]||"";
    const trace=t.match(/\bR[\s-]*\d{2}[\s-]*\d{3,5}[A-Z]?[\s-]*\d{4}[\s-]*[C58][\s-]*[A-Z]{2,3}\b/i);
    const data=t.match(/\b([0-3]?\d)[./-]([01]?\d)[./-](20\d{2})\b/);
    const weight=t.match(/\b(?:PESO\s*[:=]?\s*)?(\d{1,2}(?:[,.]\d{1,2})?)\s*(KG|G)\b/i);
    const lot=t.match(/\b(?:LOTE|LOT)\s*[:#-]?\s*([0-9A-Z./-]{2,24})\b/i);
    const fields={barcode:ean,rastreio:trace?trace[0].replace(/\s+/g,""):"",data:data?data[1].padStart(2,"0")+"/"+data[2].padStart(2,"0")+"/"+data[3]:"",peso:weight?weight[1].replace(".",",")+" "+weight[2].toUpperCase():"",lote:lot?lot[1]:""};
    const variety=labelVarieties.find(v=>v[3].some(alias=>normalized.includes(labelNormalize(alias))&&!alias.endsWith("SEEDLESS")));
    return {fields,variety:variety?.[0]||""};
  }
  async function labelRead(){
    if(!labelPhotoFile){labelNotice("Tire uma foto ou selecione uma imagem primeiro.",true);return;}
    const button=q("#vl-read");if(button)button.disabled=true;
    labelNotice("Reconhecendo o texto da etiqueta. A leitura pode exigir revisão manual…");
    let worker=null;
    try{
      await labelEnsureOCR();
      worker=await window.Tesseract.createWorker("por+eng",1);
      const result=await worker.recognize(labelPhotoFile);
      labelLastText=String(result?.data?.text||"").trim();
      q("#vl-ocr-text").value=labelLastText;
      const found=labelExtract(labelLastText);
      if(found.variety&&!labelSelected("vl-variety"))q("#vl-variety").value=found.variety;
      for(const [key,value] of Object.entries(found.fields)){
        const field=q("#vl-f-"+key);if(field&&value&&!field.value)field.value=value;
      }
      labelCheck();
      labelNotice(labelLastText?"Leitura concluída. Confira os dados reconhecidos antes de salvar.":"Nenhum texto legível identificado. Preencha os campos manualmente.",!labelLastText);
    }catch(e){labelNotice("Leitura automática indisponível nesta foto ou conexão. Você pode preencher tudo manualmente.",true);}
    finally{if(worker)try{await worker.terminate();}catch{}if(button?.isConnected)button.disabled=false;}
  }
  function labelCheck(){
    const client=labelSelected("vl-client"),kind=labelSelected("vl-kind"),variety=labelSelected("vl-variety"),klass=labelSelected("vl-class");
    const t=labelVarieties.find(v=>v[0]===variety);
    const fields=Object.fromEntries(labelFieldNames.map(([key])=>[key,q("#vl-f-"+key)?.value.trim()||""]));
    const result=[],required=["produto","peso","lote","data","rastreio"];
    if(kind==="caixa"||kind==="sacola"||kind==="exportacao")required.push("produtor","comercializado");
    if(["cumbuca500","cumbuca250","cinta500","cinta250"].includes(kind))required.push("barcode");
    if(kind==="exportacao")required.push("destino");
    if(kind==="selo")required.splice(0,required.length,"produto","data");
    if(!client)result.push(["pendente","Cliente","Selecione o cliente da etiqueta."]);
    if(!kind)result.push(["pendente","Modelo","Selecione o tipo de etiqueta."]);
    if(!variety)result.push(["pendente","Variedade","Selecione a variedade real da uva."]);
    if(!klass)result.push(["pendente","Classificação","Confirme a classificação; não é determinada somente pela foto."]);
    for(const key of required)if(!fields[key])result.push(["pendente",labelFieldNames.find(x=>x[0]===key)?.[1]||key,"Não identificado ou ainda não informado."]);
    const barcode=fields.barcode.replace(/\D/g,"");
    if(barcode&&!labelEAN(barcode))result.push(["atencao","Código de barras","O dígito verificador EAN-13 não confere. Revise a leitura."]);
    const color=t?["arra15","sugar","autumn","sweet","timpson"].includes(variety)?"white":["vitoria","nubia","midnight"].includes(variety)?"black":"red":"";
    const expectedCodes=labelBarcodes[client]||{};
    const expected=(variety==="vitoria"&&expectedCodes.vitoria)||(variety==="midnight"&&expectedCodes.midnight)||(color==="white"&&expectedCodes.white)||(color==="red"&&expectedCodes.red)||"";
    if(expected&&barcode&&barcode!==expected)result.push(["atencao","Código de barras","Código diferente da referência geral disponível para este cliente. Verifique o modelo aprovado, a embalagem e a variedade antes de corrigir."]);
    if(client==="caco"&&color!=="white"&&client)result.push(["revisar","CACO","Nas demais variedades, utilizar o código autorizado da fazenda (DOC.CQ.056, p. 10)."]);
    if(client==="tt"&&variety==="isis")result.push(["revisar","T&T · Ísis","Confira a identificação comercial Crimson quando aplicável (p. 17)."]);
    if(client==="assai"&&t)result.push(["revisar","Assaí / Bratrade","Conferir as denominações comerciais Thompson, Vitória e Crimson segundo a cor da uva (pp. 18–19)."]);
    if(["carrefour","sq"].includes(client))result.push(["revisar","Carrefour","Mercado e S&Q usam códigos diferentes; consultar o modelo aprovado específico (pp. 32–33)."]);
    if(client==="outro")result.push(["revisar","Modelo não parametrizado","Obrigatória a conferência com o modelo aprovado pelo cliente."]);
    if(["cumbuca500","cinta500"].includes(kind)&&fields.peso&&/250\s*G/i.test(fields.peso))result.push(["atencao","Peso","O peso informado diverge da embalagem selecionada (500 g)."]);
    if(["cumbuca250","cinta250"].includes(kind)&&fields.peso&&/500\s*G/i.test(fields.peso))result.push(["atencao","Peso","O peso informado diverge da embalagem selecionada (250 g)."]);
    if(fields.rastreio&&t?.[2]&&/^R[-\s]/i.test(fields.rastreio)){
      const found=fields.rastreio.toUpperCase().match(/-([A-Z]{2,3})$/);
      if(found&&found[1]!==t[2])result.push(["atencao","Rastreabilidade","A sigla final "+found[1]+" difere da sigla "+t[2]+" registrada no manual. Confira a etiqueta original."]);
    }
    if(fields.data&&!/^\d{2}\/\d{2}\/20\d{2}$/.test(fields.data))result.push(["atencao","Data","Use DD/MM/AAAA e confira com a data real da embalagem."]);
    if(!labelPhotoFile)result.push(["revisar","Evidência","Nenhuma fotografia anexada. A conferência depende de inspeção visual."]);
    result.push(["revisar","Conferência física","Confirme legibilidade, modelo aprovado, posição e compatibilidade da etiqueta com a ordem de produção (DOC.CQ.056, p. 4)."]);
    const panel=q("#vl-checks");if(panel){
      const missing=result.filter(r=>r[0]==="pendente").length,alert=result.filter(r=>r[0]==="atencao").length;
      q("#vl-count").textContent=missing+" pendência(s) · "+alert+" divergência(s)";
      panel.innerHTML=result.map(item=>'<div class="vl-check vl-check-'+item[0]+'"><span class="vl-check-dot" aria-hidden="true"></span><div><strong>'+safe(item[1])+'</strong><p>'+safe(item[2])+'</p></div></div>').join("");
    }
    return {fields,checklist:result,review_status:result.some(x=>x[0]==="atencao")?"atencao":"pendente"};
  }
  function labelRender(){
    const p=q("#panel");if(!p||!labelAllowed())return;
    if(typeof window.VITRA_LABEL_SMART?.mount!=="function"){
      p.innerHTML='<section class="va-error" role="alert">O leitor de etiquetas não foi carregado. Atualize a página para tentar novamente.</section>';return;
    }
    const owner=me;
    window.VITRA_LABEL_SMART.mount({
      canAccess:()=>sameAccount(owner,me)&&labelAllowed(),
      isOffline:()=>offlineMode||!navigator.onLine,
      isMaster:()=>!offlineMode&&navigator.onLine&&me?.role==="master",
      canAction:key=>window.VITRA_ACTION_ALLOWED?.(key)===true,
      api:(action,payload)=>{if(!sameAccount(owner,me))throw Error("Conta alterada.");return labelApi(action,payload)},stamp,
      back:()=>{if(typeof window.showHome==="function")window.showHome();}
    });
    return;
    p.innerHTML='<section class="vl-module" aria-label="Verificação de etiquetas">' +
      '<div class="vl-header"><div><span class="vl-kicker">CONTROLE DE QUALIDADE <span>TESTE ADMIN</span></span><h2>Verificação de etiquetas</h2><p>Fotografe a etiqueta, confira a leitura e complete os dados que faltam.</p></div><button class="vl-back" type="button" id="vl-back">Voltar ao painel</button></div>'+
      '<div class="vl-layout"><div class="vl-column">' +
      '<section class="vl-card"><div class="vl-section-head"><span>01 / Fotografia</span><h3>Capture a etiqueta</h3><p>Posicione-a inteira, com boa iluminação e sem reflexos.</p></div>'+
      '<div class="vl-viewbox"><div id="vl-photo-empty"><span class="vl-camera-symbol">▧</span><strong>Nenhuma imagem selecionada</strong><small>Abra a câmera ou envie uma foto</small></div><video id="vl-live" autoplay muted playsinline hidden></video><img id="vl-photo" alt="Foto da etiqueta para conferência" hidden></div>'+
      '<div class="vl-photo-actions"><button type="button" class="vl-primary" id="vl-start">Abrir câmera</button><button type="button" class="vl-primary" id="vl-shot" hidden>Capturar foto</button><label class="vl-file-label">Tirar foto ou escolher arquivo<input id="vl-file" type="file" accept="image/jpeg,image/png,image/webp" capture="environment"></label><button type="button" class="vl-ghost" id="vl-read">Ler texto da etiqueta</button></div>'+
      '<p class="vl-hint">A leitura é feita no aparelho quando disponível. O resultado não substitui a conferência da etiqueta e do modelo comercial.</p></section>'+
      '<section class="vl-card"><div class="vl-section-head"><span>02 / Identificação</span><h3>Produto e destino</h3><p>Escolha o padrão que corresponde à embalagem fotografada.</p></div><div class="vl-form-grid">'+
      '<label>Cliente / marca<select id="vl-client">'+labelOption(labelClients,"Selecione o cliente")+'</select></label>'+
      '<label>Tipo de etiqueta<select id="vl-kind">'+labelOption(labelModels,"Selecione o modelo")+'</select></label>'+
      '<label>Variedade<select id="vl-variety">'+labelOption(labelVarieties,"Selecione a variedade")+'</select></label>'+
      '<label>Classificação<select id="vl-class">'+labelOption(labelClasses.map((n,i)=>[n,n]),"Selecione a classe")+'</select></label>'+
      '</div></section></div><div class="vl-column">'+
      '<section class="vl-card"><div class="vl-section-head"><span>03 / Dados</span><h3>Conferência dos campos</h3><p>Corrija o que a câmera não reconhecer. Os campos são editáveis.</p></div><div class="vl-form-grid">'+
      labelFieldNames.map(([key,name])=>'<label>'+safe(name)+'<input type="text" id="vl-f-'+safe(key)+'" autocomplete="off" placeholder="Não identificado"></label>').join("")+
      '</div><details class="vl-ocr-details"><summary>Texto bruto reconhecido da foto</summary><textarea id="vl-ocr-text" rows="4" placeholder="Texto reconhecido pela câmera (editável)"></textarea></details></section>'+
      '<section class="vl-card"><div class="vl-section-head vl-section-result"><div><span>04 / Resultado</span><h3>Itens para conferir</h3></div><small id="vl-count">Selecione os dados</small></div><div id="vl-checks" class="vl-checks"></div>'+
      '<label class="vl-notes-label">Observações do responsável<textarea id="vl-notes" rows="3" placeholder="Registre ajustes, dúvidas ou itens que deverão ser corrigidos na etiqueta."></textarea></label>'+
      '<label class="vl-confirm"><input id="vl-confirm" type="checkbox"> Eu conferi os dados, o modelo aprovado e a foto. Salvar como registro de conferência, não como aprovação automática.</label>'+
      '<button type="button" id="vl-save" class="vl-primary vl-save">Salvar conferência</button></section></div></div>'+
      '<div id="vl-message" class="vl-notice" hidden></div>'+
      '<section class="vl-card vl-history"><div class="vl-section-head"><span>HISTÓRICO</span><h3>Últimas verificações</h3></div><div id="vl-history">Carregando histórico…</div></section></section>';
    q("#vl-back").addEventListener("click",()=>{stopLabelCamera();revokeLabelPhoto();if(typeof window.showHome==="function")window.showHome();});
    q("#vl-file").addEventListener("change",e=>{if(e.target.files?.[0])chooseLabelPhoto(e.target.files[0]);});
    q("#vl-start").addEventListener("click",labelStartCamera);q("#vl-shot").addEventListener("click",labelCapture);
    q("#vl-read").addEventListener("click",labelRead);
    q("#vl-ocr-text").addEventListener("input",e=>{labelLastText=e.target.value;labelCheck();});
    p.querySelectorAll(".vl-form-grid input,.vl-form-grid select").forEach(el=>el.addEventListener("input",labelCheck));
    q("#vl-save").addEventListener("click",labelSave);
    labelCheck();labelHistory();
  }
  const labelLocal=()=>offlineMode||!navigator.onLine;
  const labelAllowed=()=>labelGrant(me)&&(labelLocal()?sameAccount(me,offlineProfile())&&labelGrant(offlineProfile()):!!session?.access_token);
  const labelKey=()=>{const g=offlineGrant();return sameAccount(me,g?.profile)&&labelGrant(g.profile)&&labelGrant(me)?g.labelKey:null;};
  const labelCachedActions=new Set(["patterns","references","notebook_references","history","detail"]);
  let labelWarm=null,labelWarmAt=0,labelWarmKey=null;
  async function labelStore(mode,fn){
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open("vitra-label-offline-v1",1);r.onupgradeneeded=()=>r.result.createObjectStore("reads");r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    try{return await new Promise((resolve,reject)=>{const tx=db.transaction("reads",mode);tx.onabort=()=>reject(tx.error||Error("Cache indisponível"));const req=fn(tx.objectStore("reads"));tx.oncomplete=()=>resolve(req?.result);});}finally{db.close();}
  }
  const labelCrypto=k=>crypto.subtle.importKey("raw",Uint8Array.from(atob(k),c=>c.charCodeAt(0)),"AES-GCM",false,["encrypt","decrypt"]);
  const labelSlot=async(key,action,payload)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key)))).map(x=>x.toString(16).padStart(2,"0")).join("")+":"+action+(action==="detail"?":"+String(payload?.id||""):"");
  async function labelCached(key,action,payload){
    if(!key||!labelCachedActions.has(action))throw Error("Esta operação precisa de conexão.");
    const slot=await labelSlot(key,action,payload);const row=await labelStore("readonly",st=>st.get(slot));
    if(!row)throw Error("Ainda não há uma cópia local desta informação.");
    const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:row.iv},await labelCrypto(key),row.cipher);
    const {at,data}=JSON.parse(new TextDecoder().decode(bytes));
    if(Date.now()-at<0||Date.now()-at>=OFFLINE_TTL||key!==labelKey()||!labelAllowed())throw Error("Cópia local indisponível.");
    return {...data,offline:true,saved_at:at};
  }
  async function labelKeep(key,action,payload,data){
    if(!key||!labelCachedActions.has(action)||(action==="detail"?!data?.review:!Array.isArray(data?.rows)))return;
    const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},await labelCrypto(key),new TextEncoder().encode(JSON.stringify({at:Date.now(),data})));
    if(key!==labelKey()||!labelAllowed())return;
    const slot=await labelSlot(key,action,payload);await labelStore("readwrite",st=>{if(key!==labelKey())throw Error("Conta alterada");return st.put({iv,cipher},slot);});
  }
  async function prepareLabels(){
    const key=labelKey();
    if(!key||labelLocal()||!labelAllowed()||labelWarm||(key===labelWarmKey&&Date.now()-labelWarmAt<300000))return;
    const owner=me;labelWarmKey=key;labelWarmAt=Date.now();
    labelWarm=Promise.allSettled(["patterns","references","notebook_references","history"].map(action=>labelApi(action))).finally(()=>{labelWarm=null;});
    await labelWarm;
    if(sameAccount(owner,me)&&labelKey()!==key)labelWarmAt=0;
  }
  async function labelApi(action,payload={}){
    if(!labelAllowed())throw Error("Acesso restrito");
    const key=labelKey(),owner=me,read=labelCachedActions.has(action);
    if(labelLocal())return labelCached(key,action,payload);
    const isUpload=action==="save";
    if((isUpload&&!window.VITRA_ACTION_ALLOWED?.("label_save"))||(["hide","restore","archived"].includes(action)&&!window.VITRA_ACTION_ALLOWED?.("label_archive")))throw Error("Sem permissão para executar esta ação.");
    try{
      await freshSession();if(!sameAccount(owner,me)||!labelAllowed()||labelLocal())throw serviceError("Conecte-se novamente.",503);
      const response=await timedFetch(settings.url+"/functions/v1/vitra-etiquetas",{
        method:"POST",headers:{apikey:settings.publishableKey,Authorization:"Bearer "+session.access_token,...(!isUpload?{"Content-Type":"application/json"}:{})},
        body:isUpload?payload:JSON.stringify({action,...payload}),cache:"no-store"
      });
      const data=await response.json().catch(()=>null);
      if(!response.ok||!data||data.ok===false)throw serviceError(data?.message||"Não foi possível processar a conferência.",response.ok?503:response.status);
      if(!sameAccount(owner,me)||!labelAllowed())throw Error("Conta alterada.");
      if(read)await labelKeep(key,action,payload,data).catch(()=>{});
      if(!sameAccount(owner,me)||!labelAllowed())throw Error("Conta alterada.");
      return data;
    }catch(e){
      if(read&&(e.status===401||e.status===403)&&sameAccount(owner,me)){
        const g=offlineGrant();if(g&&sameAccount(g.profile,owner)){delete g.labelKey;if(g.profile.role!=="master")g.profile.module_access.labels=false;try{localStorage.setItem(OFFLINE_KEY,JSON.stringify(g))}catch{forgetOffline()}}
      }
      if(read&&temporaryFailure(e)&&sameAccount(owner,me)&&labelAllowed())return labelCached(key,action,payload);
      throw e;
    }
  }
  async function labelHistory(){
    try{
      const rows=(await labelApi("history")).rows||[];
      if(!q("#vl-history"))return;
      q("#vl-history").innerHTML=rows.length?rows.map(r=>
        '<div class="vl-history-row"><div><strong>'+safe(labelClients.find(c=>c[0]===r.client)?.[1]||r.client)+'</strong>'+
        '<span>'+safe(labelVarieties.find(c=>c[0]===r.variety)?.[1]||r.variety)+' · '+safe(labelModels.find(c=>c[0]===r.label_kind)?.[1]||r.label_kind)+'</span></div>'+
        '<div><small>'+safe(stamp(r.created_at))+'</small><em>'+safe(r.review_status==="atencao"?"Divergência":r.review_status==="conferido"?"Conferido":"Pendente")+'</em></div></div>'
      ).join(""):'<p class="vl-empty">Nenhuma conferência salva até agora.</p>';
    }catch(e){if(q("#vl-history"))q("#vl-history").textContent="Não foi possível carregar o histórico.";}
  }
  async function labelSave(){
    if(!window.VITRA_ACTION_ALLOWED?.("label_save"))return;
    const client=labelSelected("vl-client"),kind=labelSelected("vl-kind"),variety=labelSelected("vl-variety"),klass=labelSelected("vl-class");
    if(!client||!kind||!variety||!klass){labelNotice("Selecione cliente, tipo de etiqueta, variedade e classificação.",true);return;}
    if(!q("#vl-confirm")?.checked){labelNotice("Confirme a conferência manual antes de registrar.",true);return;}
    const checked=labelCheck(),form=new FormData();
    const payload={client,variety,label_kind:kind,label_class:klass,packaging:labelModels.find(x=>x[0]===kind)?.[2]||"",
      review_status:checked.review_status,detected_text:q("#vl-ocr-text")?.value||"",fields:checked.fields,
      checklist:checked.checklist,notes:q("#vl-notes")?.value||""};
    form.set("action","save");form.set("payload",JSON.stringify(payload));
    if(labelPhotoFile)form.set("photo",labelPhotoFile,labelPhotoFile.name);
    const btn=q("#vl-save");btn.disabled=true;labelNotice("Salvando a conferência no histórico…");
    try{await labelApi("save",form);labelNotice("Conferência registrada no histórico. Nenhum relatório de estoque foi modificado.");q("#vl-confirm").checked=false;await labelHistory();}
    catch(e){labelNotice(e.message||"Falha ao salvar a conferência.",true);}
    finally{if(btn.isConnected)btn.disabled=false;}
  }
  async function openLabelReview(){
    if(!labelAllowed())return;
    const requestId=++labelRequestId;
    q(".va-account")?.removeAttribute("open");
    if(typeof window.markMain==="function")window.markMain("labels");
    q("#panel").innerHTML='<div class="vl-loading">Verificando acesso ao módulo de etiquetas…</div>';
    if(labelLocal()){labelRender();return;}
    try{
      const info=await call("me");
      if(info.profile?.enabled!==true||(info.profile.role!=="master"&&info.profile.module_access?.labels!==true))throw Error("Sem permissão para verificar etiquetas.");
      await labelApi("history");
      if(requestId!==labelRequestId||!labelAllowed())return;
      labelRender();
      if(window.innerWidth<=900)q(".vitra-main")?.scrollIntoView({block:"start"});
    }catch(e){if(requestId===labelRequestId)q("#panel").innerHTML='<div class="va-error" role="alert">'+safe(e.message||"Acesso não autorizado")+'</div>';}
  }

  async function openManagement() {
    if (offlineMode || !navigator.onLine || me?.role !== "master") return;
    const requestId = ++managementRequestId;
    q(".va-account")?.removeAttribute("open");
    if (typeof window.markMain === "function") window.markMain("access");
    const panel = q("#panel");
    if (panel) panel.innerHTML = '<section class="va-management"><div class="va-loading" role="status">Carregando acessos…</div></section>';
    if (window.innerWidth <= 900) q(".vitra-main")?.scrollIntoView({ block: "start" });
    try {
      const listing = await call("list");
      const users = listing.users || [];
      const logs = (await call("logs")).logs || [];
      if (requestId !== managementRequestId || !q(".vitra-shell.va-admin-view")) return;
      userRows = users;
      actionCatalog = Array.isArray(listing.action_catalog)?listing.action_catalog:[];moduleCatalog=Array.isArray(listing.module_catalog)?listing.module_catalog:[];
      logRows = logs;
    } catch (e) {
      if (requestId === managementRequestId && q(".vitra-shell.va-admin-view") && panel)
        panel.innerHTML = '<div class="va-error" role="alert">' + safe(errorMessage(e)) + '</div>';
      return;
    }
    renderManagement();
  }
  function renderManagement() {
    if (me?.role !== "master" || !q(".vitra-shell.va-admin-view")) return;
    const active = userRows.filter(x => x.enabled).length;
    const recent = logRows.filter(x => x.event === "login").length;
    const selected=q(".va-management")?.dataset.activeTab||"users";
    const expanded=new Set([...document.querySelectorAll(".va-person-more[open]")].map(x=>x.dataset.userId));
    const icon=(name)=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+({users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',add:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M18 8v6M15 11h6"/>',account:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',history:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',view:'<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',edit:'<path d="m15 5 4 4M4 20l5-1L20 8a2.8 2.8 0 0 0-4-4L5 15l-1 5Z"/>',arrow:'<path d="m12 19-7-7 7-7M5 12h14"/>'}[name]||"")+'</svg>';
    const initials=name=>String(name||"").trim().split(/\s+/).slice(0,2).map(x=>x.charAt(0).toUpperCase()).join("");
    const action=(u,k,label,glyph)=>'<button type="button" class="va-action" data-va-action="'+k+'" data-id="'+safe(u.id)+'">'+(glyph?icon(glyph):"")+'<span>'+label+'</span></button>';
    const rows = userRows.map(u=>{
      const master=u.role==="master",name=u.display_name||u.username;
      return '<article class="va-person '+(master?'is-master-card':'')+'" aria-label="'+safe(name)+'"><div class="va-person-head"><span class="va-avatar" aria-hidden="true">'+safe(initials(name))+'</span><div class="va-person-name"><strong>'+safe(name)+'</strong><small>@'+safe(u.username)+'</small></div><span class="va-person-status '+(master?'is-master':u.enabled?'is-active':'is-blocked')+'">'+(master?'Titular':u.enabled?'Ativo':'Bloqueado')+'</span></div>'+
        '<div class="va-person-meta">'+(master?'Conta principal':'Último acesso: '+safe(stamp(u.last_login_at)))+'</div>'+
        (master?'':'<div class="va-person-permissions">'+action(u,"permissions","Permissões","view")+'</div>'+
        '<details class="va-person-more" data-user-id="'+safe(u.id)+'" '+(expanded.has(String(u.id))?'open':'')+'><summary>Mais ações <span aria-hidden="true">⌄</span></summary><div class="va-person-tools">'+action(u,"edit","Editar")+action(u,"password","Senha")+action(u,"toggle",u.enabled?"Bloquear":"Ativar")+action(u,"remove","Excluir")+'</div></details>')+
        '</article>';
    }).join("");
    const logs = logRows.map(x => '<tr><td>' + safe(stamp(x.occurred_at)) +
      '</td><td><strong>' + safe(x.username) + '</strong></td><td>' +
      safe(({login:"Entrou no VITRA",logout:"Saiu",create_user:"Usuário criado",
        update_user:"Acesso alterado",reset_password:"Senha redefinida",
        block_user:"Acesso bloqueado",unblock_user:"Acesso reativado",delete_user:"Acesso excluído",recovery_code_created:"Código de recuperação gerado",recovery_password_reset:"Senha recuperada",module_permissions:"Permissões de visualização alteradas",action_permissions:"Permissões de edição alteradas"}[x.event] || x.event)) +
      '</td></tr>').join("");
    const tabs=[["users","Usuários","users"],["create","Nova conta","add"],["account","Minha conta","account"],["history","Histórico","history"]];
    const tab=(id,content)=>'<div class="va-tab-panel" id="va-tab-'+id+'" role="tabpanel" aria-labelledby="va-tabbtn-'+id+'" '+(selected===id?'':'hidden')+'>'+content+'</div>';
    const account=
      '<section class="va-panel"><div class="va-panel-head"><h3>Minha conta</h3></div>' +
      '<form class="va-admin-form" id="va-self-form">' +
      '<label>Seu nome<input name="display_name" maxlength="80" required value="' + safe(me.display_name) + '"></label>' +
      '<label>Seu usuário<input name="username" pattern="[A-Za-z0-9._-]{3,32}" maxlength="32" required value="' + safe(me.username) + '"></label>' +
      '<label>Senha atual<input name="current_password" type="password" autocomplete="current-password" required></label>' +
      '<label>Nova senha (opcional)<input name="new_password" minlength="10" maxlength="128" type="password" autocomplete="new-password" placeholder="Mantenha vazio para não alterar"></label>' +
      '<div class="va-full"><button type="submit" class="va-primary">Salvar minha conta</button></div></form>' +
      '<p class="va-subtle">Mudanças da sua conta exigem a senha atual. Alterar a senha encerrará esta sessão.</p></section>' +
      '<div class="va-recovery-highlight"><div class="va-recovery-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9 2 2-2 2 1 1-3 3-2-2-3 3"/></svg></div>' +
      '<div class="va-recovery-content"><strong>Código de recuperação</strong>' +
      '<p>Gere e guarde um código para recuperar seu acesso se esquecer a senha.</p></div>' +
      '<button type="button" id="va-generate-recovery" class="va-recovery-create">Gerar código <span aria-hidden="true">→</span></button></div>';
    const create=
      '<section class="va-panel"><div class="va-panel-head"><h3>Novo colaborador</h3></div>' +
      '<form class="va-admin-form" id="va-create-form">' +
      '<label>Nome da pessoa<input name="display_name" maxlength="80" required placeholder="Nome para identificação"></label>' +
      '<label>Nome de usuário<input name="username" minlength="3" maxlength="32" required pattern="[A-Za-z0-9._-]+" autocomplete="off" placeholder="ex.: equipe.cq"></label>' +
      '<label class="va-full">Senha inicial<input name="password" minlength="10" maxlength="128" type="password" required autocomplete="new-password" placeholder="Ao menos 10 caracteres"></label>' +
      '<div class="va-full"><button class="va-primary" type="submit">Criar usuário</button></div></form>' +
      '<p class="va-subtle">As senhas não são exibidas depois de cadastradas. Você poderá redefini-las quando necessário.</p></section>';
    const history=
      '<section class="va-panel"><div class="va-panel-head"><h3>Histórico de acessos</h3><span class="va-subtle">Últimos 100 eventos</span></div>' +
      '<div class="va-table-wrap"><table class="va-table"><thead><tr><th>Data / hora</th><th>Conta</th><th>Atividade</th></tr></thead><tbody>' +
      (logs || '<tr><td colspan="3" class="va-empty">Nenhum evento registrado.</td></tr>') +
      '</tbody></table></div></section>';
    q("#panel").innerHTML = '<section class="va-management va-access-dashboard" data-active-tab="'+safe(selected)+'">'+
      '<header class="va-heading"><div><span class="va-access-eyebrow">ADMINISTRAÇÃO</span><h2>Gestão de acessos</h2><p>Controle de contas e permissões.</p></div><button class="va-admin-back" type="button" id="va-back-home">'+icon("arrow")+'<span>Voltar</span></button></header>'+
      '<div class="va-stats"><div class="va-stat"><small>Contas</small><strong>'+userRows.length+'</strong></div><div class="va-stat"><small>Ativas</small><strong>'+active+'</strong></div><div class="va-stat"><small>Entradas</small><strong>'+recent+'</strong></div></div>'+
      '<div id="va-notice" hidden></div>'+
      '<nav class="va-access-tabs" role="tablist" aria-label="Gestão de acessos">'+tabs.map(([id,label,glyph])=>'<button type="button" role="tab" id="va-tabbtn-'+id+'" data-va-tab="'+id+'" aria-controls="va-tab-'+id+'" aria-selected="'+String(selected===id)+'" tabindex="'+(selected===id?0:-1)+'">'+icon(glyph)+'<span>'+label+'</span></button>').join("")+'</nav>'+
      tab("users",'<section class="va-users"><div class="va-users-title"><div><h3>Usuários autorizados</h3><p>Gerencie o que cada pessoa pode ver e fazer.</p></div><span>'+userRows.length+'</span></div><div class="va-people">'+(rows||'<p class="va-empty">Nenhuma conta cadastrada.</p>')+'</div></section>')+
      tab("create",create)+tab("account",account)+tab("history",history)+'</section>';
    const dashboard=q(".va-access-dashboard");
    function chooseTab(id,focus=false){
      if(!tabs.some(x=>x[0]===id))return;
      dashboard.dataset.activeTab=id;
      dashboard.querySelectorAll('[data-va-tab]').forEach(btn=>{const on=btn.dataset.vaTab===id;btn.setAttribute("aria-selected",String(on));btn.tabIndex=on?0:-1;if(on&&focus)btn.focus()});
      dashboard.querySelectorAll(".va-tab-panel").forEach(panel=>panel.hidden=panel.id!=="va-tab-"+id);
    }
    dashboard.querySelectorAll('[data-va-tab]').forEach(btn=>{
      btn.addEventListener("click",()=>chooseTab(btn.dataset.vaTab));
      btn.addEventListener("keydown",e=>{
        if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
        e.preventDefault();const i=tabs.findIndex(x=>x[0]===btn.dataset.vaTab),n=e.key==="Home"?0:e.key==="End"?tabs.length-1:(i+(e.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;chooseTab(tabs[n][0],true);
      });
    });
    q("#va-back-home")?.addEventListener("click", () => { if (typeof window.showHome === "function") window.showHome(); window.scrollTo(0, 0); });
    q("#va-self-form").addEventListener("submit", updateMaster);
    q("#va-generate-recovery").addEventListener("click", showRecoveryGenerator);
    q("#va-create-form").addEventListener("submit", createUser);
    q("#panel").querySelectorAll("[data-va-action]").forEach(btn => btn.addEventListener("click", manageUser));
  }
  async function refreshManagement(message) {
    const listing=await call("list");
    userRows = listing.users || [];
    actionCatalog=Array.isArray(listing.action_catalog)?listing.action_catalog:[];moduleCatalog=Array.isArray(listing.module_catalog)?listing.module_catalog:[];
    logRows = (await call("logs")).logs || [];
    renderManagement();
    if (message) notify(message);
  }
  async function updateMaster(ev) {
    ev.preventDefault();
    const form=ev.currentTarget, btn=q('button[type="submit"]',form);
    const fd=new FormData(form);
    btn.disabled=true;
    try {
      const result=await call("self",{ username:fd.get("username"),
        display_name:fd.get("display_name"), current_password:fd.get("current_password"),
        new_password:fd.get("new_password")||null });
      form.reset();
      if(result.requires_relogin){ await logout(); return; }
      const resultMe=await call("me");
      me=resultMe.profile;
      unlock();
      await refreshManagement("Sua conta de administrador foi atualizada.");
    } catch(e){ notify(errorMessage(e),true); btn.disabled=false; }
  }
  async function createUser(ev) {
    ev.preventDefault();
    const form = ev.currentTarget, button = q("button[type=submit]", form);
    const fd = new FormData(form);
    button.disabled = true;
    try {
      await call("create", { display_name: fd.get("display_name"), username: fd.get("username"),
        password: fd.get("password") });
      await refreshManagement("Usuário cadastrado com sucesso.");
    } catch (e) { notify(errorMessage(e), true); button.disabled = false; }
  }

  function showRecoveryGenerator() {
    if (me?.role !== "master") return;
    closeModal();
    const holder = document.createElement("div");
    holder.id="va-management-modal";
    holder.className="va-modal-backdrop";
    holder.innerHTML='<div class="va-modal" role="dialog" aria-modal="true" aria-label="Gerar código de recuperação">' +
      '<h3>Código de emergência</h3><p>Confirme sua senha atual. O novo código substituirá qualquer código de recuperação anterior.</p>' +
      '<form id="va-recovery-generate">' +
      '<label>Senha atual<input name="current_password" type="password" autocomplete="current-password" required></label>' +
      '<div id="va-recovery-generate-msg" role="alert"></div>' +
      '<div class="va-modal-buttons"><button type="button" id="va-recovery-cancel">Cancelar</button>' +
      '<button type="submit" class="va-primary" style="width:auto;min-height:40px;padding:10px 18px!important">Gerar código</button></div></form></div>';
    document.body.appendChild(holder);
    q("#va-recovery-cancel",holder).addEventListener("click",closeModal);
    q("#va-recovery-generate",holder).addEventListener("submit",async ev=>{
      ev.preventDefault();
      const form=ev.currentTarget,btn=q('button[type="submit"]',form),msg=q("#va-recovery-generate-msg");
      btn.disabled=true;
      try {
        const data=await call("recovery_generate",{current_password:new FormData(form).get("current_password")});
        if(!/^[A-F0-9]{8}(?:-[A-F0-9]{8}){7}$/.test(data.code || ""))
          throw new Error("O servidor não retornou um código válido.");
        holder.querySelector(".va-modal").innerHTML='<h3>Guarde este código</h3>' +
          '<p>Esta é a única vez em que o código será exibido. Salve-o em um gerenciador de senhas ou anote em local seguro. Ele permite recuperar sua conta e funciona apenas uma vez.</p>' +
          '<input id="va-recovery-value" readonly spellcheck="false" aria-label="Seu código de recuperação" value="' + safe(data.code) + '" style="font:600 12px ui-monospace,monospace;letter-spacing:.025em">' +
          '<p class="va-subtle">Nunca envie este código pelo chat ou compartilhe com outras pessoas.</p>' +
          '<div class="va-modal-buttons"><button type="button" id="va-copy-recovery">Copiar</button>' +
          '<button type="button" class="va-primary" style="width:auto;min-height:40px;padding:10px 18px!important" id="va-done-recovery">Já guardei</button></div>';
        q("#va-copy-recovery",holder).addEventListener("click",async()=>{
          const input=q("#va-recovery-value",holder);
          try {await navigator.clipboard.writeText(input.value);q("#va-copy-recovery",holder).textContent="Copiado"; }
          catch {input.focus();input.select();q("#va-copy-recovery",holder).textContent="Selecione e copie";}
        });
        q("#va-done-recovery",holder).addEventListener("click",()=>{
          q("#va-recovery-value",holder).value="";
          closeModal();refreshManagement("Código de emergência gerado. Guarde-o em segurança.").catch(()=>{});
        });
      } catch(e) {
        msg.className="va-error";msg.textContent=errorMessage(e);btn.disabled=false;
      }
    });
    q('input[name="current_password"]',holder)?.focus();
  }
  function closeModal() { q("#va-management-modal")?.remove(); }
  function modal(title, description, html, onSubmit) {
    closeModal();
    const holder = document.createElement("div");
    holder.id = "va-management-modal";
    holder.className = "va-modal-backdrop";
    holder.innerHTML = '<div class="va-modal" role="dialog" aria-modal="true" aria-label="' + safe(title) +
      '"><h3>' + safe(title) + '</h3><p>' + safe(description) + '</p><form id="va-modal-form">' + html +
      '<div class="va-modal-buttons"><button type="button" id="va-cancel">Cancelar</button>' +
      '<button type="submit" class="va-primary" style="width:auto;min-height:40px;padding:10px 18px!important">Confirmar</button></div></form></div>';
    document.body.appendChild(holder);
    q("#va-cancel", holder).addEventListener("click", closeModal);
    holder.addEventListener("click", e => { if (e.target === holder) closeModal(); });
    q("#va-modal-form", holder).addEventListener("submit", async ev => {
      ev.preventDefault();
      const button = q('button[type="submit"]', holder);
      button.disabled = true;
      try { await onSubmit(new FormData(ev.currentTarget)); closeModal(); await refreshManagement("Alteração salva."); }
      catch (e) { button.disabled = false; const warn = document.createElement("p"); warn.className = "va-error"; warn.textContent = errorMessage(e); q("#va-modal-form", holder).prepend(warn); }
    });
    q("input", holder)?.focus();
  }
  // Gestão granular: um colaborador, um bloco de cada vez, salvamento atômico.
  const vaRequiredModules=["field","harvest","paused","finished","reception","titulation","stock","labels"];
  const vaLegacyView=new Set(["field","harvest","paused","finished","reception","titulation","stock"]);
  const vaPermissionKey=x=>typeof x==="string"&&/^[a-z][a-z0-9_]{1,63}$/.test(x);
  const vaViewAllowed=(current,key)=>vaLegacyView.has(key)?current[key]!==false:current[key]===true;
  const vaAreaAction=(a,key)=>Object.prototype.hasOwnProperty.call(a,"area_status_"+key)?a["area_status_"+key]===true:a.area_status===true;
  const vaModuleDetails={
    field:["Acompanhamento","Avaliações de campo e fotos da PariPassu.",[["area_status_field","Alterar situação","Iniciar colheita ou pausar uma área."]]],
    harvest:["Colheita","Acompanhe as áreas em colheita.",[["area_status_harvest","Alterar situação","Pausar ou finalizar uma colheita."]]],
    paused:["Áreas pausadas","Consulte as áreas aguardando retomada.",[["area_status_paused","Retomar colheita","Retomar uma área pausada."]]],
    finished:["Áreas finalizadas","Histórico de colheitas finalizadas.",[]],
    reception:["Recepção","Resultados da recepção vinculados à área.",[]],
    titulation:["Titulação de campo","Consulta dos resultados publicados de Brix e acidez; não é o formulário de laboratório.",[]],
    stock:["Estoque","Avaliações de câmara fria, fotos e resultados da PariPassu.",[]],
    labels:["Conferência de etiquetas","Consulta das conferências.",[["label_save","Registrar conferências","Criar novas conferências."],["label_archive","Arquivar e restaurar","Ocultar ou restaurar registros, sem exclusão."]]],
    agenda:["Calendário de poda","Programação de avaliações.",[["agenda_complete","Marcar avaliações","Concluir ou desmarcar atividades."],["agenda_copy","Copiar programação","Habilitar a ação Copiar."]]],
    reports:["Relatórios","Controle individual de cada formulário e do histórico.",[]],
    performance:["Índices de desempenho","Consulta de resultados e indicadores.",[]]
  };
  const vaReportLabels={caixas:["Degrana por caixa","Embalamento"],contentores:["Degrana por contentor","Recepção"],titulacao:["Brix e Acidez","Laboratório"]};
  function showPermissionEditor(u){
    const moduleRows=(Array.isArray(moduleCatalog)?moduleCatalog:[]).filter(x=>x&&vaPermissionKey(x.key)&&typeof x.label==="string");
    const moduleMap=new Map(moduleRows.map(x=>[x.key,x.label]));
    if(!vaRequiredModules.every(k=>moduleMap.has(k))){notify("Catálogo de permissões indisponível. Atualize os dados.",true);return;}
    const serverActions=new Set((Array.isArray(actionCatalog)?actionCatalog:[]).filter(x=>x&&vaPermissionKey(x.key)).map(x=>x.key));
    const oldModules=u.module_access||{},oldActions=u.action_access||{},oldReports=u.report_access||{};
    const moduleDraft=Object.fromEntries(moduleRows.map(x=>[x.key,vaViewAllowed(oldModules,x.key)]));
    const baselineModules={...moduleDraft},actionDraft={},baselineActions={};
    for(const [k,info] of Object.entries(vaModuleDetails))for(const [id] of info[2]){
      const available=id.startsWith("area_status_")?serverActions.has("area_status"):serverActions.has(id);if(!available)continue;
      actionDraft[id]=baselineActions[id]=id.startsWith("area_status_")?vaAreaAction(oldActions,k):oldActions[id]===true;
    }
    for(const t of vfTypeKeys)actionDraft["reports_delete_"+t]=baselineActions["reports_delete_"+t]=oldActions["reports_delete_"+t]===true;
    const reportDraft={},baselineReports={};
    for(const t of vfTypeKeys){
      const legacy=baselineModules.reports||Object.prototype.hasOwnProperty.call(oldReports,t);
      const r=legacy?vfRule({...u,enabled:true},t,true):vfNoRule();
      reportDraft[t]={...r};baselineReports[t]={...r};
    }
    let selected=moduleMap.has("reports")?"reports":moduleRows[0].key;
    const label=k=>vaModuleDetails[k]?.[0]||moduleMap.get(k)||k;
    const modulesOrder=[...["field","harvest","paused","finished","reception","titulation","stock","labels","agenda","reports","performance"].filter(k=>moduleMap.has(k)),...moduleRows.map(x=>x.key).filter(k=>!vaModuleDetails[k])];
    const state=k=>moduleDraft[k]?"Liberado":"Restrito";
    const checkbox=(name,title,desc,checked,attrs="",disabled=false)=>'<label class="va-matrix-toggle"><span><strong>'+safe(title)+'</strong>'+(desc?'<small>'+safe(desc)+'</small>':"")+'</span><input type="checkbox" name="'+safe(name)+'" '+attrs+' '+(checked?"checked":"")+' '+(disabled?"disabled":"")+' aria-label="'+safe(title)+'"></label>';
    const summary=()=>{const nm=Object.values(moduleDraft).filter(Boolean).length,nr=moduleDraft.reports?vfTypeKeys.filter(t=>reportDraft[t].view).length:0;return '<span><b>'+nm+'</b> '+(nm===1?'bloco disponível':'blocos disponíveis')+'</span><span><b>'+nr+'</b> '+(nr===1?'tipo de relatório':'tipos de relatório')+'</span>';};
    const moduleButtons=()=>modulesOrder.map(k=>'<button type="button" class="va-matrix-module" data-access-module="'+safe(k)+'" aria-pressed="'+(selected===k)+'"><span><strong>'+safe(label(k))+'</strong><small class="'+(moduleDraft[k]?"is-on":"")+'">'+state(k)+'</small></span><i aria-hidden="true">›</i></button>').join("");
    const reportCard=t=>{
      const r=reportDraft[t],off=!moduleDraft.reports,inactive=off||!r.view,names=vaReportLabels[t];
      return '<section class="va-matrix-report"><header><div><small>'+safe(names[1])+'</small><h4>'+safe(names[0])+'</h4></div><span class="va-matrix-badge '+(!inactive?"is-on":"")+'">'+(!inactive?"Liberado":"Restrito")+'</span></header><div class="va-matrix-options">'+
        checkbox(t+"_view","Visualizar","Abrir o histórico deste tipo.",r.view,'data-report="'+t+'" data-rule="view"',off)+
        checkbox(t+"_create","Criar","Registrar uma nova avaliação.",r.create,'data-report="'+t+'" data-rule="create"',inactive)+
        '<label class="va-matrix-edit"><span><strong>Editar</strong><small>Quais avaliações a pessoa poderá alterar?</small></span><select data-report="'+t+'" data-rule="edit" aria-label="Editar '+safe(names[0])+'" '+(inactive?"disabled":"")+'>'+[["none","Nenhum relatório"],["own","Apenas os próprios"],["all","Todos os relatórios"]].map(([v,l])=>'<option value="'+v+'" '+(r.edit===v?"selected":"")+'>'+l+'</option>').join("")+'</select></label>'+
        checkbox(t+"_download",t==="titulacao"?"Baixar PDF e imagem":"Baixar PDF","Gerar e salvar o arquivo.",r.download,'data-report="'+t+'" data-rule="download"',inactive)+
        (t==="titulacao"?"":checkbox(t+"_share","Copiar para WhatsApp","Copiar o texto do relatório.",r.share,'data-report="'+t+'" data-rule="share"',inactive))+'<div class="va-matrix-delete-rule">'+checkbox(t+"_delete","Excluir relatórios","Permite retirar avaliações deste tipo do histórico de todos.",actionDraft["reports_delete_"+t],'data-module-action="reports_delete_'+t+'"',inactive)+'</div></div></section>';
    };
    const panel=()=>{
      const detail=vaModuleDetails[selected]||[label(selected),"Consulta do módulo.",[]],k=selected,actions=detail[2].filter(([id])=>id in actionDraft);
      return '<div class="va-matrix-panel-head"><span class="va-matrix-overline">BLOCO SELECIONADO</span><h3>'+safe(label(k))+'</h3><p>'+safe(detail[1])+'</p></div>'+
        '<section class="va-matrix-view">'+checkbox("matrix_"+k,k==="reports"?"Mostrar bloco Relatórios":"Visualizar bloco","Disponível na tela principal desta pessoa.",moduleDraft[k],'data-module-view="'+safe(k)+'"')+'</section>'+
        (k==="reports"?'<div class="va-matrix-section-label">PERMISSÕES POR FORMULÁRIO</div><div class="va-matrix-report-list">'+vfTypeKeys.map(reportCard).join("")+'</div><div class="va-matrix-owner-note"><b>Exclusão de relatórios</b><span>Exclusivo do titular, salvo autorização expressa acima. Exclusões exigem internet e confirmação.</span></div>':
         actions.length?'<div class="va-matrix-section-label">AÇÕES DO BLOCO</div><div class="va-matrix-options va-matrix-module-actions">'+actions.map(([id,l,d])=>checkbox(id,l,d,actionDraft[id],'data-module-action="'+safe(id)+'"',!moduleDraft[k])).join("")+'</div>':
         '<p class="va-matrix-readonly">Consulta de informações. As atualizações são feitas na origem, sem edição neste bloco.</p>');
    };
    const display=u.display_name||u.username;
    modal("Permissões de acesso","Defina o que cada pessoa pode visualizar e fazer.",
      '<div class="va-matrix-profile"><span class="va-matrix-avatar" aria-hidden="true">'+safe(display.trim().slice(0,1).toUpperCase())+'</span><div><strong>'+safe(display)+'</strong><small>@'+safe(u.username)+'</small></div></div><div class="va-matrix-summary" aria-live="polite">'+summary()+'</div>'+
      '<div class="va-matrix-layout"><aside class="va-matrix-nav"><div class="va-matrix-section-label">BLOCOS</div><div data-matrix-nav>'+moduleButtons()+'</div></aside><label class="va-matrix-mobile"><span>Escolher bloco</span><select data-matrix-select aria-label="Escolher bloco">'+modulesOrder.map(k=>'<option value="'+safe(k)+'" '+(k===selected?"selected":"")+'>'+safe(label(k))+' · '+state(k)+'</option>').join("")+'</select></label><div class="va-matrix-panel" data-matrix-panel>'+panel()+'</div></div>',
      async()=>{
        const moduleDiff=Object.fromEntries(Object.entries(moduleDraft).filter(([k,v])=>v!==baselineModules[k]));
        const actionDiff=Object.fromEntries(Object.entries(actionDraft).filter(([k,v])=>v!==baselineActions[k]));
        const reportDiff=Object.fromEntries(Object.entries(reportDraft).filter(([k,v])=>(!baselineModules.reports&&moduleDraft.reports)||JSON.stringify(v)!==JSON.stringify(baselineReports[k])));
        if(!Object.keys(moduleDiff).length&&!Object.keys(actionDiff).length&&!Object.keys(reportDiff).length)return;
        await call("permissions_v2",{id:u.id,expected:{modules:oldModules,actions:oldActions,reports:oldReports},modules:moduleDiff,actions:actionDiff,reports:reportDiff});
      });
    const holder=q("#va-management-modal");holder?.classList.add("va-permissions-dialog","va-access-matrix-dialog");
    const form=q("#va-modal-form",holder),submit=q('button[type="submit"]',form);
    submit.textContent="Salvar permissões";const scroll=document.createElement("div");scroll.className="va-matrix-scroll";const footer=q(".va-modal-buttons",form);while(form.firstChild&&form.firstChild!==footer)scroll.appendChild(form.firstChild);form.insertBefore(scroll,footer);
    const repaint=(focus=null)=>{
      q("[data-matrix-panel]",holder).innerHTML=panel();q("[data-matrix-nav]",holder).innerHTML=moduleButtons();q(".va-matrix-summary",holder).innerHTML=summary();
      q("[data-matrix-select]",holder).innerHTML=modulesOrder.map(k=>'<option value="'+safe(k)+'" '+(k===selected?"selected":"")+'>'+safe(label(k))+' · '+state(k)+'</option>').join("");
      if(focus)q(focus,holder)?.focus({preventScroll:true});
    };
    form.addEventListener("click",ev=>{const b=ev.target.closest("[data-access-module]");if(!b||!moduleMap.has(b.dataset.accessModule))return;selected=b.dataset.accessModule;repaint('[data-access-module="'+selected+'"]');});
    form.addEventListener("change",ev=>{
      const t=ev.target;
      if(t.hasAttribute("data-matrix-select")){selected=t.value;repaint("[data-matrix-select]");return;}
      if(t.dataset.moduleView){moduleDraft[t.dataset.moduleView]=t.checked;if(t.dataset.moduleView==="reports"&&!t.checked)for(const k of vfTypeKeys)actionDraft["reports_delete_"+k]=false;repaint('[data-module-view="'+selected+'"]');return;}
      if(t.dataset.moduleAction){actionDraft[t.dataset.moduleAction]=t.checked;return;}
      if(t.dataset.report&&t.dataset.rule){const key=t.dataset.report,rule=t.dataset.rule;if(!reportDraft[key])return;reportDraft[key][rule]=rule==="edit"?t.value:t.checked;if(rule==="view"&&!t.checked)actionDraft["reports_delete_"+key]=false;repaint('[data-report="'+key+'"][data-rule="'+rule+'"]');}
    });
  }
  function manageUser(ev) {
    const btn = ev.currentTarget, action = btn.dataset.vaAction;
    const u = userRows.find(x => String(x.id) === btn.dataset.id);
    if (!u || u.role === "master") return;
    if (action === "permissions") {
      showPermissionEditor(u);
    } else if (action === "edit") {
      modal("Editar acesso", "Altere o nome e o usuário deste colaborador.",
        '<label>Nome completo<input name="display_name" maxlength="80" required value="' + safe(u.display_name || "") + '"></label>' +
        '<label>Usuário<input name="username" minlength="3" maxlength="32" pattern="[A-Za-z0-9._-]+" required value="' + safe(u.username) + '"></label>',
        f => call("update", { id:u.id, username:f.get("username"),display_name:f.get("display_name") }));
    } else if (action === "password") {
      modal("Redefinir senha", "A senha atual não será exibida. Defina uma nova senha de pelo menos 10 caracteres.",
        '<label>Nova senha<input name="password" type="password" autocomplete="new-password" minlength="10" maxlength="128" required></label>',
        f => call("password", { id:u.id, password:f.get("password") }));
    } else if (action === "toggle") {
      modal(u.enabled ? "Bloquear acesso" : "Reativar acesso",
        "Conta: @" + u.username + ". A alteração será aplicada no servidor.",
        '<p>Deseja confirmar esta alteração?</p>',
        () => call("toggle", { id:u.id, enabled:!u.enabled }));
    } else if (action === "remove") {
      modal("Excluir acesso", "A conta @" + u.username + " perderá o acesso. O histórico de entradas será preservado.",
        '<label>Digite EXCLUIR para confirmar<input name="confirm" autocomplete="off" required></label>',
        f => { if (f.get("confirm") !== "EXCLUIR") throw new Error("Confirmação incorreta."); return call("remove", { id:u.id }); });
    }
  }
  function restoreAccess() {
    session = credentials();
    if(session)remember(); // Migra uma sessão válida da versão anterior.
    if (!READY) { loginPage(configError); return; }
    // A consulta previamente autorizada não depende da sessão temporária nem da rede.
    // Somente uma confirmação online reativa operações administrativas.
    if (enterOffline()) {
      if (navigator.onLine && session?.access_token) checkSession();
      return;
    }
    if (!navigator.onLine) {
      loginPage("Primeiro acesso ou autorização expirada. Conecte-se à internet.");
      return;
    }
    if (!session?.access_token) { loginPage(); return; }
    loginPage("", true);
    call("me").then(info => {
      if (!info.profile?.username || info.profile.enabled!==true) throw new Error("Acesso encerrado");
      me = info.profile; offlineMode=false; saveOffline(me); unlock();
    }).catch(err => { if(temporaryFailure(err)&&enterOffline())return;lockLocal("Entre novamente."); });
  }
  // Disparar depois dos demais scripts defer, inclusive a restauração de movimentações.
  if(document.readyState==="complete") restoreAccess();
  else if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",restoreAccess,{once:true});
  else { let started=false; const start=()=>{if(!started){started=true;restoreAccess()}}; document.addEventListener("DOMContentLoaded",start,{once:true}); setTimeout(start,0); }
  window.addEventListener("offline",()=>{
    if(me&&!offlineMode){if(!enterOffline())lockLocal("Conecte-se para renovar o acesso.");}
    else if(offlineMode&&offlineProfile()&&!working)unlock();
  });
  window.addEventListener("storage",event=>{
    if(event.key===OFFLINE_KEY&&me&&!working){
      const other=offlineProfile();
      if(!sameAccount(me,other)||grantFor(me)&&!grantFor(other)||perfGrant(me)&&!perfGrant(other)||vfGrant(me)&&(!vfGrant(other)||["reports_write","reports_export","reports_restore","reports_titulation"].some(k=>vfAction(k,me)&&!vfAction(k,other)))||JSON.stringify(me.module_access||{})!==JSON.stringify(other?.module_access||{})||JSON.stringify(me.report_access||{})!==JSON.stringify(other?.report_access||{})){
        // Fechar esta visualização sem apagar a autorização verificada em outra aba.
        generation++;lastList=null;listPending=null;me=null;session=null;offlineMode=false;
        try{sessionStorage.removeItem(KEY)}catch{}
        window.dispatchEvent(new Event("vitra:logout"));removeManagement();window.showHome?.();loginPage("A sessão mudou. Entre novamente.");
        return;
      }
    }
    if(event.key===PERSISTENT_KEY&&!event.newValue&&session){lockLocal("A conta foi desconectada neste dispositivo.");}
  });
  window.addEventListener("online",()=>{if(offlineMode||session)checkSession();});
  document.addEventListener("click", event => {
    const menu = q(".va-account");
    if (menu?.open && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") q(".va-account")?.removeAttribute("open");
  });
  setInterval(() => { if ((session||offlineMode) && !document.hidden) checkSession(); }, 15000);
  window.addEventListener("focus",()=>{if(session||offlineMode)checkSession()});
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkSession(); });
})();