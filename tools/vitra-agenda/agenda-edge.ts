import { createClient } from "npm:@supabase/supabase-js@2.119.0";
const url=Deno.env.get("SUPABASE_URL")||"";
const secrets=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}");
const key=secrets.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
if(!url||!key)throw Error("Backend indisponível");
const db=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
const origins=new Set(["https://m0dustudy.github.io","capacitor://localhost"]);
const allowed=(req:Request)=>!req.headers.get("origin")||origins.has(req.headers.get("origin")!);
const headers=(req:Request)=>({"Access-Control-Allow-Origin":allowed(req)&&req.headers.get("origin")?req.headers.get("origin")!:"https://m0dustudy.github.io","Access-Control-Allow-Headers":"authorization,apikey,content-type","Access-Control-Allow-Methods":"POST,OPTIONS","Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8","Vary":"Origin"});
const reply=(req:Request,body:object,status=200)=>new Response(JSON.stringify(body),{status,headers:headers(req)});
const fail=(req:Request,message:string,status=400)=>reply(req,{ok:false,message},status);
const columns="id,calendar_id,area,variety,source_label,pruning_date,harvest_date,cycle_days,source_page,source_row";
const checkCols="cycle_id,stage,completed";
function localToday(){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Recife",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const m=Object.fromEntries(p.map(x=>[x.type,x.value]));return m.year+"-"+m.month+"-"+m.day;}
function monday(iso:string){const d=new Date(iso+"T00:00:00Z");d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);}
async function profile(req:Request){const token=/^Bearer ([^\s]+)$/i.exec(req.headers.get("authorization")||"")?.[1];if(!token)return null;const auth=await db.auth.getUser(token);if(auth.error||!auth.data.user)return null;const p=await db.from("vitra_access_users").select("id,role,enabled,module_access,action_access").eq("id",auth.data.user.id).maybeSingle();return p.error||p.data?.enabled!==true?null:p.data;}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:headers(req)});
 if(!allowed(req))return fail(req,"Origem não autorizada.",403);
 if(req.method!=="POST")return fail(req,"Método não permitido.",405);
 try{
  const user=await profile(req);if(!user)return fail(req,"Acesso não autorizado. Entre novamente.",401);
  const access=user.role==="master"||user.module_access?.agenda===true;
  if(!access)return fail(req,"Você não tem permissão para visualizar a agenda.",403);
  const master=user.role==="master";
  const edit=master||user.action_access?.agenda_complete===true;
  const copy=master||user.action_access?.agenda_copy===true;
  const b=await req.json().catch(()=>null);if(!b||typeof b!=="object"||Array.isArray(b))return fail(req,"Solicitação inválida.");
  if(b.action==="list"){
   const cal=await db.from("vitra_agenda_calendars").select("id,source_file,source_sha256,published_on,first_week,last_harvest,row_count,area_count").eq("active",true).maybeSingle();
   if(cal.error||!cal.data)return fail(req,"Nenhum calendário validado está disponível.",503);
   // As duas consultas paginam explicitamente; nunca truncar uma revisão.
   const cycles=[];for(let offset=0;;offset+=500){const q=await db.from("vitra_agenda_cycles").select(columns).eq("calendar_id",cal.data.id).order("id").range(offset,offset+499);if(q.error)throw Error("Consulta do calendário falhou");cycles.push(...q.data);if(q.data.length<500)break;if(offset>10000)throw Error("Limite de calendário");}
   if(cycles.length!==cal.data.area_count)throw Error("Calendário incompleto");
   const checks=[];for(let offset=0;;offset+=500){const q=await db.from("vitra_agenda_checks").select(checkCols).like("cycle_id",cal.data.id+":%").order("cycle_id").order("stage").range(offset,offset+499);if(q.error)throw Error("Consulta das conclusões falhou");checks.push(...q.data);if(q.data.length<500)break;if(offset>30000)throw Error("Limite de conclusões");}
   return reply(req,{ok:true,calendar:cal.data,cycles,checks,current_week:monday(localToday()),can_edit:edit,can_copy:copy,can_manage_copy:master});
  }
  // Lista e alteração de cópia são exclusivamente administrativas.
  if(b.action==="copy_permissions"){
   if(!master)return fail(req,"Somente o administrador pode gerenciar a cópia.",403);
   const q=await db.from("vitra_access_users").select("id,username,display_name,enabled,module_access,action_access").eq("role","member").order("display_name");
   if(q.error)throw Error("Consulta de permissões de cópia falhou");
   const users=q.data.map(u=>({id:u.id,username:u.username,name:u.display_name,enabled:u.enabled,can_view:u.enabled===true&&u.module_access?.agenda===true,can_copy:u.action_access?.agenda_copy===true}));
   return reply(req,{ok:true,users});
  }
  if(b.action==="set_copy_permission"){
   if(!master)return fail(req,"Somente o administrador pode gerenciar a cópia.",403);
   if(typeof b.user_id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b.user_id)||typeof b.allowed!=="boolean")return fail(req,"Permissão inválida.");
   const q=await db.rpc("vitra_agenda_copy_permission",{p_actor:user.id,p_target:b.user_id,p_allowed:b.allowed});
   if(q.error){if(q.error.code==="42501")return fail(req,"Sem permissão para configurar a cópia.",403);if(q.error.code==="22023")return fail(req,q.error.message,400);throw Error("Gravação da permissão falhou");}
   return reply(req,{ok:true,permission:q.data});
  }
  if(b.action==="set"){
   if(!edit)return fail(req,"Sem permissão para marcar ou desmarcar.",403);
   if(typeof b.cycle_id!=="string"||b.cycle_id.length>120||![21,14,7].includes(b.stage)||typeof b.completed!=="boolean")return fail(req,"Etapa inválida.");
   const q=await db.rpc("vitra_agenda_set",{p_actor:user.id,p_cycle_id:b.cycle_id,p_stage:b.stage,p_completed:b.completed});
   if(q.error){if(q.error.code==="42501")return fail(req,"Sem permissão para concluir avaliações.",403);if(q.error.code==="22023")return fail(req,q.error.message,400);throw Error("Gravação da agenda falhou");}
   const {cycle_id,stage,completed}=q.data;return reply(req,{ok:true,check:{cycle_id,stage,completed}});
  }
  return fail(req,"Operação inválida.");
 }catch(e){console.error("VITRA agenda:",String(e?.message||e));return fail(req,"Não foi possível sincronizar a agenda. Tente novamente.",503);}
});
