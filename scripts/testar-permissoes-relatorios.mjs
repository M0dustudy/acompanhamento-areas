import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src=fs.readFileSync('tools/vitra-agenda/access-edge.ts','utf8');
const action=src.slice(src.indexOf('  if (action === "reports_permission") {'),src.indexOf('  if (action === "logout") {'));
const code=vm.runInNewContext('(caller,payload)=>{const action="reports_permission",reportActions=new Set(["reports_write","reports_export","reports_restore","reports_titulation"]);const fail=(message,status)=>({status,message}),respond=body=>({status:200,...body});'+action+'}');
const master={role:'master',username:'carlos.chagas',module_access:{},action_access:{}};
const member={role:'member',username:'colab',module_access:{},action_access:{}};
for(const operation of ['view','reports_write','reports_export','reports_restore','reports_titulation']){
 assert.equal(code(master,{operation}).status,200);
 assert.equal(code({...master,username:'other'},{operation}).status,403);
 assert.equal(code(member,{operation}).status,403);
 assert.equal(code({...member,module_access:{reports:false},action_access:{[operation]:true}},{operation}).status,403);
 assert.equal(code({...member,module_access:{reports:true}},{operation}).status,operation==='view'?200:403);
 assert.equal(code({...member,module_access:{reports:true},action_access:{[operation]:true}},{operation}).status,operation==='reports_restore'?403:200);
}
assert.equal(code(master,{operation:'unknown'}).status,400);
// O catálogo pode conservar a chave histórica, mas o servidor deve impedir sua concessão e uso não titular.
const actions=src.slice(src.indexOf('  if (action === "actions") {'),src.indexOf('  if (action === "password") {'));
const ownerOnlyGuard=actions.match(/if\(next\.reports_restore===true\)return fail\([^;]+;/)?.[0];assert(ownerOnlyGuard,'Proteção contra conceder backup deve existir antes de atualizar o usuário');assert(actions.indexOf(ownerOnlyGuard)<actions.indexOf('const updated='));
const gate=vm.runInNewContext('(next)=>{const fail=(message,status)=>({status,message});'+ownerOnlyGuard+'return {status:200}}');
assert.equal(gate({reports_restore:true,reports_write:false}).status,403);assert.equal(gate({reports_restore:false}).status,200);assert.equal(gate({reports_write:true}).status,200);
assert.match(src,/const caller = await sessionUser\(req\);\s*if \(!caller\) return fail\(/);
assert.match(src,/if \(caller.role !== "master"\) return fail/);
assert.match(src,/module_access:\{\.\.\.target.module_access,\.\.\.next\}/);
assert.match(src,/action_access:\{\.\.\.target.action_access,\.\.\.next\}/);
console.log('PASSOU: regras servidor, titular, usuário sem concessão, visualização, ações separadas, módulo revogado, operação inválida e preservação de chaves.');
