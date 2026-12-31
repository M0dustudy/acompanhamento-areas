// Dedicated VITRA report API. Deploy verify_jwt=true; getUser additionally validates the live session.
import {createClient} from "npm:@supabase/supabase-js@2.119.0";
import {UUID,canonicalType,normalizeTitulacao,titulationProjection,normalizeDegrana} from "./report-core.ts";
const URL=Deno.env.get("SUPABASE_URL")||"";
const SECRET=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const ORIGIN=Deno.env.get("VITRA_ALLOWED_ORIGIN")||"https://m0dustudy.github.io";
const db=createClient(URL,SECRET,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
const HEADERS={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"content-type, apikey, authorization","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8"};
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:HEADERS});
const fail=(message,status=400)=>response({ok:false,message},status);
const TYPE=/^[a-z][a-z0-9_-]{0,63}$/;
const FIELDS="id,type,payload,revision,created_at,updated_at,created_by,updated_by";
// History attribution comes exclusively from the original authenticated creator.
// Never send account identifiers, login names or email addresses to report readers.
function evaluatorDisplayName(value){
  if(typeof value!=='string')return null;
  const name=value.trim().replace(/\s+/g,' ');
  if(!name||name.length>80||/[\u0000-\u001f@]/.test(name)||UUID.test(name))return null;
  const normalized=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(normalized==='erica')return 'Érica';
  if(['lili','lidia'].includes(normalized))return 'Lídia';
  if(['wanda','vanda','wanderley'].includes(normalized))return 'Wanderley';
  if(normalized==='carlos')return 'Carlos';
  if(normalized==='geise')return 'Geise';
  return name;
}
async function historyRecords(records,actor){
  const ids=[...new Set(records.map(r=>r?.created_by).filter(x=>typeof x==='string'&&UUID.test(x)))];
  const names=new Map();
  if(ids.length){
    const lookup=await db.from('vitra_access_users').select('id,display_name').in('id',ids);
    if(lookup.error)throw Error('Identificação do avaliador indisponível');
    for(const u of lookup.data||[])names.set(u.id,evaluatorDisplayName(u.display_name));
  }
  return records.map(r=>{
    if(!r)return r;
    const {id,type,payload,revision,created_at,updated_at}=r;
    return {id,type,payload,revision,created_at,updated_at,evaluator_name:names.get(r.created_by)||null,is_mine:typeof actor==='string'&&r.created_by===actor};
  });
}
async function historyRecord(r,actor){return (await historyRecords([r],actor))[0];}

