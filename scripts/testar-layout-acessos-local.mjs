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
const actionCatalog = [['agenda_copy','Copiar agenda','Calendário de poda'],['reports_write','Registrar avaliações','Relatórios'],['reports_export','Exportar relatórios','Relatórios'],['reports_restore','Restaurar histórico','Relatórios']].map(([key,label,module_label])=>({key,label,module_label,description:'Ação simulada'}));
const writes=[];
async function setup(p,width=390,touch=true){
 const c=await browser.newContext({viewport:{width,height:844},hasTouch:touch,acceptDownloads:true,serviceWorkers:'block',permissions:['clipboard-read','clipboard-write']});
 await c.route('https://**.supabase.co/**',async route=>{const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});let a,payload;try{payload=req.postDataJSON();a=payload?.action}catch{}if(a==='modules'||a==='actions'){const u=users.find(x=>x.id===payload.id);assert(u);const k=a==='modules'?'module_access':'action_access';u[k]={...u[k],...payload[a]};writes.push(payload);}const body=a==='login'?{ok:true,profile:p,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}}:a==='me'?{ok:true,profile:p}:a==='list'?{ok:true,users,module_catalog:moduleCatalog,action_catalog:actionCatalog}:a==='logs'?{ok:true,logs:[{username:'colaborador.exemplo',event:'login',occurred_at:'2026-12-27T17:00:00Z'}]}:{ok:true,events:[]};await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});});
 const page=await c.newPage();await page.goto(origin);await page.locator('#va-user').fill(p.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));return {c,page};
}

