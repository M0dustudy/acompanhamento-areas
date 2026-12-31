import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright-core';
const root=process.cwd();
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer((req,res)=>{try{const p=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p));}catch{res.writeHead(500);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
const users=[{id:'1',role:'master',enabled:true,display_name:'Carlos',username:'carlos.chagas'},{id:'2',role:'member',enabled:true,display_name:'Colaborador Exemplo',username:'colaborador.exemplo',last_login_at:'2026-12-27T17:00:00Z',module_access:{field:true,harvest:true,paused:true,finished:true,reception:true,titulation:true,stock:true,labels:false,agenda:true,performance:false},action_access:{agenda_copy:true}},{id:'3',role:'member',enabled:false,display_name:'Colaborador de teste',username:'colaborador.teste',module_access:{}}]; const profile={username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}};
const moduleCatalog = [['field','Campo'],['harvest','Colheita'],['paused','Áreas pausadas'],['finished','Áreas finalizadas'],['reception','Recepção'],['titulation','Titulação'],['stock','Estoque'],['labels','Conferência de etiquetas'],['agenda','Calendário de poda'],['performance','Índices de desempenho'],['reports','Relatórios'],['future_test','Módulo futuro de teste']].map(([key,label])=>({key,label}));
const actionCatalog = [['area_status','Alterar situação','Campo'],['agenda_copy','Copiar agenda','Calendário de poda'],['reports_write','Registrar avaliações','Relatórios'],['reports_export','Exportar relatórios','Relatórios'],['reports_restore','Restaurar histórico','Relatórios']].map(([key,label,module_label])=>({key,label,module_label,description:'Ação simulada'}));
const writes=[];
async function setup(p,width=390,touch=true){
 const c=await browser.newContext({viewport:{width,height:844},hasTouch:touch,acceptDownloads:true,serviceWorkers:'block',permissions:['clipboard-read','clipboard-write']});
 await c.route('https://**.supabase.co/**',async route=>{const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});let a,payload;try{payload=req.postDataJSON();a=payload?.action}catch{}if(['create','self','recovery_generate','update','password','toggle','remove'].includes(a))writes.push(payload);if(a==='permissions_v2'){const u=users.find(x=>x.id===payload.id);assert(u);assert.deepEqual(payload.expected,{modules:u.module_access||{},actions:u.action_access||{},reports:u.report_access||{}});u.module_access={...u.module_access,...payload.modules};u.action_access={...u.action_access,...payload.actions};u.report_access={...u.report_access,...payload.reports};writes.push(payload);}const body=a==='login'?{ok:true,profile:p,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}}:a==='me'?{ok:true,profile:p}:a==='list'?{ok:true,users,module_catalog:moduleCatalog,action_catalog:actionCatalog}:a==='logs'?{ok:true,logs:[{username:'colaborador.exemplo',event:'login',occurred_at:'2026-12-27T17:00:00Z'}]}:a==='recovery_generate'?{ok:true,code:'12345678-12345678-12345678-12345678-12345678-12345678-12345678-12345678'}:{ok:true,events:[]};await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});});
 const page=await c.newPage();await page.goto(origin);await page.locator('#va-user').fill(p.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));return {c,page};
}

