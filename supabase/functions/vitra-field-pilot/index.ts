import {createClient} from "npm:@supabase/supabase-js@2.119.0";
import {parseField} from "./core.mjs";
const URL=Deno.env.get("SUPABASE_URL")||"";
const SECRET=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const db=createClient(URL,SECRET,{auth:{autoRefreshToken:false,persistSession:false}});
const SOURCE=Deno.env.get("VITRA_FIELD_PILOT_SOURCE")||"";
const CRON_KEY=Deno.env.get("VITRA_FIELD_PILOT_CRON_KEY")||"";
const HEADERS={"Access-Control-Allow-Origin":"https://m0dustudy.github.io","Access-Control-Allow-Headers":"content-type, apikey, authorization","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8"};
const resp=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:HEADERS});
const fail=(message,status=400)=>resp({ok:false,message},status);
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
 try{
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:HEADERS});
  if(req.method!=="POST")return fail("Método inválido.",405);
  if(CRON_KEY&&req.headers.get("x-vitra-field-cron")===CRON_KEY)return resp({ok:true,sync:await sync()});
  const token=/^Bearer (.+)$/i.exec(req.headers.get("authorization")||"")?.[1];
  if(!token)return fail("Sessão inválida.",401);
  const u=await db.auth.getUser(token);if(u.error||!u.data?.user?.id)return fail("Sessão inválida.",401);
  const profile=await db.from("vitra_access_users").select("username,role,enabled").eq("id",u.data.user.id).maybeSingle();
  if(profile.error||profile.data?.enabled!==true||profile.data.role!=="master"||profile.data.username!=="carlos.chagas")return fail("Sem autorização.",403);
  const p=await req.json();if(p.action!=="list")return fail("Operação inválida.");
  const info=await db.from("vitra_field_pilot_sync").select("last_success,source_rows,source_columns,fingerprint,last_error").eq("id",true).single();
  if(info.error||!info.data.last_success)return fail("A primeira sincronização ainda não foi concluída.",503);
  if(p.known===info.data.fingerprint)return resp({ok:true,unchanged:true,status:info.data});
  const rows=[];for(let offset=0;;offset+=100){
   const q=await db.from("vitra_field_pilot_records").select("payload,revision").order("source_id").range(offset,offset+99);
   if(q.error)throw Error("Histórico indisponível");
   rows.push(...q.data.map(({payload,revision})=>{const {answers,...summary}=payload;return {...summary,revision}}));
   if(q.data.length<100)break;
  }
  const after=await db.from("vitra_field_pilot_sync").select("fingerprint").eq("id",true).single();
  if(after.error||after.data.fingerprint!==info.data.fingerprint||rows.length!==info.data.source_rows)return fail("Histórico em atualização; tente novamente.",503);
  return resp({ok:true,rows,status:info.data});
 }catch(e){console.error("Field pilot:",String(e?.message||e));return fail("Consulta indisponível. Dados anteriores preservados.",503)}
});