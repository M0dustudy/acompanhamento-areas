import { createClient } from "npm:@supabase/supabase-js@2.119.0";
const SUPABASE_URL=Deno.env.get("SUPABASE_URL")||"";
const sec=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}");
const SECRET=sec.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
if(!SUPABASE_URL||!SECRET)throw Error("Backend do VITRA indisponível");
const db=createClient(SUPABASE_URL,SECRET,{auth:{autoRefreshToken:false,persistSession:false}});
const GH="https://raw.githubusercontent.com/M0dustudy/acompanhamento-areas/main/index.html";
const ALLOWED=new Set(["https://m0dustudy.github.io","https://localhost","http://localhost","capacitor://localhost"]);
const columns="id,request_id,area,action,from_status,to_status,effective_date,occurred_at";
function headers(req){
 const origin=req.headers.get("origin")||"";
 return {
  "Access-Control-Allow-Origin":ALLOWED.has(origin)?origin:"https://m0dustudy.github.io",
  "Access-Control-Allow-Headers":"authorization,apikey,content-type",
  "Access-Control-Allow-Methods":"GET,POST,OPTIONS",
  "Cache-Control":"no-store",
  "Content-Type":"application/json; charset=utf-8",
  "Vary":"Origin"
 };
}
function answer(req,obj,status=200){return new Response(JSON.stringify(obj),{status,headers:headers(req)});}
function err(req,message,status=400){return answer(req,{ok:false,message},status);}
async function actor(req){
 const auth=req.headers.get("authorization")||"";
 const jwt=/^Bearer ([^\s]+)$/i.exec(auth)?.[1];
 if(!jwt)return null;
 const u=await db.auth.getUser(jwt);
 if(u.error||!u.data.user)return null;
 const p=await db.from("vitra_access_users").select("id,role,enabled,username,module_access,action_access").eq("id",u.data.user.id).maybeSingle();
 return p.error||p.data?.enabled!==true?null:p.data;
}
// Permissão exclusiva de movimentação; não concede perfil mestre.
const statusModules=["field","harvest","paused"];
function canChange(caller,moduleKey=null){
 if(caller?.enabled!==true)return false;
 if(caller.role==="master")return true;
 if(caller.role!=="member")return false;
 const action=caller.action_access||{},allowed=k=>statusModules.includes(k)&&caller.module_access?.[k]!==false&&(Object.prototype.hasOwnProperty.call(action,"area_status_"+k)?action["area_status_"+k]===true:action.area_status===true);
 return moduleKey?allowed(moduleKey):statusModules.some(allowed);
}
async function events(){
 let result=[],from=0;
 for(let i=0;i<10;i++){
  const q=await db.from("vitra_area_events").select(columns).order("id",{ascending:true}).range(from,from+999);
  if(q.error)throw Error("Falha ao consultar histórico operacional");
  result.push(...(q.data||[]));
  if((q.data||[]).length<1000)break;
  from+=1000;
 }
 return result;
}
async function official(){
 const res=await fetch(GH,{headers:{"Accept":"text/html"},cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error("Repositório oficial indisponível");
 const html=await res.text();
 const groupMatch=html.match(/const groups=(\{.*?\});/);
 const areasMatch=html.match(/const A=(\{.*?\});\n\/\/ Data original de colheita/s);
 if(!groupMatch||!areasMatch)throw Error("Estrutura atual do VITRA mudou. Nenhuma alteração gravada.");
 const groups=JSON.parse(groupMatch[1]),A=JSON.parse(areasMatch[1]);
 if(!groups||!A)throw Error("Estrutura oficial inválida");
 return {groups,A};
}
function today(){
 const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/Recife",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
 const map=Object.fromEntries(parts.filter(x=>x.type!=="literal").map(x=>[x.type,x.value]));
 return map.year+"-"+map.month+"-"+map.day;
}
function iso(s){return typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;}
function brToIso(s){return typeof s==="string"&&/^\d{2}\/\d{2}\/\d{4}$/.test(s)?s.slice(6)+"-"+s.slice(3,5)+"-"+s.slice(0,2):null;}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:headers(req)});
 try{
  if(req.method==="GET"){
   const u=new URL(req.url);
   if(u.searchParams.get("scope")!=="publish")return err(req,"Recurso inválido",404);
   const list=await events();
   // Somente dados operacionais já visíveis no site; sem identidade de usuários.
   return answer(req,{ok:true,cycle_scoped:true,events:list.map(({id,area,action,from_status,to_status,effective_date})=>({id,area,action,from_status,to_status,effective_date}))});
  }
  if(req.method!=="POST")return err(req,"Método inválido",405);
  const caller=await actor(req);
  if(!caller)return err(req,"Acesso não autorizado. Entre novamente.",401);
  const body=await req.json().catch(()=>null);
  if(!body||typeof body!=="object"||Array.isArray(body))return err(req,"Solicitação inválida");
  if(body.action==="list"){
   return answer(req,{ok:true,events:await events(),can_change:canChange(caller)});
  }
  if(body.action!=="change")return err(req,"Ação desconhecida",400);
  if(!canChange(caller))return err(req,"Você não tem permissão para alterar a situação de colheita.",403);
  const area=String(body.area||"").toUpperCase();
  const operation=String(body.operation||"");
  const requestId=String(body.request_id||"");
  const date=body.date==null?today():String(body.date);
  if(!/^\d{3}[AB]$/.test(area)||!["start","pause","resume","finish"].includes(operation)||!iso(date)||date>today()||
    date<"2020-01-01"||!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(requestId))
    return err(req,"Área, data ou identificação da solicitação inválida.");
  const before=await db.from("vitra_area_events").select(columns+",actor_id").eq("request_id",requestId).maybeSingle();
  if(before.data){
   if(before.data.actor_id===caller.id&&before.data.area===area&&before.data.action===operation&&before.data.effective_date===date)
     return answer(req,{ok:true,event:before.data,repeated:true});
   return err(req,"Solicitação já utilizada para outra operação",409);
  }
  const source=await official();
  const field=source.A[area];
  const assigned=Object.entries(source.groups).filter(([,items])=>Array.isArray(items)&&items.includes(area)).map(([k])=>k);
  if(!field||assigned.length!==1)return err(req,"Área ausente ou em duplicidade no repositório oficial.",409);
  const floor=field.cycleOpenedAfterEvent??0;
  if(!Number.isSafeInteger(floor)||floor<0)return err(req,"Marco de ciclo inválido.",409);
  if(field.formationStatus||assigned[0]==="formacao")return err(req,"Área em poda de formação, sem produção ativa.",409);
  const latest=await db.from("vitra_area_events").select(columns).eq("area",area).gt("id",floor).order("id",{ascending:false}).limit(1).maybeSingle();
  if(latest.error)throw Error("Não foi possível verificar o histórico");
  const current=latest.data?.to_status||assigned[0];
  const moduleKey={acomp:"field",colh:"harvest",pausa:"paused",fim:"finished"}[current];
  if(caller.role!=="master"&&(!moduleKey||!canChange(caller,moduleKey)))return err(req,"Você não tem permissão para alterar áreas neste módulo.",403);
  if(latest.data&&![latest.data.from_status,latest.data.to_status].includes(assigned[0]))
   return err(req,"Há divergência entre o GitHub e o histórico operacional. Nenhuma alteração foi feita.",409);
  const wanted=operation==="start"||operation==="resume"?"colh":operation==="pause"?"pausa":"fim";
  const valid=operation==="start"?current==="acomp":
    operation==="pause"?["acomp","colh"].includes(current):
    operation==="resume"?current==="pausa":current==="colh";
  // Repetição de uma movimentação já concluída não é falha nem nova gravação.
  if(current===wanted&&latest.data?.to_status===wanted){
   return answer(req,{ok:true,event:latest.data,repeated:true,already_applied:true,requested_date:date,date_differs:latest.data.effective_date!==date,message:"Área já na situação solicitada. Data original preservada."});
  }
  if(!valid)return err(req,"Situação atual: "+({acomp:"Em acompanhamento",colh:"Em colheita",pausa:"Pausada",fim:"Finalizada"}[current]||current)+". Esta movimentação não é válida para essa situação.",409);
  if(body.expected_status!=null&&body.expected_status!==current)
   return err(req,"A área está em "+({acomp:"acompanhamento",colh:"colheita",pausa:"pausa",fim:"finalizadas"}[current]||current)+". Confira as opções atuais antes de confirmar.",409);
  const originalStart=brToIso(field.harvestStartDate);
  const started=latest.data?.action==="start"?latest.data.effective_date:originalStart;
  if(["finish","pause"].includes(operation)&&started&&date<started)
   return err(req,"A data de finalização não pode ser anterior ao início da colheita.",409);
  if(operation!=="finish"&&field.finalizedDate)
   return err(req,"Esta área tem finalização registrada e requer conferência antes de reabrir.",409);
  const inserted=await db.rpc("vitra_write_area_cycle_event",{p_cycle_floor:floor,
    p_request_id:requestId,p_area:area,p_action:operation,
    p_from_status:current,p_to_status:wanted,p_effective_date:date,p_actor_id:caller.id
  });
  if(inserted.error){
   if(["23505","23514"].includes(inserted.error.code)){
    const fresh=await db.from("vitra_area_events").select(columns).eq("area",area).gt("id",floor).order("id",{ascending:false}).limit(1).maybeSingle();
    if(fresh.error)throw Error("Não foi possível confirmar o estado atual");
    if(fresh.data?.to_status===wanted)return answer(req,{ok:true,event:fresh.data,repeated:true,already_applied:true,requested_date:date,date_differs:fresh.data.effective_date!==date,message:"Área já na situação solicitada. Data original preservada."});
    if(fresh.data&&date<fresh.data.effective_date)return err(req,"Data anterior à última movimentação registrada ("+fresh.data.effective_date.split("-").reverse().join("/") +").",409);
    return err(req,"A movimentação não foi gravada. Situação atual: "+({acomp:"Em acompanhamento",colh:"Em colheita",pausa:"Pausada",fim:"Finalizada"}[fresh.data?.to_status||current]||current)+".",409);
   }
   throw Error("Não foi possível registrar a mudança; situação anterior preservada.");
  }
  return answer(req,{ok:true,event:inserted.data,published:false,message:"Movimentação confirmada no servidor. Atualização do GitHub pendente."},201);
 }catch(e){
  console.error("VITRA area operations:",String(e));
  return err(req,"Não foi possível concluir a operação. Nenhuma mudança foi confirmada.",503);
 }
});
