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
const db=new Map(),errors=[],approved=new Map(),retired=new Set();let publicationEnabled=false;let epoch="11111111-1111-4111-8111-111111111111";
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
   if(a==='list')return canView?finish({ok:true,reports:[...db.values()].filter(x=>x.type!=='titulacao'||canLab),next_offset:null,retired_ids:[...retired]}):finish({ok:false},403);
   if(a==='publication_status')return canLab&&canWrite?finish({ok:true,enabled:publicationEnabled,epoch:publicationEnabled?epoch:null}):finish({ok:false},403);
   if(a==='titulation_results')return isOwner||p.module_access.titulation!==false?finish({ok:true,publication_enabled:publicationEnabled,publication_epoch:epoch,reports:publicationEnabled?[...approved.values()].map(r=>({...titulationProjection(r),publication:true,created_at:r.created_at})):[],next_offset:null}):finish({ok:false},403);
   if(a==='retire'){if(!isOwner)return finish({ok:false},403);const old=db.get(pl.id);if(!old||old.revision!==pl.expected_revision)return finish({ok:false},409);retired.add(pl.id);db.delete(pl.id);approved.delete(pl.id);return finish({ok:true,retired_id:pl.id});}
   if(a==='save'){if(retired.has(pl.id))return finish({ok:false,retired_id:pl.id},410);
    if(!canView||!canWrite||pl.type==='titulacao'&&!canLab)return finish({ok:false,message:'Sem autorização'},403);
    const old=db.get(pl.id);if(old&&old.revision!==pl.expected_revision)return finish({ok:false,current:old,message:'Conflito'},409);
    try{const payload=pl.type==='titulacao'?normalizeTitulacao(pl.payload,pl.id):normalizeDegrana(pl.payload,pl.id,pl.type);
    const report={id:pl.id,type:pl.type,payload,revision:(old?.revision||0)+1,created_at:old?.created_at||new Date().toISOString(),updated_at:new Date().toISOString()};db.set(pl.id,report);const publish=publicationEnabled&&pl.publication_epoch===epoch&&pl.type==='titulacao'&&payload.producer==='EXPOFRUT'&&(!old||approved.has(pl.id));if(publish)approved.set(pl.id,structuredClone(report));return finish({ok:true,report,publication_status:publish?'published':'private'});}catch(e){return finish({ok:false,message:e.message},400)}
   }
  }
  if(a==='login')return finish({ok:true,profile:p,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}});
  if(a==='me')return finish({ok:true,profile:p});
  if(a==='reports_permission'){if(!canView||pl.operation!=='view'&&!isOwner&&!p.action_access[pl.operation])return finish({ok:false},403);return finish({ok:true,profile:p})}
  return finish({ok:true,events:[]});
 });
 const page=await c.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(origin);await page.locator('#va-user').fill(p.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));return {c,page};
}
async function customPlan(d,ranges){assert.equal(await d.locator('[data-k=brix]').count(),0);await d.locator('[data-act=range-open]').click();for(let i=0;i<ranges.length;i++){if(i)await d.locator('[data-act=range-add]').click();for(const [k,v] of Object.entries(ranges[i])){if(k==='kind')continue;const el=d.locator('[data-range="'+i+'"][data-range-k='+k+']');if(k==='points')await el.selectOption(String(v));else await el.fill(String(v));}}await d.locator('[data-act=range-apply]').click();}
const mixed=[{start:5,points:2},{start:9,end:16,points:0},{start:33,points:0}];
const custom111=[{start:1,end:7,points:3},{start:8,end:14,points:3}];
async function open(p){await p.locator('.vf-report-kpi').click();const d=p.locator('.vf-dialog');await d.waitFor();return d}
try{
 const w=await setup(writer),d=await open(w.page);
 const areas=await w.page.evaluate(()=>VitraTitulationProjection.areas());const areaByCode=Object.fromEntries(areas.map(a=>[a.area,a]));
 assert.deepEqual(areaByCode['303B'].conditions,['Madura','Verde']);assert.equal(areaByCode['303B'].producer,'EXPOFRUT');assert.equal(areaByCode['303B'].poda,'2026-08-10');assert.equal(areaByCode['303B'].harvestDate,'2026-11-30');
 assert.deepEqual(areaByCode['304B'].conditions,['Negra','Vermelha']);assert.equal(areaByCode['111A'].producer,'EXPOFRUT');assert.ok(areas.every(a=>!a.ranges));assert.deepEqual(areaByCode['302A'].conditions,['Vermelha','Rosado']);if(areaByCode['202B'])assert.deepEqual(areaByCode['202B'].conditions,['Âmbar','Verde']);

 await d.locator('[data-act=titulacao]').click();
 await d.locator('.vt').waitFor();await d.locator('[data-field=area-query]').fill('303B');await d.locator('[data-act=choose-area]').first().click();assert.equal(await d.locator('[data-k=brix]').count(),0);if(process.env.VF_SCREENSHOTS)await w.page.screenshot({path:'/tmp/vitra-unified-lab-plan-390.png'});await customPlan(d,[{start:10,end:15,points:1}]);assert.equal(await d.locator('[data-k=brix]').count(),2);assert.equal(await d.locator('[data-act=street-add]').count(),0);
 await d.locator('[data-k=brix]').first().fill('16,0');await d.locator('[data-k=vf]').first().fill('4,0');await d.locator('[data-act=range-open]').click();await d.locator('[data-range="0"][data-range-k=end]').fill('14');
 w.page.once('dialog',x=>{assert.match(x.message(),/correspondem de fato/);return x.dismiss()});await d.locator('[data-act=range-apply]').click();assert.equal(await d.locator('.vt-street-fixed strong').first().textContent(),'10 a 15 · Ponto 1');assert.equal(await d.locator('[data-range="0"][data-range-k=end]').inputValue(),'14');
 w.page.once('dialog',x=>{assert.match(x.message(),/correspondem de fato/);return x.accept()});await d.locator('[data-act=range-apply]').click();assert.equal(await d.locator('.vt-street-fixed strong').first().textContent(),'10 a 14 · Ponto 1');assert.equal(await d.locator('[data-k=brix]').first().inputValue(),'16,0');assert.equal(await d.locator('[data-k=vf]').first().inputValue(),'4,0');
 await d.locator('[data-act=range-append]').click();await d.locator('[data-range="1"][data-range-k=start]').fill('16');await d.locator('[data-range="1"][data-range-k=end]').fill('20');await d.locator('[data-act=range-add]').click();await d.locator('[data-range="2"][data-range-k=start]').fill('1');assert.equal(await d.locator('[data-range="2"][data-range-k=end]').inputValue(),'');
 for(const [width,height] of [[320,740],[390,844],[844,390],[1366,768]]){await w.page.setViewportSize({width,height});assert(await d.locator('.vt-range-editor').evaluate(e=>e.scrollWidth<=e.clientWidth+2));if(process.env.VF_SCREENSHOTS){await d.locator('.vt-range-editor').scrollIntoViewIfNeeded();await w.page.screenshot({path:'/tmp/vitra-interval-editor-'+width+'.png'});}}
 await w.page.setViewportSize({width:390,height:844});await d.locator('[data-act=range-apply]').click();assert.deepEqual(await d.locator('.vt-street-fixed strong').allTextContents(),['10 a 14 · Ponto 1','16 a 20','01','10 a 14 · Ponto 1','16 a 20','01']);assert.equal(await d.locator('[data-k=brix]').first().inputValue(),'16,0');assert.equal(await d.locator('[data-k=vf]').first().inputValue(),'4,0');if(process.env.VF_SCREENSHOTS){await d.locator('.vt-plan-toolbar').scrollIntoViewIfNeeded();await w.page.screenshot({path:'/tmp/vitra-interval-applied-390.png'});}
 w.page.once('dialog',x=>x.accept());await d.locator('.vf-head [data-act=back]').click();await d.locator('[data-act=titulacao]').click();await d.locator('[data-field=area-query]').fill('309B');await d.locator('[data-act=choose-area]').first().click();
 assert.match(await d.locator('[data-harvest]').innerText(),/04\/01\/2027/);assert.equal(await d.locator('[data-k=brix]').count(),0);await d.locator('[data-act=range-preset]').click();
 await d.locator('[data-field=date]').fill('2026-12-29');await d.locator('[data-field=factor-confirmed]').check();
 if(process.env.VF_SCREENSHOTS){await d.locator('.vf-body').evaluate(e=>e.scrollTop=0);await w.page.screenshot({path:'/tmp/vitra-lab4-form-mobile.png'});}
 // Keep one original street to demonstrate flexible configuration.
 const brixValues=["158","154","156","158","160","136","138","140","142","144"], finalValues=["67","98","129","160","191","222","253","284","315","346"];
 assert.equal(await d.locator("[data-k=brix]").count(),10);
 for(let i=0;i<10;i++){await d.locator("[data-k=brix]").nth(i).pressSequentially(brixValues[i]);await d.locator("[data-k=vf]").nth(i).pressSequentially(finalValues[i]);}
 await d.locator('[data-act=save]').click();
 await d.locator('[data-notice]').filter({hasText:'Salvo na nuvem'}).waitFor({timeout:8000}).catch(async e=>{console.log('NOTICE',await d.locator('[data-notice]').textContent(),'ERRORS',errors,'DB',db.size);await w.page.screenshot({path:'/tmp/lab-debug.png'});throw e;});
 assert.equal(db.size,1);const id=[...db.keys()][0],record=db.get(id);assert.equal(record.payload.groups[0].rows[0].att,1.005);assert.equal(record.payload.groups[0].condition,'Madura');assert.equal(record.payload.groups[1].condition,'Verde');assert.equal(record.payload.groups[1].rows[0].vi,19.1);
 await d.locator('[data-act=back]').click();await d.locator('[data-act=history]').click();await d.locator('[data-tit-open]').waitFor();
 await d.locator('[data-tit-open]').click();await d.locator('[data-k=brix]').nth(0).fill('16,0');await d.locator('[data-act=save]').click();await d.locator('[data-notice]').filter({hasText:'Salvo na nuvem'}).waitFor();assert.equal(db.get(id).revision,2);assert.equal(db.size,1);
 const m=await setup(master,1366);const md=await open(m.page);await md.locator('[data-act=history]').click();await md.locator('[data-tit-open]').waitFor();
 await md.locator('[data-history-type=titulacao]').click();
 await md.locator('[data-history-filter=query]').fill('sem resultado');assert.equal(await md.locator('[data-tit-open]').count(),0);
 await md.locator('[data-act=history-clear]').click();
 await md.locator('[data-history-filter=variety]').selectOption('Arra 15');
 await md.locator('[data-history-filter=date]').fill('2026-12-29');
 assert.equal(await md.locator('[data-tit-open]').count(),1);
 await md.locator('[data-tit-open]').click();assert.equal(await md.locator('[data-k=brix]').nth(0).inputValue(),'16,0');
 if(process.env.VF_SCREENSHOTS)await m.page.screenshot({path:'/tmp/vitra-lab4-form-desktop.png'});
 assert.equal(await m.page.evaluate(()=>titulacaoRuas['309B-2026-09-14|29/12/2026']),undefined,'Rascunhos de homologação não podem entrar no acompanhamento');
 await m.page.evaluate(()=>Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:undefined}));
 const [download]=await Promise.all([m.page.waitForEvent('download'),md.locator('[data-act=pdf]').click()]);assert.match(download.suggestedFilename(),/\.pdf$/);const raw=readFileSync(await download.path()).toString('latin1');assert.ok(raw.includes('(1,01)'));assert.ok(!raw.includes('(1,005)'),'acidez em duas casas no PDF');assert.ok(raw.includes('(16)'),'Brix inteiro sem zero desnecessário');
 // Android v10 shell: verify the actual payloads routed to the native generic channel.
 await m.page.evaluate(()=>{window.savedNative=[];window.VitraNative={hasFileChannel:()=>true,saveFile:async (args,pick)=>{window.savedNative.push({...args,pick});return {saved:true,filename:args.filename};}};});
 await md.locator('[data-act=pdf]').click();await md.locator('[data-export-notice]').filter({hasText:'PDF salvo em Downloads/VITRA'}).waitFor();
 await md.locator('[data-act=png]').click();await md.locator('[data-export-notice]').filter({hasText:'Imagem salva em Downloads/VITRA'}).waitFor();
 const native=await m.page.evaluate(()=>window.savedNative.map(({filename,base64,pick})=>({filename,header:Array.from(atob(base64).slice(0,8),c=>c.charCodeAt(0)),pick,size:atob(base64).length})));
 assert.equal(native.length,2);assert.match(native[0].filename,/^VITRA-titulacao-309B-2026-12-29\.pdf$/);assert.deepEqual(native[0].header.slice(0,5),[37,80,68,70,45]);assert.match(native[1].filename,/\.png$/);assert.deepEqual(native[1].header,[137,80,78,71,13,10,26,10]);assert.ok(native.every(x=>x.size>1000&&!x.pick));
 await m.page.evaluate(()=>{window.VitraNative={hasFileChannel:()=>true,saveFile:async (args,pick)=>pick?{saved:true,filename:args.filename}:{saved:false,message:'Use Salvar em…'}}});
 await md.locator('[data-act=png]').click();await md.locator('[data-export-notice]').filter({hasText:'Imagem salva na pasta escolhida'}).waitFor();
 await m.page.evaluate(()=>{window.VitraNative={hasPdfChannel:()=>true,savePdf:async()=>{throw Error('não chamar v9')}}});
 await md.locator('[data-act=pdf]').click();await md.locator('[data-export-notice]').filter({hasText:'Atualize o Vitra para a versão 10'}).waitFor();
 await m.page.evaluate(()=>{delete window.VitraNative;});
 const [imageDownload]=await Promise.all([m.page.waitForEvent('download'),md.locator('[data-act=png]').click()]);assert.match(imageDownload.suggestedFilename(),/\.png$/);assert.deepEqual([...readFileSync(await imageDownload.path()).subarray(0,8)],[137,80,78,71,13,10,26,10]);
 const r=await setup(reader);const rd=await open(r.page);assert.equal(await rd.locator('[data-act=titulacao]').count(),0);await rd.locator('[data-act=history]').click();assert.equal(await rd.locator('[data-tit-open]').count(),0);
 assert.equal(await r.page.evaluate(()=>titulacaoRuas['309B-2026-09-14|29/12/2026']),undefined,'Rascunhos não devem aparecer para leitores');
 // New evaluation from existing saved record: distinct ID and no overwrite, points are optional and explicit.
 await d.locator('[data-act=new]').click();await d.locator('[data-field=area-query]').fill('111A');await d.locator('[data-act=choose-area]').first().click();await customPlan(d,custom111);
 assert.equal(await d.locator('[data-k=brix]').count(),12);assert.match(await d.locator('.vt-street-fixed').first().textContent(),/01 a 07 · Ponto 1/);
 assert.equal(await d.locator('[data-field=producer-choice]').inputValue(),'EXPOFRUT');
 await d.locator('[data-field=producer-choice]').selectOption('__other');await d.locator('[data-field=producer]').fill('PRODUTOR TESTE');
 const overlap=await w.page.evaluate(()=>VitraTitulacao.labelsFor([{start:5,end:8,points:0},{start:8,end:11,points:1}]));assert.deepEqual(overlap,['05 a 08','08 a 11 · Ponto 1']);await d.locator('[data-act=range-open]').click();assert.equal(await d.locator('[data-range-k=points]').first().inputValue(),'3');
 await d.locator('[data-range="0"][data-range-k=points]').selectOption('0');await d.locator('[data-range="1"][data-range-k=points]').selectOption('1');
 await d.locator('[data-act=range-apply]').click();assert.equal(await d.locator('[data-k=brix]').count(),4);assert.match(await d.locator('.vt-street-fixed').nth(0).textContent(),/01 a 07$/);assert.match(await d.locator('.vt-street-fixed').nth(1).textContent(),/08 a 14 · Ponto 1/);
 await d.locator('[data-act=range-open]').click();await d.locator('[data-range="0"][data-range-k=points]').selectOption('3');await d.locator('[data-range="1"][data-range-k=points]').selectOption('3');await d.locator('[data-act=range-apply]').click();
 assert.equal(await d.locator('[data-k=brix]').count(),12);assert.equal(await d.locator('[data-k=brix]').first().evaluate(e=>getComputedStyle(e).fontSize),'16px');
 // Simulate a shrunken and offset visual viewport to exercise the iPhone keyboard workaround.
 await d.locator('[data-k=brix]').nth(8).focus();
 await w.page.evaluate(()=>{const vv=visualViewport;Object.defineProperty(vv,'height',{configurable:true,get:()=>320});Object.defineProperty(vv,'offsetTop',{configurable:true,get:()=>90});vv.dispatchEvent(new Event('resize'));});
 await w.page.waitForTimeout(150);assert.equal(await d.evaluate(e=>Math.round(e.getBoundingClientRect().height)),320);assert.equal(await d.evaluate(e=>Math.round(e.getBoundingClientRect().top)),90);assert.equal(await d.locator('.vf-body').evaluate(e=>getComputedStyle(e).overflowY),'auto');
 await w.page.evaluate(()=>{delete visualViewport.height;delete visualViewport.offsetTop;visualViewport.dispatchEvent(new Event('resize'));document.activeElement.blur();});
 await d.locator('[data-field=date]').fill('2026-12-29');await d.locator('[data-field=factor-confirmed]').check();
 for(let i=0;i<12;i++){await d.locator('[data-k=brix]').nth(i).pressSequentially('150');await d.locator('[data-k=vf]').nth(i).pressSequentially(String(30*(i+1)));}
 await d.locator('[data-act=save]').click();await d.locator('[data-notice]').filter({hasText:'Salvo na nuvem'}).waitFor();assert.equal(db.size,2);assert.equal(db.get(id).revision,2);const newer=[...db.values()].find(x=>x.id!==id);assert.equal(newer.revision,1);assert.equal(newer.payload.area,'111A');assert.equal(newer.payload.producer,'PRODUTOR TESTE');assert.equal(newer.payload.groups.reduce((n,g)=>n+g.rows.length,0),12);assert.equal(newer.payload.groups[0].rows[0].street,'01 a 07 · Ponto 1');
 await d.locator('[data-act=new]').click();await d.locator('[data-field=area-query]').fill('111A');await d.locator('[data-act=choose-area]').first().click();await customPlan(d,custom111);await d.locator('[data-field=date]').fill('2026-12-29');await d.locator('[data-field=factor-confirmed]').check();
 for(let i=0;i<12;i++){await d.locator('[data-k=brix]').nth(i).pressSequentially('160');await d.locator('[data-k=vf]').nth(i).pressSequentially(String(30*(i+1)));}
 await d.locator('[data-act=save]').click();await d.locator('[data-notice]').filter({hasText:'Salvo na nuvem'}).waitFor();assert.equal(db.size,3);assert.equal(db.get(newer.id).revision,1);const sameDay=[...db.values()].filter(x=>x.payload.area==='111A'&&x.payload.date==='2026-12-29');assert.equal(sameDay.length,2);assert.notEqual(sameDay[0].id,sameDay[1].id);assert.ok(sameDay.every(x=>x.revision===1));assert.equal(sameDay[0].payload.groups[0].rows[0].brix,15);assert.equal(sameDay[1].payload.groups[0].rows[0].brix,16);
 assert.equal(await w.page.evaluate(()=>titulacaoRuas['309B-2026-09-14|29/12/2026']),undefined,'Rascunhos seguem isolados');
 await d.locator('[data-act=new]').click();await d.locator('[data-field=area-query]').fill('303B');await d.locator('[data-act=choose-area]').first().click();await customPlan(d,mixed);await d.locator('[data-field=factor-confirmed]').check();for(let i=0;i<8;i++){await d.locator('[data-k=brix]').nth(i).fill('16,0');await d.locator('[data-k=vf]').nth(i).fill(String(30*(i+1)));}await w.page.evaluate(()=>Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:undefined}));const [mixedPdf]=await Promise.all([w.page.waitForEvent('download'),d.locator('[data-act=pdf]').click()]);assert.ok(readFileSync(await mixedPdf.path()).toString('latin1').includes('(05 · Ponto 1)'));const [mixedPng]=await Promise.all([w.page.waitForEvent('download'),d.locator('[data-act=png]').click()]);assert.deepEqual([...readFileSync(await mixedPng.path()).subarray(0,8)],[137,80,78,71,13,10,26,10]);assert.equal(db.size,4);const mixedRec=[...db.values()].find(x=>x.payload.area==='303B');assert.deepEqual(mixedRec.payload.groups[0].rows.map(r=>r.street),['05 · Ponto 1','05 · Ponto 2','09 a 16','33']);await d.locator('[data-act=new]').click();await d.locator('[data-field=area-query]').fill('303B');await d.locator('[data-act=choose-area]').first().click();await customPlan(d,mixed);await d.locator('[data-field=factor-confirmed]').check();await w.c.setOffline(true);await w.page.waitForFunction(()=>!navigator.onLine);for(let i=0;i<8;i++){await d.locator('[data-k=brix]').nth(i).fill('17,0');await d.locator('[data-k=vf]').nth(i).fill(String(30*(i+1)));}await d.locator('[data-act=save]').click();await d.locator('[data-notice]').filter({hasText:'Sincronização pendente'}).waitFor();assert.equal(db.size,4);const [localPdf]=await Promise.all([w.page.waitForEvent('download'),d.locator('[data-act=pdf]').click()]);assert.ok(readFileSync(await localPdf.path()).toString('latin1').includes('(05 · Ponto 1)'));await d.locator('[data-act=home]').click();assert.equal(await d.count(),0);
 // Activate the simulated server gate only after old offline submission was recorded.
 publicationEnabled=true;await w.c.setOffline(false);await w.page.waitForFunction(()=>navigator.onLine);await w.page.waitForFunction(()=>true);for(let i=0;i<60&&db.size<5;i++)await w.page.waitForTimeout(100);assert.equal(db.size,5);assert.equal(approved.size,0,'pre-enable offline submission remains private');
 const before=await w.page.evaluate(()=>structuredClone({t:A['309B'].t,rows:titulacaoRuas['309B-2026-09-14|29/12/2026']??null}));
 const pub=await open(w.page);await pub.locator('[data-act=titulacao]').click();await pub.locator('[data-field=area-query]').fill('309B');await pub.locator('[data-act=choose-area]').first().click();await customPlan(pub,[{start:1,end:8,points:0}]);await pub.locator('[data-field=date]').fill('2026-12-29');await pub.locator('[data-field=factor-confirmed]').check();
 for(let i=0;i<2;i++){await pub.locator('[data-k=brix]').nth(i).fill('18,0');await pub.locator('[data-k=vf]').nth(i).fill(String(40*(i+1)));}
 await pub.locator('[data-act=save]').click();await pub.locator('[data-notice]').filter({hasText:'resultado publicado'}).waitFor();assert.equal(approved.size,1);
 const publishedId=[...approved.keys()][0];await w.page.waitForFunction(id=>titulacaoRuas['309B-2026-09-14|29/12/2026']?.relatorioId===id,publishedId);assert.equal(await w.page.evaluate(()=>titulacaoRuas['309B-2026-09-14|29/12/2026'].rows[0][2]),'18');
 assert.equal(await w.page.evaluate(()=>titulacaoRuas['309B-2026-09-14|29/12/2026'].rows[0][3]),'0,6');
 await pub.locator('[data-k=brix]').first().fill('19,0');await pub.locator('[data-act=save]').click();await pub.locator('[data-notice]').filter({hasText:'resultado publicado'}).waitFor();for(let i=0;i<60&&approved.get(publishedId).revision!==2;i++)await w.page.waitForTimeout(100);assert.equal(approved.get(publishedId).revision,2);await w.page.waitForFunction(()=>titulacaoRuas['309B-2026-09-14|29/12/2026']?.revisao===2);assert.equal(await w.page.evaluate(()=>titulacaoRuas['309B-2026-09-14|29/12/2026'].rows[0][2]),'19');
 const consult=await setup({...reader,module_access:{titulation:true,reports:false}});
 await consult.page.waitForFunction(id=>titulacaoRuas['309B-2026-09-14|29/12/2026']?.relatorioId===id,publishedId);assert.equal(await consult.page.locator('.vf-report-kpi').count(),0);
 await consult.c.setOffline(true);await consult.page.waitForFunction(()=>!navigator.onLine);assert.equal(await consult.page.evaluate(()=>titulacaoRuas['309B-2026-09-14|29/12/2026'].rows[0][2]),'19');
 publicationEnabled=false;epoch="22222222-2222-4222-8222-222222222222";await w.page.evaluate(()=>window.dispatchEvent(new Event('online')));await w.page.waitForFunction(()=>!titulacaoRuas['309B-2026-09-14|29/12/2026']?.viaRelatorioVitra);
 assert.deepEqual(await w.page.evaluate(()=>structuredClone({t:A['309B'].t,rows:titulacaoRuas['309B-2026-09-14|29/12/2026']??null})),before);
 await consult.c.setOffline(false);await consult.page.waitForFunction(()=>!titulacaoRuas['309B-2026-09-14|29/12/2026']?.viaRelatorioVitra);await consult.c.close();publicationEnabled=true;epoch='33333333-3333-4333-8333-333333333333';const own=await setup(master);const oh=await open(own.page);await oh.locator('[data-act=history]').click();await oh.locator('[data-hist-retire="'+publishedId+'"]').waitFor();own.page.once('dialog',x=>x.accept());await oh.locator('[data-hist-retire="'+publishedId+'"]').click();await oh.locator('[data-hist-retire="'+publishedId+'"]').waitFor({state:'detached'});assert.ok(retired.has(publishedId));assert.equal(approved.size,0);await own.page.waitForFunction(()=>!titulacaoRuas['309B-2026-09-14|29/12/2026']?.viaRelatorioVitra);await own.c.close();
 await m.c.close();await r.c.close();await w.c.close();console.log('PASS: cálculo, isolamento da homologação, edição de mesmo ID, novo dispositivo, permissões, PDF.');
}finally{await browser.close();server.close();}