try {
 const {c,page}=await setup(profile);
 await page.locator('.va-account summary').click();
 await page.locator('#va-mobile-access').click();
 await page.locator('.va-people').waitFor();
 for(const width of [320,360,390,412,430,768,1024,1366,1920]){
  await page.setViewportSize({width,height:844});await page.waitForTimeout(100);
  await page.evaluate(()=>window.scrollTo(0,0));
  const metrics=await page.locator('.va-access-dashboard').evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth,page:document.documentElement.scrollWidth,viewport:innerWidth,first:e.querySelector('.va-person').getBoundingClientRect().top,btns:[...e.querySelectorAll('[data-va-action]')].filter(b=>b.getBoundingClientRect().height>0).map(x=>{let r=x.getBoundingClientRect();return {left:r.left,right:r.right,height:r.height}})}));
  assert(metrics.page<=width+2 && metrics.scroll<=metrics.client+2,JSON.stringify(metrics));
  assert(metrics.first<620,JSON.stringify(metrics));assert(metrics.btns.every(x=>x.left>=-1&&x.right<=width+1&&x.height>=40));
  assert.equal(await page.locator('#va-self-form').isVisible(),false);assert.equal(await page.locator('#va-create-form').isVisible(),false);
  assert.equal(await page.locator('.va-person').count(),3);assert.equal(await page.locator('[data-va-action="permissions"]').count(),2);assert.equal(await page.locator('.is-master-card [data-va-action="permissions"]').count(),0);
  if([390,412,1366].includes(width))await page.screenshot({path:'access-redesign-'+width+'.png'});
  await page.locator('[data-va-action="permissions"]').first().click();await page.locator('#va-management-modal .va-modal').waitFor();
  const dialog=await page.locator('#va-management-modal .va-modal').evaluate(e=>({w:e.clientWidth,scroll:e.scrollWidth,h:e.clientHeight,viewport:innerHeight}));assert(dialog.scroll<=dialog.w+1);assert(dialog.h<=dialog.viewport);await page.locator('#va-cancel').click();
 }
 await page.setViewportSize({width:390,height:844});
 await page.locator('[data-va-action="permissions"]').first().click();assert.equal(await page.locator('input[name="reports_restore"]').count(),0);const oldWrites=writes.length;await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:"detached"});assert.equal(writes.length,oldWrites);
 await page.locator('[data-va-action="permissions"]').first().click();await page.locator('[data-module-view="reports"]').check();await page.locator('[data-report="caixas"][data-rule="view"]').check();await page.locator('[data-report="caixas"][data-rule="create"]').check();await page.locator('[data-report="caixas"][data-rule="edit"]').selectOption("own");await page.locator('[data-report="caixas"][data-rule="download"]').check();
 await page.locator('[data-matrix-select]').selectOption("field");await page.locator('[data-module-action="area_status_field"]').check();await page.locator('[data-matrix-select]').selectOption("reports");assert.equal(await page.locator('[data-report="caixas"][data-rule="edit"]').inputValue(),"own");
 if(process.env.VITRA_MATRIX_SCREENSHOTS)await page.screenshot({path:'access-matrix-390.png'});
 await page.setViewportSize({width:1440,height:900});await page.waitForTimeout(100);assert(await page.locator('[data-matrix-nav]').isVisible());assert(await page.locator('#va-management-modal .va-modal').evaluate(e=>e.scrollWidth<=e.clientWidth+1));if(process.env.VITRA_MATRIX_SCREENSHOTS)await page.screenshot({path:'access-matrix-1440.png'});
 await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:'detached'});await page.locator('#va-notice:not([hidden])').waitFor();assert.equal(writes.at(-1).modules.reports,true);assert.deepEqual(writes.at(-1).reports.caixas,{view:true,create:true,edit:"own",download:true,share:false});assert.equal(writes.at(-1).reports.contentores.view,false);assert.equal(writes.at(-1).reports.titulacao.view,false);assert.deepEqual(writes.at(-1).actions,{area_status_field:true});assert.equal(Object.hasOwn(writes.at(-1).modules,"agenda"),false);assert.equal(users[1].module_access.agenda,true);assert.equal(users[1].action_access.agenda_copy,true);
 await page.locator('[data-va-action="permissions"]').first().click();
 const del=page.locator('[data-module-action="reports_delete_caixas"]');
 assert.equal(await del.isChecked(),false);
 assert.equal(await page.locator('[data-module-action="reports_delete_titulacao"]').isDisabled(),true);
 await del.check();await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:"detached"});
 assert.deepEqual(writes.at(-1).actions,{reports_delete_caixas:true});
 await page.locator('[data-va-action="permissions"]').first().click();assert.equal(await del.isChecked(),true);await del.uncheck();await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:"detached"});
 assert.deepEqual(writes.at(-1).actions,{reports_delete_caixas:false});

 await page.setViewportSize({width:390,height:844});
 await page.locator('[data-va-action="permissions"]').first().click();assert.equal(await page.locator('[data-report="caixas"][data-rule="edit"]').inputValue(),"own");await page.locator('[data-report="caixas"][data-rule="edit"]').selectOption("all");await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:'detached'});await page.locator('#va-notice:not([hidden])').waitFor();assert.deepEqual(Object.keys(writes.at(-1).reports),["caixas"]);assert.equal(writes.at(-1).reports.caixas.edit,"all");
 await page.locator('[data-va-action="permissions"]').first().click();await page.locator('[data-module-view="reports"]').uncheck();await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:'detached'});await page.locator('#va-notice:not([hidden])').waitFor();assert.equal(writes.at(-1).modules.reports,false);assert.deepEqual(writes.at(-1).reports,{});assert.equal(users[1].report_access.caixas.edit,"all");
 for(const action of ['edit','password','toggle','remove']){
  const more=page.locator('.va-person-more').first();if(!await more.evaluate(e=>e.open))await more.locator('summary').click();
  await page.locator('[data-va-action="'+action+'"]').first().click();const form=page.locator('#va-modal-form');await form.waitFor();
  if(action==='edit')await form.locator('[name="display_name"]').fill('Nome simulado');
  if(action==='password')await form.locator('[name="password"]').fill('senha-simulada-test');
  if(action==='remove')await form.locator('[name="confirm"]').fill('EXCLUIR');
  await form.locator('[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:'detached'});await page.locator('#va-notice:not([hidden])').waitFor();assert.equal(writes.at(-1).action,action==='edit'?'update':action);assert.equal(writes.at(-1).id,'2');
 }
 await page.locator('[data-va-tab="create"]').click();assert.equal(await page.locator('#va-create-form').isVisible(),true);assert.equal(await page.locator('.va-people').isVisible(),false);
 await page.locator('#va-create-form [name="display_name"]').fill('Pessoa Teste');await page.locator('#va-create-form [name="username"]').fill('pessoa.teste');await page.locator('#va-create-form [name="password"]').fill('senha-simulada-test');await page.locator('#va-create-form button').click();await page.waitForFunction(()=>document.querySelector('#va-notice')?.textContent.includes('cadastrado'));assert.equal(writes.at(-1).action,'create');
 await page.locator('[data-va-tab="account"]').click();assert.equal(await page.locator('#va-self-form').isVisible(),true);
 await page.locator('#va-self-form [name="current_password"]').fill('senha-simulada-test');await page.locator('#va-self-form button').click();await page.waitForFunction(()=>document.querySelector('#va-notice')?.textContent.includes('atualizada'));assert.equal(writes.at(-1).action,'self');
 await page.locator('[data-va-tab="account"]').click();
 await page.locator('#va-generate-recovery').click();await page.locator('#va-recovery-generate input').fill('senha-simulada-test');await page.locator('#va-recovery-generate button[type="submit"]').click();await page.locator('#va-recovery-value').waitFor();assert.equal(writes.at(-1).action,'recovery_generate');await page.locator('#va-done-recovery').click();
 await page.locator('[data-va-tab="history"]').click();assert.equal(await page.locator('#va-tab-history .va-table').isVisible(),true);assert.equal(await page.locator('.va-people').isVisible(),false);
 await page.locator('[data-va-tab="history"]').focus();await page.keyboard.press('Home');assert.equal(await page.locator('.va-people').isVisible(),true);
 await c.close();console.log('PASS Gestão: responsive 320–1920, matrix per module and report, atomic own/all, no change without save, grant/revoke, remaining tabs and keyboard navigation.');
}finally{await browser.close();server.close();}
