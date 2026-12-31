import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src=fs.readFileSync('tools/vitra-agenda/access-edge.ts','utf8');
const sql=fs.readFileSync('tools/vitra-agenda/access-matrix-migration.sql','utf8');
const client=fs.readFileSync('vitra-access.js','utf8');
const rules=client.slice(client.indexOf('  const vfOwner'),client.indexOf('  const vfGrant'));
const rule=vm.runInNewContext('(p,t)=>{'+rules+';return vfRule(p,t)}');
const master={id:'00000000-0000-4000-8000-000000000001',enabled:true,role:'master',username:'carlos.chagas',module_access:{},action_access:{}};
const member={id:'00000000-0000-4000-8000-000000000002',enabled:true,role:'member',username:'colab',module_access:{reports:true},action_access:{}};
const ownId='00000000-0000-4000-8000-000000000011',foreignId='00000000-0000-4000-8000-000000000012';
const testMember={...member,report_access:{caixas:{view:true,create:true,edit:'own',download:true,share:false},contentores:{view:false,create:true,edit:'all',download:true,share:true},titulacao:{view:true,create:false,edit:'none',download:false,share:false}}};
assert.deepEqual(JSON.parse(JSON.stringify(rule(member,'caixas'))),{view:true,create:false,edit:'none',download:true,share:false});
assert.equal(rule(member,'titulacao').view,false);assert.equal(rule({...member,action_access:{reports_write:true,reports_titulation:true}},'titulacao').edit,'all');
assert.equal(rule(member,'future').view,false);assert.equal(rule(master,'future').edit,'all');
assert.equal(rule(testMember,'caixas').edit,'own');assert.equal(rule(testMember,'contentores').view,false);assert.equal(rule(testMember,'contentores').create,false);assert.equal(rule(testMember,'titulacao').download,false);
assert.equal(rule({...testMember,module_access:{reports:false}},'caixas').view,false);
const action=src.slice(src.indexOf('  if (action === "reports_permission") {'),src.indexOf('  if (action === "logout") {'));
const check=vm.runInNewContext('(async(caller,payload,db)=>{const action="reports_permission",reportActions=new Set(["reports_write","reports_export","reports_restore","reports_titulation"]);const validId=v=>typeof v==="string"&&v.length===36;const fail=(message,status)=>({status,message}),respond=body=>({status:200,...body});'+action+'})');
function mock(p){return {rpc:async(name,params)=>({data:name==='vitra_report_type_rule'?rule(p,params.p_type):p.enabled&&(p.role==='master'&&p.username==='carlos.chagas'||p.role==='member'&&p.module_access?.reports===true&&(params.p_operation==='view'||params.p_operation==='write'&&['caixas','contentores','titulacao'].some(t=>{const r=rule(p,t);return r.create||r.edit!=='none'})||params.p_operation==='titulation_raw'&&rule(p,'titulacao').view))}),from:()=>({select:()=>({eq:(_k,id)=>({maybeSingle:async()=>({data:id===ownId?{type:'caixas',created_by:p.id}:id===foreignId?{type:'caixas',created_by:master.id}:null})})})})}}
const call=(p,payload)=>check(p,payload,mock(p));
for(const [operation,report_type,report_id,status] of [
 ['view','caixas',null,200],['create','caixas',null,200],['edit','caixas',ownId,200],['edit','caixas',foreignId,403],['download','caixas',null,200],['share','caixas',null,403],['view','contentores',null,403],['create','contentores',null,403],['edit','contentores',ownId,403],['download','titulacao',null,403],['view','titulacao',null,200],['create','titulacao',null,403],['edit','caixas',null,400]]){
 assert.equal((await call(testMember,{operation,report_type,report_id})).status,status,operation+' '+report_type);
}
assert.equal((await call(master,{operation:'reports_restore'})).status,200);
assert.equal((await call(testMember,{operation:'reports_restore'})).status,403);
assert.equal((await call(testMember,{operation:'unknown'})).status,400);
assert.match(src,/const caller = await sessionUser\(req\);\s*if \(!caller\) return fail\(/);
assert.match(src,/if \(caller.role !== "master"\) return fail/);
assert.match(src,/next\.reports_restore===true/);
assert.match(src,/vitra_set_access_matrix/);
assert.match(sql,/r\.created_by,r\.payload,p_payload,p_expected_revision/);
assert.match(sql,/r->>'edit'='own' and p_creator=p_actor/);
assert.match(sql,/where id=p_id returning \* into r/);
assert.match(sql,/p_expected is distinct from jsonb_build_object/);
assert.match(sql,/revoke all on function public\.vitra_report_type_rule/);
console.log('PASS: matriz por tipo, fallback legado, titular, próprio/negar outro, criação, leitura, download, revogação, proteção SQL e operação administrativa autenticada.');
