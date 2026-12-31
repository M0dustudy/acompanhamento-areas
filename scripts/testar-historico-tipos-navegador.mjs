import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright-core';
const root=process.cwd();const expanded=process.env.HISTORY_EXPANDED==='1',member=process.env.HISTORY_MEMBER==='1',matrix=process.env.HISTORY_MATRIX==='1',delegated=process.env.HISTORY_DELETE==='1';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer((req,res)=>{try{const p=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});let content=readFileSync(p);if(expanded&&p.endsWith('/vitra-access.js')){const fake=Array.from({length:18},(_,i)=>({key:'qa-type-'+String(i+1).padStart(2,'0'),title:'Relatório de qualidade e rastreabilidade de avaliação especial número '+String(i+1).padStart(2,'0')+' — classificação de desenvolvimento e conferência final',search:'Teste sintético'}));content=Buffer.from(content.toString().replace('const vfHistoryTypes=Object.freeze([','const vfHistoryTypes=Object.freeze(['+fake.map(x=>JSON.stringify(x)).join(',')+','));}res.end(content);}catch{res.writeHead(500);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(p=>p&&existsSync(p));
const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const profile=matrix?{id:'00000000-0000-4000-8000-000000000009',username:'member.qa',display_name:'Membro QA',role:'member',enabled:true,module_access:{reports:true},action_access:{},report_access:{titulacao:{view:true,create:true,edit:'own',download:true,share:false},caixas:{view:true,create:false,edit:'none',download:false,share:false},contentores:{view:false,create:false,edit:'none',download:false,share:false}}}:member?{id:'00000000-0000-4000-8000-000000000009',username:'member.qa',display_name:'Membro QA',role:'member',enabled:true,module_access:{reports:true},action_access:{reports_titulation:false,reports_write:false}}:{id:'00000000-0000-4000-8000-000000000001',username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}};
const make=(n,type,name,payload)=>({id:'00000000-0000-4000-8000-00000000000'+n,type,payload,revision:1,created_at:'2026-12-31T12:00:00Z',updated_at:'2026-12-31T12:00:00Z',evaluator_name:name});
const rows=[
 make('1','titulacao','Érica',{id:'00000000-0000-4000-8000-000000000001',type:'titulacao',version:1,date:'2026-12-31',area:'104A',variety:'Arra 15',producer:'EXPOFRUT',poda:'2026-08-24',cycleId:'fixture-cycle',factor:.15,factorConfirmed:true,age:129,observation:'Teste do histórico.',groups:[{condition:'Madura',rows:[{street:'01 a 08',brix:20,vi:0,vf:3.4,att:.51,ratio:39.215686},{street:'09 a 16',brix:19,vi:0,vf:3.4,att:.51,ratio:37.2549}]},{condition:'Verde',rows:[{street:'01 a 08',brix:18,vi:0,vf:4,att:.60,ratio:30},{street:'09 a 16',brix:17,vi:0,vf:4,att:.6,ratio:28.333333}]}]}),
 make('2','caixas','Lídia',{id:'00000000-0000-4000-8000-000000000002',at:Date.parse('2026-12-31T10:00:00Z'),version:1,d:{date:'31/12/2026',area:'101A',variety:'Arra 15',lines:[{}]},report:{rows:[{}],contentor:false,mean:3,groups:[]}}),
 make('3','contentores','Wanderley',{id:'00000000-0000-4000-8000-000000000003',at:Date.parse('2026-12-31T09:00:00Z'),version:1,d:{date:'31/12/2026',area:'106A',variety:'BRS Vitória',lines:[{}]},report:{rows:[{}],contentor:true,mean:4,groups:[]}}),
 make('4','titulacao','Geise',{date:'2026-12-30',area:'105A',variety:'BRS Vitória',producer:'EXPOFRUT',groups:[{condition:'Negra',rows:[{street:'01 a 08',brix:20,att:0.51,ratio:39.2}]}]}),
 make('5','titulacao',null,{date:'2026-12-29',area:'109A',variety:'Sugar Crisp',producer:'EXPOFRUT',groups:[{condition:'Madura',rows:[{street:'01 a 08',brix:20,att:0.51,ratio:39.2}]}]}),
];
if(delegated){assert(matrix);profile.action_access.reports_delete_titulacao=true;}
const retiredIds=[];
if(matrix){rows[0].is_mine=true;rows[3].is_mine=false;rows[3].payload={...structuredClone(rows[0].payload),id:rows[3].id,date:'2026-12-30'};}
try{
 const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,locale:'pt-BR',serviceWorkers:'block',acceptDownloads:true});
 await c.route('https://**.supabase.co/**',async route=>{
  const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  let a,p;try{p=req.postDataJSON();a=p?.action}catch{}
  let body;
  if(a==='save'&&!matrix)throw Error('Historical report must not be saved during export');
  if(req.url().includes('/vitra-reports')){
   if(a==='list')body={ok:true,reports:rows,next_offset:null,retired_ids:retiredIds};
   else if(a==='retire'&&delegated){assert.equal(p.type,'titulacao');assert.equal(p.id,p.confirm_id);assert.equal(p.expected_revision,1);const i=rows.findIndex(r=>r.id===p.id);assert(i>=0);rows.splice(i,1);retiredIds.push(p.id);body={ok:true,retired_id:p.id};}
   else if(a==='save'&&matrix){const record=rows.find(r=>r.id===p.id);assert(record?.is_mine===true,'Foreign edit attempted');record.payload=p.payload;record.revision++;body={ok:true,report:record,publication_status:'published',published:true};}
   else if(a==='titulation_results')body={ok:true,reports:[],publication_enabled:true,publication_epoch:'00000000-0000-4000-8000-000000000006',next_offset:null};
   else if(a==='publication_status')body={ok:true,enabled:true,epoch:'00000000-0000-4000-8000-000000000006'};
   else body={ok:true};
  }else if(req.url().includes('/vitra-etiquetas'))body={ok:true,rows:[]};
  else if(a==='login')body={ok:true,profile,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}};
  else if(a==='me'||a==='reports_permission'){if(matrix&&p?.operation==='edit')assert(rows.find(r=>r.id===p.report_id)?.is_mine===true,'Foreign edit verification attempted');body={ok:true,profile};}
  else body={ok:true,events:[]};
  await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});
 });
 const page=await c.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin);
 await page.locator('#va-user').fill(profile.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();
 await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));
 await page.locator('.vf-report-kpi').click();const d=page.locator('.vf-dialog');await d.waitFor();
 if(!matrix)await d.locator('[data-act=history]').click();const pickType=async key=>{await d.locator('[data-act=history-type-toggle]').click();await d.locator('[data-history-type="'+key+'"]').click();};
 if(delegated){
  await d.locator('[data-act=history]').click();await d.locator('.vf-history-entry').nth(3).waitFor();
  assert.equal(await d.locator('[data-hist-retire]').count(),3);
  assert.equal(await d.locator('[data-hist-retire="'+rows[1].id+'"]').count(),0);
  const foreign=rows[3].id;
  page.once('dialog',dialog=>dialog.accept());
  await d.locator('[data-hist-retire="'+foreign+'"]').click();
  await d.locator('[data-hist-retire="'+foreign+'"]').waitFor({state:'detached'});
  assert.deepEqual(retiredIds,[foreign]);assert.equal(rows.length,4);
  await c.setOffline(true);await page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode'));
  if(!await d.isVisible()){await page.locator('.vf-report-kpi').click();await d.locator('[data-act=history]').click();}
  assert.equal(await d.locator('[data-hist-retire]').count(),0);
  await c.close();console.log('PASS delegated deletion: only granted type, foreign report, confirmed cloud retirement, no offline operation.');
 }else if(matrix){
  assert.equal(await d.locator('[data-act=titulacao]').isVisible(),true);assert.equal(await d.locator('[data-open-mode]').count(),0);
  await d.locator('[data-act=history]').click();await d.locator('.vf-history-entry').nth(3).waitFor();
  assert.equal(await d.locator('[data-hist-retire]').count(),0);assert.equal(await d.locator('.vf-history-entry').count(),4);
  await d.locator('[data-act=history-type-toggle]').click();assert.equal(await d.locator('[data-history-type=contentores]').count(),0);await d.locator('[data-history-type=titulacao]').click();
  const own=d.locator('[data-tit-open="'+rows[0].id+'"]'),foreign=d.locator('[data-tit-open="'+rows[3].id+'"]');
  await own.click();await d.locator('[data-titulation-host] .vt').waitFor();assert.equal(await d.locator('[data-act=save]').isVisible(),true);assert.equal(await d.locator('[data-field=observation]').isEnabled(),true);
  await d.locator('[data-field=observation]').fill('Alteração própria de teste.');await d.locator('[data-act=save]').click();await d.locator('[data-notice]').filter({hasText:/Salvo|Avaliação salva|sincroniz/i}).waitFor({timeout:7000}).catch(async e=>{throw Error('Próprio relatório não salvo: '+await d.locator('[data-notice]').innerText()+' / revisão '+rows[0].revision+' / '+e.message)});assert.equal(rows[0].revision,2);assert.equal(rows[0].payload.observation,'Alteração própria de teste.');
  await d.locator('[data-act=back]').first().click();await foreign.click();await d.locator('[data-titulation-host] .vt').waitFor();assert.equal(await d.locator('[data-act=save]').count(),0);assert.equal(await d.locator('[data-field=observation]').isEnabled(),false);assert.equal(await d.locator('[data-act=pdf]').isVisible(),true);await d.locator('[data-act=back]').first().click();
  await c.setOffline(true);await page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode'));
  const offlineD=page.locator('.vf-dialog');if(!await offlineD.isVisible()){await page.locator('.vf-report-kpi').click();await offlineD.locator('[data-act=history]').click();}
  await offlineD.locator('[data-tit-open="'+rows[3].id+'"]').click();await offlineD.locator('[data-titulation-host] .vt').waitFor();assert.equal(await offlineD.locator('[data-act=save]').count(),0);assert.equal(await offlineD.locator('[data-field=observation]').isEnabled(),false);await offlineD.locator('[data-act=back]').first().click();
  await offlineD.locator('[data-tit-open="'+rows[0].id+'"]').click();await offlineD.locator('[data-titulation-host] .vt').waitFor();assert.equal(await offlineD.locator('[data-act=save]').isVisible(),true);assert.equal(await offlineD.locator('[data-field=observation]').isEnabled(),true);await c.close();
  console.log('PASS granular member: create allowed, hidden type, own edit and foreign denied online/offline, view/download preserved, no deletion.');
 }else if(member){await d.locator('.vf-history-entry').first().waitFor();await d.locator('[data-act=history-type-toggle]').click();assert.equal(await d.locator('[data-history-type=titulacao]').count(),0);assert.equal(await d.locator('[data-hist-retire]').count(),0);assert.equal(await d.locator('[data-tit-open]').count(),0);await c.close();console.log('PASS member: no restricted titulation or deletion');}else{
 await d.locator('.vf-history-entry').nth(4).waitFor();
 assert.equal(await d.locator('.vf-history-evaluator').count(),4);
 assert.deepEqual((await d.locator('.vf-history-evaluator').allTextContents()).map(x=>x.trim()),['Avaliador: Érica','Avaliador: Lídia','Avaliador: Wanderley','Avaliador: Geise']);
 assert(!((await d.innerText()).includes(profile.username)));
 for(const [type,name] of [['titulacao','Érica'],['caixas','Lídia'],['contentores','Wanderley']]){
  await pickType(type);
  assert.match(await d.locator('.vf-history-entry').first().innerText(),new RegExp('Avaliador: '+name));
 }
 await pickType('all');
 await d.locator('[data-history-filter=query]').fill('lidia');assert.equal(await d.locator('.vf-history-entry').count(),1);
 assert.match(await d.locator('.vf-history-entry').innerText(),/Avaliador: Lídia/);
 await d.locator('[data-act=history-clear]').click();
 for(const [width,height] of [[320,740],[390,844],[844,390],[1366,768]]){
  await page.setViewportSize({width,height});
  assert(await d.locator('.vf-history-entry').evaluateAll(items=>items.every(e=>e.scrollWidth<=e.clientWidth+2&&[...e.querySelectorAll('.vf-history-evaluator')].every(s=>s.scrollWidth<=s.clientWidth+2))),`Overflow at ${width}`);
  assert(await d.locator('.vf-history-filters').evaluate(e=>e.scrollWidth<=e.clientWidth+2));if(process.env.VF_EVALUATOR_SCREENSHOTS)await page.screenshot({path:'history-'+(expanded?'expanded-':'')+width+'.png'});await d.locator('[data-act=history-type-toggle]').click();assert(await d.locator('.vf-history-type-options').evaluate(e=>e.scrollWidth<=e.clientWidth+2));if(process.env.VF_EVALUATOR_SCREENSHOTS)await page.screenshot({path:'history-picker-'+(expanded?'expanded-':'')+width+'.png'});if(expanded){assert.equal(await d.locator('[data-history-type]').count(),22);const long=d.locator('[data-history-type=qa-type-14]');assert.equal(await long.evaluate(e=>e.scrollWidth<=e.clientWidth+2),true);assert(await d.locator('[data-history-type]').evaluateAll(items=>items.every((e,i)=>{const r=e.getBoundingClientRect(),span=e.querySelector('span').getBoundingClientRect();return span.bottom<=r.bottom+1&&span.top>=r.top-1&&(!i||r.top>=items[i-1].getBoundingClientRect().bottom-1)})),'long labels must fit and never overlap');await d.locator('[data-history-type-search]').fill('especial número 14');assert.equal(await d.locator('[data-history-type]').count(),1);await long.click();assert.match(await d.locator('#vf-history-current-type').innerText(),/número 14/);assert.equal(await d.locator('.vf-history-entry').count(),0);await d.locator('[data-act=history-clear]').click();}else{await d.locator('[data-history-type=all]').focus();await page.keyboard.press('ArrowDown');assert.equal(await page.evaluate(()=>document.activeElement?.dataset.historyType),'caixas');await page.keyboard.press('Escape');assert.equal(await d.locator('[data-act=history-type-toggle]').getAttribute('aria-expanded'),'false');}
 }
 await c.setOffline(true);
 await page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode'));
 // Cache should retain the displayed evaluator; history remains visible after offline transition.
 const dialog=page.locator('.vf-dialog');
 if(!(await dialog.isVisible())){await page.locator('.vf-report-kpi').click();await dialog.locator('[data-act=history]').click();}
 await dialog.locator('.vf-history-evaluator').first().waitFor();
 assert.equal(await dialog.locator('.vf-history-evaluator').count(),4);
 await dialog.locator('[data-act=history-type-toggle]').click();await dialog.locator('[data-history-type=titulacao]').click();await dialog.locator('[data-tit-open]').first().click();
 await dialog.locator('[data-act=preview]').click();await dialog.locator('[data-preview] canvas').waitFor();assert.equal(await dialog.locator('[data-preview] canvas').count(),1);
 const [pdf]=await Promise.all([page.waitForEvent('download'),dialog.locator('[data-act=pdf]').click()]);await pdf.saveAs('history-B.pdf');const out=readFileSync('history-B.pdf').toString('latin1');for(const x of ['Brix por intervalo','(PRODUTOR)','(EXPOFRUT)','(ÁREA)','(VARIEDADE)','(PODA)','(IDADE)','OBSERVAÇÃO DE CAMPO'])assert(out.includes(x),x);
 assert(out.includes('/MediaBox [0 0 595 842]'));
 const [png]=await Promise.all([page.waitForEvent('download'),dialog.locator('[data-act=png]').click()]);await png.saveAs('history-B.png');assert.equal(readFileSync('history-B.png').subarray(1,4).toString(),'PNG');
 console.log('PASS histórico aberto offline, B gráfico e metadados oficiais no PDF e PNG, sem gravação.');
 assert.equal(errors.length,0,errors.join('\n'));
 await c.close();
 console.log('PASS: cartões reais de Brix, caixas e contentores, busca por avaliador, 4 dimensões, offline, sem IDs, sem erros JS.');}
}finally{await browser.close();server.close();}
