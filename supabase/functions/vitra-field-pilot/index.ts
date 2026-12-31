import {createClient} from "npm:@supabase/supabase-js@2.119.0";
import {parseField,allowedImage} from "./core.mjs";
import {allowedModules,scopeKey,fullScope,parseOfficial,permittedRows,contentFlags} from "./scope.mjs";
const URL=Deno.env.get("SUPABASE_URL")||"";
const SECRET=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const db=createClient(URL,SECRET,{auth:{autoRefreshToken:false,persistSession:false}});
const SOURCE=Deno.env.get("VITRA_FIELD_PILOT_SOURCE")||"";
const CRON_KEY=Deno.env.get("VITRA_FIELD_PILOT_CRON_KEY")||"";
const GH="https://raw.githubusercontent.com/M0dustudy/acompanhamento-areas/main/index.html";
const ALLOWED=new Set(["https://m0dustudy.github.io","https://localhost","http://localhost","capacitor://localhost"]);
function cors(req){const origin=req.headers.get("origin")||"";return {"Access-Control-Allow-Origin":ALLOWED.has(origin)?origin:"https://m0dustudy.github.io","Access-Control-Allow-Headers":"content-type, apikey, authorization","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8"};}
const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(v)))),b=>b.toString(16).padStart(2,"0")).join("");
async function scopeCatalog(){
 const res=await fetch(GH,{headers:{"Accept":"text/html"},cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error("Catálogo indisponível.");
 const catalog=parseOfficial(await res.text()),events=[];
 for(let offset=0;offset<10000;offset+=1000){
  const q=await db.from("vitra_area_events").select("id,area,from_status,to_status").order("id",{ascending:true}).range(offset,offset+999);
  if(q.error)throw Error("Histórico operacional indisponível.");
  events.push(...(q.data||[]));if(q.data.length<1000)return {catalog,events};
 }
 throw Error("Histórico operacional incompleto.");
}
async function sync(){
 try{
  const res=await fetch(SOURCE,{redirect:"error",signal:AbortSignal.timeout(45000)});
  if(!res.ok)throw Error("Fonte indisponível.");
  const html=await res.text();if(html.length>15000000)throw Error("Fonte acima do limite.");
  const p=parseField(html);const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(p.rows)))),b=>b.toString(16).padStart(2,"0")).join("");
  const ingest=await db.rpc("vitra_field_pilot_ingest",{p_rows:p.rows,p_columns:p.columns,p_fingerprint:fingerprint});
  if(ingest.error)throw Error("Histórico incompleto ou sincronização falhou.");
  return ingest.data;
 }catch(e){await db.from("vitra_field_pilot_sync").update({last_attempt:new Date().toISOString(),last_error:String(e.message||"Falha de sincronização").slice(0,200)}).eq("id",true);throw e}
}
Deno.serve(async req=>{
 const HEADERS=cors(req),resp=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:HEADERS}),fail=(message,status=400)=>resp({ok:false,message},status);
 try{
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:HEADERS});
  if(req.method!=="POST")return fail("Método inválido.",405);
  if(CRON_KEY&&req.headers.get("x-vitra-field-cron")===CRON_KEY)return resp({ok:true,sync:await sync()});
  const token=/^Bearer (.+)$/i.exec(req.headers.get("authorization")||"")?.[1];
  if(!token)return fail("Sessão inválida.",401);
  const u=await db.auth.getUser(token);if(u.error||!u.data?.user?.id)return fail("Sessão inválida.",401);
  const profile=await db.from("vitra_access_users").select("username,role,enabled,module_access").eq("id",u.data.user.id).maybeSingle();
  const modules=allowedModules(profile.data),scope=scopeKey(modules),complete=fullScope(modules);if(profile.error||!modules.length)return fail("Sem autorização.",403);
  const scoped=complete?null:await scopeCatalog();
  const p=await req.json();
  if(p.action==="photo"){
    const url=String(p.url||"");if(!allowedImage(url))return fail("Foto inválida.");
    const match=await db.from("vitra_field_pilot_records").select("payload,revision").contains("payload",{photos:[{url}]});
    if(match.error||!match.data?.length)return fail("Foto não encontrada.",404);
    const candidates=match.data.map(({payload,revision})=>({...payload,revision})).filter(r=>(!p.recordId||r.id===String(p.recordId))&&(!p.revision||Number(r.revision)===Number(p.revision)));
    // Legacy owner request may be URI-only; scoped sessions must prove authorized report and revision.
    if((!complete&&(!p.recordId||(!Number.isSafeInteger(Number(p.revision))||Number(p.revision)<1)))||!permittedRows(candidates,modules,scoped?.catalog,scoped?.events).length)return fail("Foto não encontrada.",404);
    const res=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(30000)});
    if(!res.ok||Number(res.headers.get("content-length"))>12*1024*1024)return fail("Foto indisponível.",503);
    const bytes=new Uint8Array(await res.arrayBuffer());
    if(!bytes.length||bytes.length>12*1024*1024)return fail("Foto indisponível.",503);
    const mime=bytes[0]===255&&bytes[1]===216&&bytes[2]===255?"image/jpeg":bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71?"image/png":String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP"?"image/webp":null;
    if(!mime)return fail("Formato de foto inválido.",415);
    return new Response(bytes,{headers:{...HEADERS,"Content-Type":mime,"X-Content-Type-Options":"nosniff"}});
  }
  if(p.action!=="list")return fail("Operação inválida.");
  const info=await db.from("vitra_field_pilot_sync").select("last_success,source_rows,source_columns,fingerprint,last_error").eq("id",true).single();
  if(info.error||!info.data.last_success)return fail("A primeira sincronização ainda não foi concluída.",503);
  if(complete&&p.known===info.data.fingerprint)return resp({ok:true,unchanged:true,status:info.data,scope,complete});
  const rows=[];for(let offset=0;;offset+=100){
   const q=await db.from("vitra_field_pilot_records").select("payload,revision").order("source_id").range(offset,offset+99);
   if(q.error)throw Error("Histórico indisponível");
   rows.push(...q.data.map(({payload,revision})=>({...payload,revision})));
   if(q.data.length<100)break;
  }
  const after=await db.from("vitra_field_pilot_sync").select("fingerprint").eq("id",true).single();
  if(after.error||after.data.fingerprint!==info.data.fingerprint||rows.length!==info.data.source_rows)return fail("Histórico em atualização; tente novamente.",503);
  const visibleRaw=permittedRows(rows,modules,scoped?.catalog,scoped?.events);
  const status=complete?info.data:{...info.data,source_rows:visibleRaw.length,fingerprint:await hash([scope,info.data.fingerprint,visibleRaw.map(r=>[r.id,r.revision])])};
  if(p.known===status.fingerprint)return resp({ok:true,unchanged:true,status,scope,complete});
  const changed=visibleRaw.filter(r=>Number(r.revision)>1),baselines=new Map();
  for(let i=0;i<changed.length;i+=100){const part=changed.slice(i,i+100).map(r=>r.id);const q=await db.from("vitra_field_pilot_revisions").select("source_id,payload").eq("revision",1).in("source_id",part);if(q.error||q.data.length!==part.length)throw Error("Revisão original indisponível.");for(const v of q.data)baselines.set(v.source_id,v.payload);}
  const visible=visibleRaw.map(r=>{const {answers,...summary}=r;return {...summary,contentChanged:Number(r.revision)>1?contentFlags(r,baselines.get(r.id)):{summary:false,damage:false,comments:false}}});
  return resp({ok:true,rows:visible,status,scope,complete});
 }catch(e){console.error("Field pilot:",String(e?.message||e));return fail("Consulta indisponível. Dados anteriores preservados.",503)}
});