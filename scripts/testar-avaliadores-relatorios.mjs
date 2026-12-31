import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import '../vitra-report-sync.js';

const names=[['Erica','Érica'],['  Érica  ','Érica'],['Lili','Lídia'],['Lidia','Lídia'],['Vanda','Wanderley'],['Wanda','Wanderley'],['Wanderley','Wanderley'],['Carlos','Carlos'],['Geise','Geise'],['Ana Maria de Souza','Ana Maria de Souza'],[undefined,null],['',null],['login@example.com',null],['00000000-0000-4000-8000-000000000001',null]];
for(const [input,expected] of names)assert.equal(VitraReportSync.evaluatorDisplayName(input),expected);

// Exercise the actual server handler with a service database double. No network or real accounts.
const creator='00000000-0000-4000-8000-000000000001',editor='00000000-0000-4000-8000-000000000002',unknown='00000000-0000-4000-8000-000000000003';
const id='00000000-0000-4000-8000-000000000a01',missing='00000000-0000-4000-8000-000000000a02',degrana='00000000-0000-4000-8000-000000000a03';
const initial={id,type:'titulacao',payload:{groups:[],area:'104A'},revision:1,created_at:'2026-12-31T12:00:00Z',updated_at:'2026-12-31T12:00:00Z',created_by:creator,updated_by:editor};
const records=[initial,{...initial,id:missing,type:'contentores',created_by:unknown},{...initial,id:degrana,type:'caixas',created_by:editor}];
let current=structuredClone(initial),permit=true,conflict=false,lookupIds=[];
const mockDB={
 auth:{getUser:async()=>({data:{user:{id:editor}}})},
 rpc:async(name,params)=>{
  if(name==='vitra_report_permitted')return {data:permit};
  if(name==='vitra_save_report_publication'){
   if(conflict)return {data:{status:'conflict',current}};
   current={...current,payload:params.p_payload,revision:current.revision+1,updated_by:editor};
   return {data:{status:'ok',report:current,published:true,publication_status:'published'}};
  }
  if(name==='vitra_titulation_publication_results')return {data:{reports:[initial],enabled:true,epoch:'epoch'}};
  throw Error('Unexpected RPC '+name);
 },
 from(table){
  if(table==='vitra_access_users')return {select(fields){assert.equal(fields,'id,display_name');return {in(field,ids){assert.equal(field,'id');lookupIds.push(...ids);return Promise.resolve({data:[{id:creator,display_name:'Lili'},{id:editor,display_name:'Vanda'}].filter(x=>ids.includes(x.id))});}}}};
  if(table==='vitra_reports'||table==='vitra_report_retirements'){
   const q={select:()=>q,order:()=>q,eq:()=>q,neq:()=>q,in:()=>q,maybeSingle:async()=>({data:null}),range:async()=>({data:table==='vitra_reports'?records:[]})};
   // Tombstone listing explicitly selects only id.
   q.select=fields=>{q.fields=fields;return q};q.range=async()=>({data:table==='vitra_reports'&&q.fields!=='id'?records:[]});
   return q;
  }
  throw Error(table);
 }
};
const edgeSrc=readFileSync(new URL('../tools/vitra-agenda/reports-edge.ts',import.meta.url),'utf8');
const env={SUPABASE_URL:'http://localhost',SUPABASE_SECRET_KEYS:'{}'};
let handle;
const vmCtx={createClient:()=>mockDB,Deno:{env:{get:name=>env[name]},serve:fn=>{handle=fn}},UUID:/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,canonicalType:v=>v,normalizeTitulacao:(p,id)=>({id,groups:p.groups,area:p.area}),normalizeDegrana:p=>p,titulationProjection:r=>({id:r.id,area:r.payload.area}),Response,console};
vm.createContext(vmCtx);
vm.runInContext(edgeSrc.replace(/^import .*;$/gm,''),vmCtx);
for(const [input,expected] of names)assert.equal(vmCtx.evaluatorDisplayName(input),expected);
const req=(p,token='valid')=>handle({method:'POST',headers:new Headers({authorization:'Bearer '+token}),text:async()=>JSON.stringify(p)});
const list=await(await req({action:'list'})).json();
assert.equal(list.ok,true);assert.deepEqual(list.reports.map(x=>x.evaluator_name),['Lídia',null,'Wanderley']);
assert.deepEqual(list.reports[0].payload,initial.payload);
assert.deepEqual(new Set(lookupIds),new Set([creator,editor,unknown]));
for(const row of list.reports)assert(!('created_by' in row)&&!('updated_by' in row)&&!('username' in row));
assert(!JSON.stringify(list).includes(creator));assert(!JSON.stringify(list).includes(editor));
lookupIds.length=0;permit=false;
assert.equal((await req({action:'list'})).status,403);assert.equal(lookupIds.length,0);
permit=true;lookupIds.length=0;
const projected=await(await req({action:'titulation_results'})).json();assert.equal(projected.reports[0].area,'104A');assert.equal(lookupIds.length,0);assert(!('evaluator_name' in projected.reports[0]));
const edited=await(await req({action:'save',type:'titulacao',id,expected_revision:1,payload:{groups:[],area:'104A',evaluator_name:'fake-user'}})).json();
assert.equal(edited.report.evaluator_name,'Lídia');assert.equal(edited.report.revision,2);assert(!('evaluator_name' in edited.report.payload));assert(!('created_by' in edited.report));
conflict=true;const response=await req({action:'save',type:'titulacao',id,expected_revision:1,payload:{groups:[],area:'104A'}});
assert.equal(response.status,409);assert.equal((await response.json()).current.evaluator_name,'Lídia');

