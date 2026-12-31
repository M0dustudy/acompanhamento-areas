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
