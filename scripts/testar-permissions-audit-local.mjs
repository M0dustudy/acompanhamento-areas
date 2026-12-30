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
const users=[{id:'1',role:'master',enabled:true,display_name:'Carlos',username:'carlos.chagas'},{id:'2',role:'member',enabled:true,display_name:'Colaborador Exemplo',username:'colaborador.exemplo',last_login_at:'2026-12-27T17:00:00Z',module_access:{field:true,harvest:true,paused:true,finished:true,reception:true,titulation:true,stock:true,labels:false,agenda:true,performance:false,reports:false},action_access:{agenda_copy:true,unknown_future:true,reports_restore:true,reports_delete:true,reports_titulation:true}},{id:'3',role:'member',enabled:false,display_name:'Colaborador de teste',username:'colaborador.teste',module_access:{}}]; const profile={username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}};
const moduleCatalog = [['field','Campo'],['harvest','Colheita'],['paused','Áreas pausadas'],['finished','Áreas finalizadas'],['reception','Recepção'],['titulation','Titulação'],['stock','Estoque'],['labels','Conferência de etiquetas'],['agenda','Calendário de poda'],['performance','Índices de desempenho'],['reports','Relatórios'],['future_test','Módulo futuro de teste']].map(([key,label])=>({key,label}));
const actionCatalog = [['area_status','Alterar situação das áreas','Campo e colheita'],['label_save','Registrar conferências','Etiquetas'],['label_archive','Ocultar e restaurar conferências','Etiquetas'],['agenda_complete','Concluir avaliações','Calendário de poda'],['agenda_copy','Copiar agenda','Calendário de poda'],['reports_titulation','Acessar titulação','Relatórios'],['reports_write','Registrar avaliações','Relatórios'],['reports_export','Exportar relatórios','Relatórios'],['reports_restore','Restaurar histórico','Relatórios'],['reports_delete','Excluir relatórios','Relatórios'],['unknown_future','Futura ação sensível','Outros']].map(([key,label,module_label])=>({key,label,module_label,description:'Ação simulada'}));
const writes=[];
async function setup(p,width=390,touch=true){
 const c=await browser.newContext({viewport:{width,height:844},hasTouch:touch,acceptDownloads:true,serviceWorkers:'block',permissions:['clipboard-read','clipboard-write']});
 await c.route('https://**.supabase.co/**',async route=>{const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});let a,payload;try{payload=req.postDataJSON();a=payload?.action}catch{}if(a==='modules'||a==='actions'){const u=users.find(x=>x.id===payload.id);assert(u);if(a==='modules')assert(['field','harvest','paused','finished','reception','titulation','stock','labels'].every(k=>typeof payload.modules[k]==='boolean'));const k=a==='modules'?'module_access':'action_access';u[k]={...u[k],...payload[a]};writes.push(payload);}const body=a==='login'?{ok:true,profile:p,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}}:a==='me'?{ok:true,profile:p}:a==='list'?{ok:true,users,module_catalog:moduleCatalog,action_catalog:actionCatalog}:a==='logs'?{ok:true,logs:[{username:'colaborador.exemplo',event:'login',occurred_at:'2026-12-27T17:00:00Z'}]}:{ok:true,events:[]};await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});});
 const page=await c.newPage();await page.goto(origin);await page.locator('#va-user').fill(p.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));return {c,page};
}