// Exercise offline queue, metadata-only migration and creator attribution on edits.
Object.defineProperty(globalThis.navigator,'onLine',{value:true,writable:true,configurable:true});
const cache=new Map();
const storage={all:async a=>[...cache.values()].filter(v=>v.account===a),put:async v=>cache.set(v.key,structuredClone(v)),remove:async k=>cache.delete(k)};
let remote={...initial};
delete remote.created_by;delete remote.updated_by;
let onlineActor='Érica',requests=[];
const api=async p=>{
 requests.push(p);
 if(p.action==='list')return {reports:[structuredClone(remote)],next_offset:null,retired_ids:[]};
 if(p.action==='publication_status')return {enabled:false};
 if(p.action==='titulation_results')return {reports:[]};
 if(p.action==='save'){
  const existing=p.id===remote.id?remote:null;
  return {report:{id:p.id,type:p.type,payload:p.payload,revision:(existing?.revision||0)+1,evaluator_name:existing?.evaluator_name||onlineActor,created_at:existing?.created_at||'2026-12-31T12:00:00Z',updated_at:'2026-12-31T12:01:00Z'}};
 }
 throw Error(p.action);
};
const make=(account,local)=>VitraReportSync.create({account,request:api,canRead:()=>true,canWrite:()=>true,canResults:()=>false,storage,localEvaluator:()=>local});
let a=make('owner-A','Carlos');await a.sync();
assert.equal(a.list()[0].evaluator_name,undefined);
// Revision unchanged: a cache pre-dating the feature still receives new metadata.
remote.evaluator_name='Érica';await a.sync();assert.equal(a.list()[0].evaluator_name,'Érica');
navigator.onLine=false;
await a.save('titulacao',{...initial.payload,id},1);assert.equal(a.list()[0].evaluator_name,'Érica');assert.equal(a.list()[0].pending,true);
a.dispose();a=make('owner-A','Carlos');await a.load();assert.equal(a.list()[0].evaluator_name,'Érica');
const b=make('owner-B','Lili');await b.load();assert.equal(b.list().length,0);
const newly=await b.save('caixas',{id:degrana,d:{lines:[]}});assert.equal(newly.synced,false);assert.equal(b.list()[0].evaluator_name,'Lídia');
navigator.onLine=true;await a.sync();assert.equal(a.list()[0].evaluator_name,'Érica');
assert.equal(requests.filter(x=>x.action==='save').at(-1).payload.evaluator_name,undefined);
onlineActor='Lídia';await b.sync();assert.equal(b.list().find(r=>r.id===degrana).evaluator_name,'Lídia');
console.log('PASS: nomes reais e aliases; autorização prévia; somente criador original, metadado não forjável; nenhuma exposição de IDs/logins; sincronização de cache antigo e offline; conflito/edição e isolamento.');
