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