try{
 const {c,page}=await setup(profile);
 await page.locator('.va-account summary').click();await page.locator('#va-mobile-access').click();
 await page.locator('[data-va-action="permissions"]').first().waitFor();
 assert.equal(await page.locator('[data-va-action="modules"],[data-va-action="actions"]').count(),0);
 assert.equal(await page.locator('.is-master-card [data-va-action="permissions"]').count(),0);
 await page.locator('[data-va-action="permissions"]').first().click();
 await page.locator('.va-permissions-dialog .va-perm-groups').waitFor();
 assert.equal(await page.locator('input[data-perm-kind="module"]').count(),12);
 assert.equal(await page.locator('input[data-perm-kind="action"]').count(),8);
 for(const key of ['reports_restore','reports_delete','unknown_future'])assert.equal(await page.locator('input[name="'+key+'"]').count(),0);
 assert.equal(await page.locator('input[name="agenda_copy"]').isChecked(),true);
 assert.equal(await page.locator('input[name="reports_titulation"]').isChecked(),true);
 assert.equal(await page.locator('input[name="reports"]').isChecked(),false);
 assert.equal(await page.locator('input[name="future_test"]').isChecked(),false);
 for(const width of [320,390,430,844,1366]){
  await page.setViewportSize({width,height:width===844?390:900});await page.waitForTimeout(100);
  const m=await page.locator('.va-permissions-dialog .va-modal').evaluate(e=>({w:e.clientWidth,s:e.scrollWidth,box:e.getBoundingClientRect(),viewport:innerWidth}));assert(m.s<=m.w+1,JSON.stringify(m));assert(m.box.left>=-1&&m.box.right<=m.viewport+1);
  await page.locator('.va-modal').evaluate(e=>e.scrollTop=0);await page.screenshot({path:'permission-'+width+'.png'});
  await page.locator('input[name="reports"]').scrollIntoViewIfNeeded();await page.screenshot({path:'permission-reports-'+width+'.png'});
 }
 // Unchanged form is a no-op; no hidden or future grants are written.
 await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:'detached'});assert.equal(writes.length,0);
 await page.locator('[data-va-action="permissions"]').first().click();await page.locator('input[name="agenda_copy"]').uncheck();await page.locator('input[name="reports"]').check();await page.locator('input[name="reports_write"]').check();
 await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:'detached'});await page.waitForTimeout(100);
 assert.equal(writes.length,3);assert.deepEqual(writes[0].actions,{agenda_copy:false});assert.equal(writes[1].modules.reports,true);assert(!Object.hasOwn(writes[1].modules,'future_test'));assert.deepEqual(writes[2].actions,{reports_write:true});
 assert.equal(users[1].action_access.reports_restore,true);assert.equal(users[1].action_access.reports_delete,true);assert.equal(users[1].action_access.unknown_future,true);assert.equal(users[1].action_access.reports_titulation,true);
 assert.equal(users[1].action_access.agenda_copy,false);assert.equal(users[1].module_access.reports,true);
 await page.locator('[data-va-action="permissions"]').first().click();await page.locator('input[name="reports"]').uncheck();await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:'detached'});assert.equal(writes.at(-1).modules.reports,false);assert.equal(users[1].action_access.reports_write,true);
 // Restricted user cannot open the owner-only management page or pilot.
 const restricted=await setup(users[1]);assert.equal(await restricted.page.locator('.va-access-dashboard').count(),0);assert.equal(await restricted.page.locator('#va-mobile-access').count(),0);assert.equal(await restricted.page.locator('#va-panorama-test').count(),0);assert.equal(await restricted.page.locator('.vf-report-kpi').count(),0);await restricted.c.close();
 // Authorized collaborator sees reports without any owner-only admin controls.
 const authorized={...users[1],module_access:{...users[1].module_access,reports:true},action_access:{...users[1].action_access,reports_restore:false,reports_delete:false}};
 const allowed=await setup(authorized);await allowed.page.locator('.vf-report-kpi').waitFor();assert.equal(await allowed.page.locator('#va-mobile-access').count(),0);assert.equal(await allowed.page.locator('#va-panorama-test').count(),0);await allowed.c.close();
 await c.close();console.log('PASS grouped permissions: 320/390/430/844 landscape/1366, 12 view fields (11 standard + future), 8 delegated actions, owner-only/unknown hidden, no-op no mutation, revoke→module→grant, future and hidden grants preserved, member visibility enforced');
} finally {await browser.close();server.close();}
