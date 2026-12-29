import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const owner={id:'11111111-1111-4111-8111-111111111111',username:'carlos.chagas',role:'master',enabled:true,module_access:{},action_access:{}};
const member={id:'22222222-2222-4222-8222-222222222222',username:'colaborador.teste',role:'member',enabled:true,module_access:{reports:true},action_access:{reports_restore:true,reports_write:true,reports_export:true}};
const others={id:'33333333-3333-4333-8333-333333333333',username:'outro.master',role:'master',enabled:true,module_access:{reports:true},action_access:{reports_restore:true}};
const profiles=new Map([owner,member,others].map(p=>[p.id,p]));
const tokens={owner:owner.id,member:member.id,others:others.id};
const writes=[],events=[];let handler;
function query(table){
 let filters={},updated=null;
 const obj={select(){return obj},eq(k,v){filters[k]=v;return obj},update(v){updated=v;return obj},async maybeSingle(){return{data:profiles.get(filters.id)||null,error:null}},async single(){const p=profiles.get(filters.id);if(updated&&p&&p.role===filters.role){Object.assign(p,updated);writes.push(updated);}return {data:p?{id:p.id}:null,error:null}},insert(v){events.push(v);return Promise.resolve({error:null})},then(resolve){return resolve({data:table==='vitra_action_catalog'?['reports_restore','reports_write','reports_export'].map(key=>({key})):[],error:null});}};return obj;
}
const db={auth:{getUser:async token=>tokens[token]?{data:{user:{id:tokens[token]}},error:null}:{data:{user:null},error:{}}},from:query};
const env={SUPABASE_URL:'http://fixture.local',SUPABASE_SERVICE_ROLE_KEY:'fixture-secret',SUPABASE_ANON_KEY:'fixture-public'};
const sandbox={Deno:{env:{get:k=>env[k]},serve:fn=>{handler=fn}},createClient:()=>db,Request,Response,Headers,console,crypto,TextEncoder,Date,JSON,Set,Map,Math};
let source=readFileSync('vitra-access-edge.owner-backup.ts','utf8').replace(/^import .*;$/m,'');
vm.runInNewContext(source,sandbox,{filename:'vitra-access-edge.owner-backup.ts'});
async function act(token,payload){const r=await handler(new Request('http://fixture.local',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json',origin:'https://m0dustudy.github.io'},body:JSON.stringify(payload)}));return {status:r.status,data:await r.json()};}
assert.equal((await act('owner',{action:'reports_permission',operation:'reports_restore'})).status,200);
assert.equal((await act('member',{action:'reports_permission',operation:'reports_restore'})).status,403);
assert.equal((await act('others',{action:'reports_permission',operation:'reports_restore'})).status,403);
for(const operation of ['view','reports_write','reports_export'])assert.equal((await act('member',{action:'reports_permission',operation})).status,200);
assert.equal((await act('owner',{action:'actions',id:member.id,actions:{reports_restore:true,reports_write:false}})).status,403);assert.equal(writes.length,0);assert.equal(member.action_access.reports_write,true);
assert.equal((await act('member',{action:'actions',id:member.id,actions:{reports_restore:true}})).status,403);assert.equal(writes.length,0);
assert.equal((await act('owner',{action:'actions',id:member.id,actions:{reports_restore:false}})).status,200);assert.equal(member.action_access.reports_restore,false);assert.equal(member.action_access.reports_write,true);
assert.equal((await act('owner',{action:'actions',id:member.id,actions:{reports_export:false}})).status,200);assert.equal(member.action_access.reports_export,false);assert.equal(member.action_access.reports_write,true);
console.log('PASS Edge: owner backup allowed; member with stale true and other master denied; grant true denied atomically; revoke false allowed; unrelated edit/copy/view preserved.');