try {
 const {c,page}=await setup(profile);
 for(const width of [320,360,390,430,768,1024,1366,1920]){
  await page.setViewportSize({width,height:900});await page.waitForTimeout(250);
  await page.locator('.vf-report-kpi').waitFor();
  const m=await page.locator('#vitraKpis').evaluate(e=>{
   const cards=Array.from(e.querySelectorAll('.vitra-kpi:not([hidden])')).filter(x=>getComputedStyle(x).display!=='none');
   const rects=cards.map(x=>{const r=x.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,scroll:x.scrollWidth,client:x.clientWidth}});
   const icons=cards.map(x=>{const box=x.getBoundingClientRect(),glyph=x.querySelector('.kpi-icon').getBoundingClientRect(),label=x.querySelector('.kpi-heading small,.vag-kpi-copy,.vip-kpi-label,.vf-report-label'),title=label.getBoundingClientRect();return {offset:glyph.left-box.left,width:glyph.width,height:glyph.height,overlap:title.left<glyph.right-1,clipped:label.scrollWidth>label.clientWidth+2||title.right>box.right+1}});const r=e.getBoundingClientRect();let rows={};for(const x of rects){(rows[Math.round(x.y)]??=[]).push(x);}
   return {rects,icons,rows:Object.values(rows).map(rr=>({n:rr.length,center:Math.abs((rr[0].x+rr.at(-1).x+rr.at(-1).w)/2-(r.x+r.width/2))})),page:document.documentElement.scrollWidth,viewport:innerWidth};
  });
  console.log('home',width,JSON.stringify(m.rows),m.rects.map(x=>[Math.round(x.w),Math.round(x.h)]));
  assert(m.page<=m.viewport+2);assert(m.icons.every(i=>Math.abs(i.offset-m.icons[0].offset)<=1&&Math.abs(i.width-m.icons[0].width)<=1&&Math.abs(i.height-m.icons[0].height)<=1&&!i.overlap&&!i.clipped),JSON.stringify(m.icons));assert(m.rows.every(r=>r.n<=(width<=900?2:3)&&r.center<3));assert(m.rects.every(r=>r.scroll<=r.client+2));assert(Math.max(...m.rects.map(x=>x.w))-Math.min(...m.rects.map(x=>x.w))<2);assert(Math.max(...m.rects.map(x=>x.h))-Math.min(...m.rects.map(x=>x.h))<2);
  if(width===390||width===1366)await page.screenshot({path:'new-home-'+width+'.png'});
 }

 // Alteração da quantidade de módulos visíveis, sem reordenar nem inserir espaços.
 await page.setViewportSize({width:390,height:900});await page.waitForTimeout(250);
 for(const n of [1,2,3,5,7,9]){
  const result=await page.locator('#vitraKpis').evaluate((e,n)=>{const cards=[...e.querySelectorAll('.vitra-kpi')];cards.forEach((x,i)=>x.hidden=i>=n);
   const visible=cards.filter(x=>!x.hidden);const row=visible.filter(x=>Math.abs(x.getBoundingClientRect().top-visible.at(-1).getBoundingClientRect().top)<1);
   const first=row[0].getBoundingClientRect(),last=row.at(-1).getBoundingClientRect(),host=e.getBoundingClientRect();
   return {visible:visible.length,center:Math.abs((first.left+last.right)/2-(host.left+host.width/2))};
  },n);assert.equal(result.visible,n);assert(result.center<2);
 }
 await page.locator('#vitraKpis').evaluate(e=>e.querySelectorAll('.vitra-kpi').forEach(x=>x.hidden=false));
 // Nos módulos operacionais, a navegação por cartões deve continuar acessível em celular.
 for(const section of ['acomp','colh','pausa','fim','stock','external-reception']){
   await page.locator('#vitraKpis [data-section="'+section+'"]').click();
   await page.waitForFunction(()=>!!document.querySelector('#panel')?.innerText.trim());
 }
 await page.evaluate(()=>showHome());
 await page.locator('.va-account summary').click();
 
 await page.locator('#va-mobile-access').click();
 await page.locator('.va-management .va-table').first().waitFor();
 for(const width of [320,360,390,430,768,1024,1366,1920]){
  await page.setViewportSize({width,height:900});await page.waitForTimeout(250);
  const m=await page.locator('.va-management').evaluate(e=>({w:e.getBoundingClientRect().width,scroll:e.scrollWidth,client:e.clientWidth,page:document.documentElement.scrollWidth,viewport:innerWidth,btns:Array.from(e.querySelectorAll('[data-va-action]')).map(x=>{let r=x.getBoundingClientRect();return {left:r.left,right:r.right,height:r.height}})}));
  console.log('management',width,m.page,m.scroll,m.client,m.btns.length);
  assert(m.page<=m.viewport+2); assert(m.scroll<=m.client+2); assert(m.btns.every(x=>x.left>=-1&&x.right<=m.viewport+1&&x.height>=40));assert.equal(m.btns.length,12);
  if(width===390||width===1366){await page.locator('.va-table').first().scrollIntoViewIfNeeded();await page.screenshot({path:'new-access-'+width+'.png'});}
  await page.locator('[data-va-action="modules"]').first().click();await page.locator('#va-management-modal .va-modal').waitFor();
  const dialog=await page.locator('#va-management-modal .va-modal').evaluate(e=>({w:e.clientWidth,scroll:e.scrollWidth,h:e.clientHeight,viewport:innerHeight}));
  assert(dialog.scroll<=dialog.w+1);assert(dialog.h<=dialog.viewport);await page.locator('#va-cancel').click();
 }
 // Testar concessão/revogação simuladas: nenhum pedido é enviado ao servidor real.
 await page.setViewportSize({width:390,height:900});
 await page.locator('[data-va-action="modules"]').first().click();
 assert.equal(await page.locator('input[name="reports"]').isChecked(),false);
 assert.equal(await page.locator('input[name="future_test"]').isChecked(),false);
 assert.equal(await page.locator('input[name="agenda"]').isChecked(),true);
 await page.locator('input[name="reports"]').check();
 await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:'detached'});
 await page.waitForFunction(()=>!document.querySelector('#va-management-modal'));
 assert.equal(writes.at(-1).modules.reports,true);assert.equal(writes.at(-1).modules.agenda,true);assert.equal(writes.at(-1).modules.future_test,false);
 await page.locator('[data-va-action="actions"]').first().click();assert.equal(await page.locator('input[name="reports_write"]').isChecked(),false);assert.equal(await page.locator('input[name="agenda_copy"]').isChecked(),true);
 await page.locator('input[name="reports_write"]').check();await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:'detached'});
 assert.equal(writes.at(-1).actions.reports_write,true);assert.equal(writes.at(-1).actions.reports_export,false);assert.equal(writes.at(-1).actions.agenda_copy,true);
 await page.locator('[data-va-action="modules"]').first().click();await page.locator('input[name="reports"]').uncheck();await page.locator('#va-modal-form button[type="submit"]').click();await page.locator('#va-management-modal').waitFor({state:'detached'});assert.equal(writes.at(-1).modules.reports,false);assert.equal(writes.at(-1).modules.agenda,true);
 await c.close();console.log('PASS responsive home and access management, grant and revoke, preserve preexisting permissions');
} finally {await browser.close();server.close();}
