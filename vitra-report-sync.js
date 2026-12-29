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
 function create({account,request,canRead,canWrite,canResults,onChange,storage=persistence(),legacy=()=>[]}){
  if(!account)throw Error("Conta não identificada");
  let active=true,loaded=false,batching=false,running=null,tail=Promise.resolve(),projection=[],error="",lastSync=null,items=new Map(),retired=new Set();
  const key=id=>account+":"+id;
  const publish=()=>{if(active)onChange?.()};
  const allowed=type=>active&&canRead(type);
  const valid=r=>r&&uuid.test(r.id)&&typeof r.type==="string"&&r.payload&&Number.isInteger(r.revision)&&r.revision>=1;
  const put=async record=>{if(retired.has(record.id))throw Error("Avaliação de teste retirada.");if(!active)throw Error("Sessão alterada");const v={...clone(record),account,key:key(record.id)};await storage.put(v);if(!active)throw Error("Sessão alterada");items.set(v.id,v);if(!batching)publish();return v};
  const del=async id=>{await storage.remove(key(id));items.delete(id);};
  async function retire(ids){for(const id of ids){if(!uuid.test(String(id)))continue;retired.add(id);const current=items.get(id);if(!current||current.type==="titulacao")await del(id);}if(retired.size)await storage.put({id:"retired",key:key("retired"),account,ids:[...retired]});}
  async function load(){
   if(loaded)return;
   const records=await storage.all(account);
   if(!active)return;
   for(const row of records){if(row.id==="retired"&&row.account===account)for(const id of row.ids||[])if(uuid.test(String(id)))retired.add(id);}
   for(const row of records){if(row.id==="projection"){projection=[];}else if(row.id==="retired")continue;else if(row.id&&row.account===account){if(retired.has(row.id)&&row.type==="titulacao")await del(row.id);else items.set(row.id,row);}}
   loaded=true;publish();
  }
  function serial(fn){const next=tail.then(fn);tail=next.catch(()=>{});return next;}
  async function saveLocal(type,payload,expectedRevision){
   if(!allowed(type)||!canWrite(type))throw Error("Sem permissão para registrar este relatório.");
   const id=await idFor(account,String(payload.id||crypto.randomUUID()));
   if(retired.has(id))throw Error("Avaliação de teste retirada. Inicie uma nova avaliação.");
   const current=items.get(id);
   if(current?.conflict)throw Error("Existe uma revisão mais recente na nuvem. Reveja a avaliação antes de continuar.");
   if(expectedRevision!=null&&current&&current.revision!==expectedRevision)throw Error("A avaliação foi atualizada em outro dispositivo.");
   const copy=clone(payload);copy.id=id;
   const v={id,type,payload:copy,revision:current?.revision||0,created_at:current?.created_at||new Date().toISOString(),updated_at:new Date().toISOString(),pending:true,baseRevision:current?.pending?current.baseRevision:current?.revision||0,legacyHash:current?.legacyHash||null};
   return put(v);
  }
  async function importLegacy(){
   for(const old of legacy()){
    if(!old?.id||!old.d||!old.report)continue;
    const type=old.report.contentor?"contentores":"caixas";
    if(!allowed(type)||!canWrite(type))continue;
    const id=await idFor(account,String(old.id)),current=items.get(id);
    // Historic records are imported once; an existing cloud revision always wins.
    if(current)continue;
    const copy=clone(old);copy.id=id;copy.legacyId=String(old.id);
    await put({id,type,payload:copy,revision:0,baseRevision:0,created_at:new Date(old.at).toISOString(),updated_at:new Date(old.updatedAt||old.at).toISOString(),pending:true,legacyHash:stable(copy)});
   }
  }
  async function allPages(action){
   let offset=0,pages=0;const rows=[];
   do{
    if(!active)throw Error("Sessão alterada.");
    const result=await request({action,offset,limit:50});
    if(!Array.isArray(result.reports))throw Error("Dados do histórico inválidos.");
    if(action==="list"&&Array.isArray(result.retired_ids))await retire(result.retired_ids);
    rows.push(...result.reports);const next=result.next_offset;
    if(next==null)break;if(!Number.isInteger(next)||next<=offset||++pages>10000)throw Error("Paginação inválida.");
    offset=next;
   }while(true);return rows;
  }
  async function wire(){
   await load();
   if(!active||!navigator.onLine)return;
   error="";batching=true;
   try{
    if(allowed("caixas")||allowed("titulacao")){
     // Remote snapshot first. Import only records not already in the authoritative store.
     const listed=await allPages("list");
     if(!active)return;
     for(const remote of listed.filter(valid)){
      if(!allowed(remote.type)||retired.has(remote.id))continue;
      const old=items.get(remote.id);
      if(!old?.pending){
       if(old&&old.revision===remote.revision&&old.updated_at===remote.updated_at)continue;
       await put({...remote,pending:false,baseRevision:remote.revision});
      }else if(remote.revision!==old.baseRevision){
       if(stable(remote.payload)===stable(old.payload))await put({...remote,pending:false,baseRevision:remote.revision});
       // Local payload may differ only in normalized formatting. Server resolves retries and conflicts atomically.
      }
     }
     await importLegacy();
     for(const value of [...items.values()]){
      if(!active)return;
      if(!value.pending||value.conflict||value.rejected||!allowed(value.type)||!canWrite(value.type))continue;
      try{
       const saved=await request({action:"save",id:value.id,type:value.type,payload:value.payload,expected_revision:value.baseRevision});
       if(!valid(saved.report))throw Error("Servidor não confirmou a avaliação.");
       await put({...saved.report,pending:false,baseRevision:saved.report.revision});
      }catch(e){
       if(e.status===410&&e.retired_id===value.id&&value.type==="titulacao"){await retire([value.id]);continue}
       if(e.status===409){await put({...value,conflict:true,remote:e.current||null});continue}
       if(e.status===400||e.status===403||e.status===422){await put({...value,rejected:true,lastError:String(e.message||"Registro não aceito.")});continue}
       throw e;
      }
     }
    }
    if(active&&canResults()){
     const res=[]; // Publicação automática suspensa durante a homologação.
     projection=clone(res);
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
   await serial(async()=>{await load();const local=await saveLocal(type,payload,expectedRevision);payload={...payload,id:local.id};});
   if(navigator.onLine)await sync();
   const item=items.get(payload.id);
   if(!item)throw Error("Avaliação de teste retirada. Inicie uma nova avaliação.");
   if(item?.conflict)throw Object.assign(Error("Outro dispositivo atualizou a avaliação. Sua versão local foi preservada; abra o histórico."),{status:409,current:item.remote});
   if(item?.rejected)throw Error(item.lastError||"Servidor não aceitou o relatório. O registro local foi preservado.");
   return {record:clone(item.payload),synced:!item.pending,message:item.pending?"Salvo neste aparelho. Sincronização pendente.":type==="titulacao"?"Salvo na nuvem · em homologação, sem publicação no acompanhamento.":"Salvo na nuvem e atualizado no Vitra."};
  }
  function list(type){return [...items.values()].filter(v=>allowed(v.type)&&(!type||v.type===type)).sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at))).map(clone)}
  async function useRemote(id){return serial(async()=>{const old=items.get(id);if(!old?.conflict||!old.remote||!allowed(old.type))throw Error("Revisão remota indisponível."); // Preserve local copy separately; never discard it.
   const archive={...old,id:crypto.randomUUID(),type:old.type,pending:false,conflict:true,remote:null,localArchive:true};await put(archive);return put({...old.remote,baseRevision:old.remote.revision,pending:false});});}
  return {load:()=>serial(load),sync,save,list,useRemote,projected:()=>active&&canResults()?clone(projection):[],status:()=>({loaded,error,lastSync,pending:[...items.values()].filter(v=>allowed(v.type)&&v.pending).length,conflicts:[...items.values()].filter(v=>allowed(v.type)&&v.conflict).length}),dispose(){active=false;items.clear();projection=[];}};
 }
 globalThis.VitraReportSync=Object.freeze({create,idFor});
})();