Deno.serve(async(req)=>{
 try{
  if(req.method==='OPTIONS')return new Response(null,{headers:HEADERS,status:204});
  if(req.method!=='POST')return fail("Método inválido.",405);
  const token=/^Bearer (.+)$/i.exec(req.headers.get("authorization")||"")?.[1];
  if(!token)return fail("Sessão inválida.",401);
  const {data,error}=await db.auth.getUser(token);
  if(error||!data?.user?.id)return fail("Sessão inválida.",401);
  const raw=await req.text();
  if(raw.length>600000)return fail("Relatório excede o limite de tamanho.",413);
  let p;try{p=JSON.parse(raw);}catch{return fail("Formato inválido.");}
  if(!p||typeof p!=='object'||Array.isArray(p))return fail("Formato inválido.");
  const action=p.action;
  const op=action==='list'?'view':action==='save'?'write':action==='retire'?'owner':action==='titulation_results'?'titulation_results':action==='publication_status'?'titulation_raw':null;
  if(!op)return fail("Operação inválida.");
  const permitted=await db.rpc("vitra_report_permitted",{p_actor:data.user.id,p_operation:op});
  if(permitted.error)throw Error("Permissão indisponível");
  if(permitted.data!==true)return fail("Sem autorização.",403);
  if(action==='publication_status'){
    const state=await db.rpc('vitra_titulation_publication_status',{p_actor:data.user.id});
    if(state.error)throw Error('Publicação indisponível');
    if(!state.data)return fail('Sem autorização.',403);
    return response({ok:true,...state.data});
  }
  if(action==='titulation_results'){
    const offset=p.offset??0,requested=p.limit??200;
    if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(requested)||requested<1||requested>200)return fail('Paginação inválida.');
    if(p.area!=null&&(typeof p.area!=='string'||!p.area.trim()||p.area.length>40))return fail('Área inválida.');
    const result=await db.rpc('vitra_titulation_publication_results',{p_actor:data.user.id,p_offset:offset,p_limit:requested+1,p_area:p.area?.trim().toUpperCase()||null});
    if(result.error)throw Error('Publicação indisponível');
    if(!result.data)return fail('Sem autorização.',403);
    const records=result.data.reports||[];
    return response({ok:true,publication_enabled:result.data.enabled,publication_epoch:result.data.epoch,reports:records.slice(0,requested).filter(r=>r.payload?.origin!=='external').map(r=>({...titulationProjection(r),publication:true,created_at:r.created_at})),next_offset:records.length>requested?offset+requested:null});
  }
  if(action==='retire'){
    const id=p.id,type=canonicalType(p.type);
    if(typeof id!=='string'||!UUID.test(id)||p.confirm_id!==id||typeof type!=='string'||!TYPE.test(type)||type.startsWith('retired_')||!Number.isInteger(p.expected_revision)||p.expected_revision<0)return fail('Confirmação ou revisão inválida.');
    const result=await db.rpc('vitra_retire_report',{p_actor:data.user.id,p_id:id,p_type:type,p_expected_revision:p.expected_revision});
    if(result.error)throw Error('Falha ao excluir.');
    const out=result.data;
    if(out.status==='ok')return response({ok:true,retired_id:id,retired_at:out.retired_at||null});
    if(out.status==='conflict')return response({ok:false,message:'Outra revisão foi salva. Abra a versão atual e confirme novamente.',current_revision:out.current_revision},409);
    return fail('Não foi possível excluir.',out.status==='forbidden'?403:out.status==='missing'?404:400);
  }
  if(action==='save'){
    const id=p.id,type=canonicalType(p.type);
    if(typeof type==='string'&&type.startsWith('retired_'))return fail('Tipo reservado.',403);
    if(typeof id!=='string'||!UUID.test(id)||typeof type!=='string'||!TYPE.test(type)||!Number.isInteger(p.expected_revision)||p.expected_revision<0||!p.payload||typeof p.payload!=='object'||Array.isArray(p.payload))return fail("Dados inválidos.");
    if(type==='titulacao'){
      const permittedRaw=await db.rpc('vitra_report_permitted',{p_actor:data.user.id,p_operation:'titulation_raw'});
      if(permittedRaw.error)throw Error('Permissão indisponível');
      if(permittedRaw.data!==true)return fail('Sem autorização.',403);
      const retired=await db.from('vitra_reports').select('id').eq('id',id).eq('type','retired_titulacao').maybeSingle();
      if(retired.error)throw Error('Histórico indisponível');
      if(retired.data)return response({ok:false,message:'Avaliação de teste retirada definitivamente do histórico ativo.',retired_id:id},410);
    }
    if(!['caixas','contentores','titulacao'].includes(type)){
      const owner=await db.rpc('vitra_report_permitted',{p_actor:data.user.id,p_operation:'owner'});
      if(owner.error)throw Error('Permissão indisponível');
      if(owner.data!==true)return fail('Sem autorização.',403);
    }
    const typeRule=await db.rpc('vitra_report_type_rule',{p_actor:data.user.id,p_type:type});
    if(typeRule.error)throw Error('Permissão indisponível');
    if(typeRule.data?.view!==true)return fail('Sem autorização.',403);
    // Return 410 before payload normalization for a matching authorized tombstone.
    const tomb=await db.from('vitra_report_retirements').select('id').eq('id',id).eq('original_type',type).maybeSingle();
    if(tomb.error)throw Error('Histórico indisponível');
    if(tomb.data)return response({ok:false,message:'Avaliação excluída do histórico ativo.',retired_id:id},410);
    let payload=p.payload;
    try{if(type==='titulacao')payload=normalizeTitulacao(payload,id); else if(['caixas','contentores'].includes(type))payload=normalizeDegrana(payload,id,type);}catch(e){return fail(e.message);}
    const params={p_actor:data.user.id,p_id:id,p_type:type,p_payload:payload,p_expected_revision:p.expected_revision};
    const epoch=typeof p.publication_epoch==='string'&&UUID.test(p.publication_epoch)?p.publication_epoch:null;
    const result=type==='titulacao'?await db.rpc("vitra_save_report_publication",{...params,p_epoch:epoch}):await db.rpc("vitra_save_report",params);
    if(result.error)throw Error("Falha ao salvar");
    const out=result.data;
    if(out.status==='ok')return response({ok:true,report:await historyRecord(out.report,data.user.id),publication_status:out.publication_status,published:out.published===true});
    if(out.status==='retired')return response({ok:false,message:'Avaliação retirada do histórico ativo.',retired_id:id},410);
    if(out.status==='immutable_identity')return fail('Uma avaliação publicada não pode mudar de área, ciclo, produtor, variedade ou data. Crie uma nova avaliação.',422);
    if(out.status==='conflict')return response({ok:false,message:"Relatório alterado em outro dispositivo. Atualize a revisão antes de editar.",current:await historyRecord(out.current,data.user.id)},409);
    return fail("Não foi possível salvar.",out.status==='forbidden'?403:out.status==='missing'?404:400);
  }
  const type=action==='titulation_results'?'titulacao':canonicalType(p.type);
  if(typeof type==='string'&&type.startsWith('retired_'))return fail('Tipo reservado.',403);
  if(type!=null&&(typeof type!=='string'||!TYPE.test(type)))return fail("Tipo inválido.");
  let rawAllowed=true,ownerAllowed=true,visibleTypes=['caixas','contentores','titulacao'];
  if(action==='list'){
    const raw=await db.rpc("vitra_report_permitted",{p_actor:data.user.id,p_operation:'titulation_raw'});
    if(raw.error)throw Error("Permissão indisponível");
    rawAllowed=raw.data===true;
    const owner=await db.rpc('vitra_report_permitted',{p_actor:data.user.id,p_operation:'owner'});
    if(owner.error)throw Error('Permissão indisponível');
    ownerAllowed=owner.data===true;
    if(!ownerAllowed){
      const results=await Promise.all(visibleTypes.map(async t=>({t,rule:await db.rpc('vitra_report_type_rule',{p_actor:data.user.id,p_type:t})})));
      if(results.some(x=>x.rule.error))throw Error('Permissão indisponível');
      visibleTypes=results.filter(x=>x.rule.data?.view===true).map(x=>x.t);
      if(type&&!visibleTypes.includes(type))return fail('Sem autorização.',403);
      if(!visibleTypes.length)return response({ok:true,reports:[],next_offset:null,retired_ids:[]});
    }
    if(type==='titulacao'&&!rawAllowed)return fail("Sem autorização.",403);
  }
  const offset=p.offset??0;
  if(!Number.isSafeInteger(offset)||offset<0)return fail("Paginação inválida.");
  const requested=p.limit??200;
  if(!Number.isSafeInteger(requested)||requested<1||requested>200)return fail("Limite inválido.");
  let query=db.from("vitra_reports").select(FIELDS).order("updated_at",{ascending:false}).order("id",{ascending:false});
  query=query.neq('type','retired_titulacao').neq('type','retired_report');
  if(type)query=query.eq("type",type);
  if(action==='list'&&!ownerAllowed)query=query.in('type',visibleTypes);
  if(action==='titulation_results'&&p.area!=null){
    if(typeof p.area!=='string'||!p.area.trim()||p.area.length>40)return fail("Área inválida.");
    query=query.eq("payload->>area",p.area.trim().toUpperCase());
  }
  const listed=await query.range(offset,offset+requested);
  if(listed.error)throw Error("Histórico indisponível");
  const records=listed.data||[];
  // Retired IDs (without payloads or actors) authorize clients to purge exactly these cached records/outbox entries.
  const retired_ids=[];
  if(action==='list'){
    for(let start=0;;start+=200){
      let tombstones=db.from('vitra_report_retirements').select('id').order('id',{ascending:true});
      if(type)tombstones=tombstones.eq('original_type',type);
      if(!ownerAllowed)tombstones=tombstones.in('original_type',visibleTypes);
      const result=await tombstones.range(start,start+199);
      if(result.error)throw Error('Histórico indisponível');
      const items=result.data||[];
      retired_ids.push(...items.map(x=>x.id));
      if(items.length<200)break;
    }
  }
  if(action==='list'&&rawAllowed&&(!type||type==='titulacao')){
    for(let start=0;;start+=200){
      const retired=await db.from('vitra_reports').select('id').eq('type','retired_titulacao').order('id',{ascending:true}).range(start,start+199);
      if(retired.error)throw Error('Histórico indisponível');
      const items=retired.data||[];
      retired_ids.push(...items.map(x=>x.id));
      if(items.length<200)break;
    }
  }
  return response({ok:true,reports:await historyRecords(records.slice(0,requested),data.user.id),next_offset:records.length>requested?offset+requested:null,retired_ids});
 }catch(e){console.error("VITRA reports:",String(e?.message||e));return fail("Não foi possível concluir a operação.",503);}
});


