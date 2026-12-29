import assert from "node:assert/strict";
import "../vitra-report-sync.js";
Object.defineProperty(globalThis.navigator,"onLine",{value:true,writable:true,configurable:true});
const db=new Map(),persisted=new Map(),requests=[],retired=new Set(),retiredOnSave=new Set();
const storage={all:async account=>[...persisted.values()].filter(x=>x.account===account),put:async x=>{persisted.set(x.key,structuredClone(x));},remove:async key=>persisted.delete(key)};
async function api(p){
 requests.push(p.action);
 if(p.action==="list")return {reports:[...db.values()],retired_ids:[...retired],next_offset:null};
 if(p.action==="titulation_results")return {reports:[],next_offset:null};
 if(p.action==="save"){
  if(retiredOnSave.has(p.id))throw Object.assign(Error("retired"),{status:410,retired_id:p.id});
  const old=db.get(p.id);
  if(old&&JSON.stringify(old.payload)===JSON.stringify(p.payload))return {report:old};
  if((old?.revision||0)!==p.expected_revision)throw Object.assign(Error("conflito"),{status:409,current:old});
  const v={id:p.id,type:p.type,payload:p.payload,revision:(old?.revision||0)+1,created_at:old?.created_at||new Date().toISOString(),updated_at:new Date().toISOString()};db.set(p.id,v);return {report:v}
 }
}
const id="abcd1234-1234-4234-8234-123456789abc";
const legacy={id,version:1,at:Date.now(),updatedAt:Date.now(),d:{lines:[1]},report:{rows:[1],contentor:false}};
const fresh=(account,old=[])=>VitraReportSync.create({account,request:api,canRead:()=>true,canWrite:()=>true,canResults:()=>true,storage,legacy:()=>old});
let a=fresh("alice",[legacy]);await a.sync();assert.equal(db.size,1);assert.equal(a.list()[0].pending,false);
a.dispose();a=fresh("alice",[legacy]);await a.sync();assert.equal(db.size,1);
const b=fresh("bob");await b.sync();assert.equal(b.list()[0].id,id);
globalThis.navigator.onLine=false;
let x=await b.save("caixas",{id:crypto.randomUUID(),version:1,d:{x:1},report:{rows:[2]}});
assert.equal(x.synced,false);const second=x.record.id;
b.dispose();const b2=fresh("bob");await b2.load();assert.equal(b2.list().find(r=>r.id===second).pending,true);
globalThis.navigator.onLine=true;await b2.sync();assert.equal(db.size,2);
await a.sync();assert.equal(a.list().length,2);
await a.save("caixas",{...legacy,d:{changes:1}},1);
globalThis.navigator.onLine=false;await b2.save("caixas",{...legacy,d:{changes:2}},1);globalThis.navigator.onLine=true;await b2.sync();
assert.equal(db.get(id).payload.d.changes,1);assert.equal(b2.list().find(r=>r.id===id).conflict,true);
assert.equal(b2.list().find(r=>r.id===id).payload.d.changes,2);

// Retire only explicitly identified laboratory tests; leave other pending or confirmed data intact.
const test1=crypto.randomUUID(),test2=crypto.randomUUID(),validLab=crypto.randomUUID();
await a.save("titulacao",{id:test1,groups:[]});
await a.save("titulacao",{id:validLab,groups:[]});
globalThis.navigator.onLine=false;await a.save("titulacao",{id:test2,groups:[]});
retired.add(test1);db.delete(test1);retiredOnSave.add(test2);
globalThis.navigator.onLine=true;await a.sync();
assert.equal(a.list().some(x=>x.id===test1||x.id===test2),false);
assert.equal(a.list().some(x=>x.id===validLab),true);
await assert.rejects(a.save("titulacao",{id:test1,groups:[]}),/retirada|excluída/);
a.dispose();a=fresh("alice",[legacy]);globalThis.navigator.onLine=false;await a.load();
assert.equal(a.list().some(x=>x.id===test1||x.id===test2),false);
assert.equal(a.list().some(x=>x.id===validLab),true);
assert.deepEqual(a.projected(),[]);
console.log("PASS: migração idempotente, conta nova, fila após reiniciar, sincronização e conflito sem perda.");
