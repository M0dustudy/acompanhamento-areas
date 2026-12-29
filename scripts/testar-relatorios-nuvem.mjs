import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright-core';
import {normalizeTitulacao,normalizeDegrana,titulationProjection} from '../tools/vitra-agenda/report-core.ts';
const root=process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer((req,res)=>{try{const p=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p));}catch{res.writeHead(500);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:[process.env.CHROME_BIN,'/tmp/chromium','/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p)),args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const db=new Map(),errors=[];
const master={id:'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}};
const writer={id:'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',username:'laboratorio.teste',display_name:'Laboratório',role:'member',enabled:true,module_access:{reports:true,titulation:true},action_access:{reports_write:true,reports_titulation:true}};
const reader={id:'cccccccc-cccc-4ccc-cccc-cccccccccccc',username:'consulta.teste',display_name:'Consulta',role:'member',enabled:true,module_access:{reports:true,titulation:true},action_access:{}};
async function setup(p,w=390){
 const c=await browser.newContext({viewport:{width:w,height:844},serviceWorkers:'block',permissions:['clipboard-read','clipboard-write'],acceptDownloads:true});
 await c.route('https://**.supabase.co/**',async route=>{
  const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};
  const finish=(body,status=200)=>route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(body)});
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  let pl={};try{pl=req.postDataJSON()||{}}catch{}const a=pl.action,isOwner=p.role==='master',canView=isOwner||p.module_access.reports,canWrite=isOwner||p.action_access.reports_write,canLab=isOwner||p.action_access.reports_titulation;
  if(req.url().includes('/vitra-reports')){
   if(a==='list')return canView?finish({ok:true,reports:[...db.values()].filter(x=>x.type!=='titulacao'||canLab),next_offset:null}):finish({ok:false},403);
   if(a==='titulation_results')return finish({ok:true,reports:[...db.values()].filter(x=>x.type==='titulacao').map(titulationProjection),next_offset:null});
   if(a==='save'){
    if(!canView||!canWrite||pl.type==='titulacao'&&!canLab)return finish({ok:false,message:'Sem autorização'},403);
    const old=db.get(pl.id);if(old&&old.revision!==pl.expected_revision)return finish({ok:false,current:old,message:'Conflito'},409);
    try{const payload=pl.type==='titulacao'?normalizeTitulacao(pl.payload,pl.id):normalizeDegrana(pl.payload,pl.id,pl.type);
    const report={id:pl.id,type:pl.type,payload,revision:(old?.revision||0)+1,created_at:old?.created_at||new Date().toISOString(),updated_at:new Date().toISOString()};db.set(pl.id,report);return finish({ok:true,report});}catch(e){return finish({ok:false,message:e.message},400)}
   }
  }
  if(a==='login')return finish({ok:true,profile:p,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}});
  if(a==='me')return finish({ok:true,profile:p});
  if(a==='reports_permission'){if(!canView||pl.operation!=='view'&&!isOwner&&!p.action_access[pl.operation])return finish({ok:false},403);return finish({ok:true,profile:p})}
  return finish({ok:true,events:[]});
 });
 const page=await c.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(origin);await page.locator('#va-user').fill(p.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));return {c,page};
}
async function open(p){await p.locator('.vf-report-kpi').click();const d=p.locator('.vf-dialog');await d.waitFor();return d}
try{
 const w=await setup(writer),d=await open(w.page);
 await d.locator('[data-act=titulacao]').click();
 await d.locator('.vt').waitFor();const option=await d.locator('[data-field=area] option').evaluateAll(es=>es.find(e=>e.textContent.startsWith('309B ·')).value);
 await d.locator('[data-field=area]').selectOption(option);
 await d.locator('[data-field=date]').fill('2026-12-29');await d.locator('[data-field=factor-confirmed]').check();
 // Keep one original street to demonstrate flexible configuration.
 for(let i=4;i>0;i--)await d.locator('[data-act=del-row][data-i="'+i+'"]').click();
 await d.locator('[data-k=brix]').pressSequentially('158');await d.locator('[data-k=vf]').pressSequentially('67');
 await d.locator('[data-act=save]').click();
 await d.locator('[data-notice]').filter({hasText:'Salvo na nuvem'}).waitFor({timeout:8000}).catch(async e=>{console.log('NOTICE',await d.locator('[data-notice]').textContent(),'ERRORS',errors,'DB',db.size);await w.page.screenshot({path:'/tmp/lab-debug.png'});throw e;});
 assert.equal(db.size,1);const id=[...db.keys()][0],record=db.get(id);assert.equal(record.payload.groups[0].rows[0].att,1.005);
 await d.locator('[data-act=back]').click();await d.locator('[data-act=history]').click();await d.locator('[data-tit-open]').waitFor();
 await d.locator('[data-tit-open]').click();await d.locator('[data-k=brix]').fill('16,0');await d.locator('[data-act=save]').click();await d.locator('[data-notice]').filter({hasText:'Salvo na nuvem'}).waitFor();assert.equal(db.get(id).revision,2);assert.equal(db.size,1);
 const m=await setup(master,1366);const md=await open(m.page);await md.locator('[data-act=history]').click();await md.locator('[data-tit-open]').waitFor();
 await md.locator('[data-history-filter=type]').selectOption('titulacao');
 await md.locator('[data-history-filter=query]').fill('sem resultado');assert.equal(await md.locator('[data-tit-open]').count(),0);
 await md.locator('[data-act=history-clear]').click();
 await md.locator('[data-history-filter=variety]').selectOption('Arra 15');
 await md.locator('[data-history-filter=date]').fill('2026-12-29');
 assert.equal(await md.locator('[data-tit-open]').count(),1);
 await md.locator('[data-tit-open]').click();assert.equal(await md.locator('[data-k=brix]').inputValue(),'16,0');
 assert.equal(await m.page.evaluate(()=>titulacaoRuas['309B-2026-09-14|29/12/2026'].rows[0][2]),'16');
 await m.page.evaluate(()=>Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:undefined}));
 const [download]=await Promise.all([m.page.waitForEvent('download'),md.locator('[data-act=pdf]').click()]);assert.match(download.suggestedFilename(),/\.pdf$/);const raw=readFileSync(await download.path()).toString('latin1');assert.ok(raw.includes('(1,01)'));assert.ok(!raw.includes('(1,005)'),'acidez em duas casas no PDF');assert.ok(raw.includes('(16)'),'Brix inteiro sem zero desnecessário');
 const r=await setup(reader);const rd=await open(r.page);assert.equal(await rd.locator('[data-act=titulacao]').count(),0);await rd.locator('[data-act=history]').click();assert.equal(await rd.locator('[data-tit-open]').count(),0);
 await r.page.waitForFunction(()=>titulacaoRuas['309B-2026-09-14|29/12/2026']?.rows?.length===1);
 await m.c.close();await r.c.close();await w.c.close();console.log('PASS: cálculo, publicação, edição de mesmo ID, novo dispositivo, permissões, PDF.');
}finally{await browser.close();server.close();}
