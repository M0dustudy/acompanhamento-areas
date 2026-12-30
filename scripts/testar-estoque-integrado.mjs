import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium,webkit} from 'playwright-core';
const root=process.cwd();
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer((req,res)=>{try{const p=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p));}catch{res.writeHead(500);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));const safari=process.env.VITRA_BROWSER==='webkit';if(!safari)assert(chrome,'Chrome/Chromium não encontrado');const browser=safari?await webkit.launch({headless:true}):await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
const users=[{id:'1',role:'master',enabled:true,display_name:'Carlos',username:'carlos.chagas'},{id:'2',role:'member',enabled:true,display_name:'Colaborador Exemplo',username:'colaborador.exemplo',last_login_at:'2026-12-27T17:00:00Z',module_access:{field:true,harvest:true,paused:true,finished:true,reception:true,titulation:true,stock:true,labels:false,agenda:true,performance:false},action_access:{agenda_copy:true}},{id:'3',role:'member',enabled:false,display_name:'Colaborador de teste',username:'colaborador.teste',module_access:{}}]; const profile={username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}};
const moduleCatalog = [['field','Campo'],['harvest','Colheita'],['paused','Áreas pausadas'],['finished','Áreas finalizadas'],['reception','Recepção'],['titulation','Titulação'],['stock','Estoque'],['labels','Conferência de etiquetas'],['agenda','Calendário de poda'],['performance','Índices de desempenho'],['reports','Relatórios'],['future_test','Módulo futuro de teste']].map(([key,label])=>({key,label}));
const actionCatalog = [['agenda_copy','Copiar agenda','Calendário de poda'],['reports_write','Registrar avaliações','Relatórios'],['reports_export','Exportar relatórios','Relatórios'],['reports_restore','Restaurar histórico','Relatórios']].map(([key,label,module_label])=>({key,label,module_label,description:'Ação simulada'}));
const writes=[];
async function setup(p,width=390,touch=true){
 const c=await browser.newContext({viewport:{width,height:844},hasTouch:touch,acceptDownloads:true,serviceWorkers:'block',permissions:safari?[]:['clipboard-read','clipboard-write']});
 await c.route('https://**.supabase.co/**',async route=>{const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});if(req.url().includes('/vitra-panorama-test')){const a=req.postDataJSON().action;const own=p.role==='master',allow=a==='stock-list'?(own||p.module_access?.stock!==false):a==='stock-index'?(own||p.module_access?.performance===true):own;const data=a==='stock-index'?{...fixture,rows:fixture.rows.map(r=>({id:r.id,inspectionId:r.inspectionId,date:r.date,time:r.time,finishedAt:r.finishedAt,evaluated:r.evaluated,evaluator:r.evaluator,boxes:r.boxes.map(b=>({kind:b.kind})),revision:r.revision}))}:fixture;return route.fulfill({status:allow?200:403,headers,contentType:'application/json',body:JSON.stringify(allow?data:{ok:false,message:'Sem autorização.'})});}let a,payload;try{payload=req.postDataJSON();a=payload?.action}catch{}if(a==='modules'||a==='actions'){const u=users.find(x=>x.id===payload.id);assert(u);const k=a==='modules'?'module_access':'action_access';u[k]={...u[k],...payload[a]};writes.push(payload);}const body=a==='login'?{ok:true,profile:p,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}}:a==='me'?{ok:true,profile:p}:a==='list'?{ok:true,users,module_catalog:moduleCatalog,action_catalog:actionCatalog}:a==='logs'?{ok:true,logs:[{username:'colaborador.exemplo',event:'login',occurred_at:'2026-12-27T17:00:00Z'}]}:{ok:true,events:[]};await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});});
 await c.route('https://download.paripassu.com.br/**',r=>r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/octet-stream',body:Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAQABADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDOoooqDzz/2Q==','base64')})); const page=await c.newPage();await page.goto(origin);await page.locator('#va-user').fill(p.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));return {c,page};
}


const photo='https://download.paripassu.com.br/public/clicq/1880/test/aplicacoes-de-questionario/00000000-0000-0000-0000-000000000001/sample.jpg';
const box=(i,kind,packer)=>({n:i,kind,fields:[[('4.2 (CAIXA '+i+') Embaladeira'),packer],['4.3 (CAIXA '+i+') - Peso fora do padrão.','Não'],['4.4 (CAIXA '+i+') - Quantidade de cumbucas / sacola baixo peso.','0'],['4.5 (CAIXA '+i+') - Quantidade de cumbucas / sacola peso alto.','0'],['4.6 (CAIXA '+i+') -Danos críticos',kind==='rejected'?'Bagas podres':'Nenhum'],['4.6 (CAIXA '+i+') -Danos críticos - Comentários',kind==='rejected'?'Bagas podres':'Nenhum'],['4.6 (CAIXA '+i+') -Danos críticos - Fotos',photo+', '+photo.replace('sample.jpg','sample2.jpg')],['4.7 (CAIXA '+i+') -Danos leves','Manchas'],['4.8 (CAIXA '+i+') -Resultado final',kind==='rejected'?'Reprovado':'Aprovado']]});
const samples=[18,19,19.8,undefined,20,21.2,19.4,19.6,20,18.5];
const rec={id:'test1',date:'2026-12-29',time:'13:24',producer:'307 B',producer2:'',variety:'Arra 15',variety2:'',lot:'28.952',pallet:'12609221 + 12609222',klass:'EXTRA',market:'Mercado interno',pack:'Cumbuca 5kg',boxType:'Parda',packing:'29/12/2026',pallets:5,sampled:5,evaluated:5,readings:samples.filter(Boolean),tempMin:1.9,boxes:[box(1,'rejected','2.611'),box(2,'rejected','2.399'),box(3,'rejected','2.445'),box(4,'rejected','2.451'),box(5,'approved','2.476')],issues:[],raw:[['1.6 TIPO EMBALAGEM - Comentários','OPEN PUNNET 4kg'],['2.1 Temperatura alta encontrada','NÃO'],['1.13 Espelho da caixa','SIM'],['1.13 Espelho da caixa - Fotos',Array.from({length:5},(_,i)=>photo.replace('sample.jpg','mirror'+i+'.jpg')).join(', ')],...samples.map((v,i)=>['3.1.1.'+(i+1)+' Brix '+String(i+1).padStart(2,'0')+' - Quantidade',v])],photoCount:6};
const mixed={...rec,id:'mixed',time:'10:30',producer:'307 B',producer2:'304 B',variety2:'BRS Vitória',raw:[...rec.raw,['1.10 LOTE - Comentários','Lote 2: 28953']]};
const fixture={ok:true,status:{last_success:'2026-12-29T14:00:00Z'},rows:[rec,mixed,...Array.from({length:12},(_,i)=>({...rec,id:'other'+i,date:i<8?'2026-12-29':'2026-12-28',time:'0'+(i%8+1)+':15',producer:i%2?'Fazenda Agroforte':'307 B',variety:'BRS Vitória',lot:'29.'+String(i+100),boxes:[box(1,i%2?'approved':'rejected','2.399')],evaluated:1,sampled:1}))]};

try {
 const make=(i,date,n,kinds,evaluator,start,finish,rev=1)=>({...rec,id:"p"+i,inspectionId:String(1234567+i),date,time:start,startedAt:date+"T"+start,finishedAt:date+"T"+finish,evaluated:n,evaluator,revision:rev,issues:[],boxes:kinds.map((k,j)=>box(j+1,k,"TESTE"))});
 fixture.rows=[make(1,"2026-12-30",3,["approved","approved","rejected"],"CQ01","10:00","10:15"),make(2,"2026-12-30",2,["restriction","approved"],"CQ 01","15:20","15:25"),make(3,"2026-12-29",4,["approved","approved","rejected","restriction"],"CQ02","08:00","08:15"),make(4,"2026-12-16",5,["approved","approved","approved","approved","approved"],"CQ02","08:00","08:15"),make(7,"2026-11-18",6,["approved","approved","restriction","rejected","rejected"],"CQ02","08:00","08:15")];
 const {c,page}=await setup(profile);
 await page.waitForFunction(()=>document.querySelector('[data-section="stock"] .kpi-total strong')?.textContent==="5");
 assert.equal(await page.locator("#va-panorama-test").count(),0);
 await page.locator('[data-section="stock"]').click();await page.locator('.vp-row').first().waitFor();assert.equal(await page.locator('#vitraKpis').isVisible(),false);
 assert.equal(await page.locator('[data-vp-count]').innerText(),"5");assert.equal(await page.locator('.vp-stats-context').count(),0);assert.equal((await page.locator('.vp-summary-reconcile').innerText()).trim(),'1 caixa sem resultado');assert(!(await page.locator(".vf-head").innerText()).includes("TESTE"));
 await page.locator('[data-id="p1"]').click();await page.locator('[data-tab="photos"]').click();
 const photo=page.locator('.vp-photo[data-ready="true"]').first();await photo.waitFor();await photo.click();await page.locator('.vp-zoom').waitFor();
 await page.waitForFunction(()=>new Promise(resolve=>{let r=indexedDB.open("vitra-panorama-private-v2",1);r.onsuccess=()=>{const t=r.result.transaction("owner","readonly"),q=t.objectStore("owner").get("vitra_panorama_opened_photos_v1");q.onsuccess=()=>{resolve(!!q.result);r.result.close()}}}));
 await page.locator('[data-vp="zoom-close"]').click();
 for(const w of [320,390,844,1366]){await page.setViewportSize({width:w,height:w===844?390:844});const d=await page.locator(".vp-main").evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth}));assert(d.scroll<=d.client+1,JSON.stringify(d));}
 await page.locator('[data-vp="home"]').click();assert.equal(await page.locator('#vitraKpis').isVisible(),true);await page.locator('.vip-kpi').click();await page.locator('[data-perf-period="month"]').click();
 assert.equal(await page.locator('[data-vip-total]').innerText(),"14","Dezembro inclui 16/12 anterior ao corte retirado");assert.equal(await page.locator('[data-perf-month] option').count(),2);
 await page.locator('[data-perf-month]').selectOption("2026-11");assert.equal(await page.locator('[data-vip-total]').innerText(),"6","Novembro disponível sem inventar meses");
 assert(await page.locator('[data-perf-step="-1"]').isDisabled());await page.locator('[data-perf-step="1"]').click();assert.equal(await page.locator('[data-vip-total]').innerText(),"14");
 await page.locator('[data-perf-period="week"]').click();
 assert.equal(await page.locator('[data-vip-total]').innerText(),"9");assert.equal(await page.locator('[data-vip-extra]').innerText(),"+1h extra");
 await page.locator(".vip-details summary").click();assert((await page.locator('.vip-detail-meta').innerText()).includes("9/9"));
 for(const w of [320,390,844,1366]){await page.setViewportSize({width:w,height:w===844?390:844});const d=await page.locator(".vip-card").evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth}));assert(d.scroll<=d.client+1,JSON.stringify(d));await page.screenshot({path:"official-indices-"+w+".png"});}
 await page.locator('[data-perf-period="day"]').click();assert.equal(await page.locator('[data-vip-total]').innerText(),"5");
 fixture.rows=[...fixture.rows,make(5,"2026-12-30",2,["approved","rejected"],"CQ02","11:00","11:12")];fixture.status.last_success="2026-12-30T14:30:00Z";
 await page.evaluate(()=>window.dispatchEvent(new Event("online")));await page.waitForFunction(()=>document.querySelector("[data-vip-total]")?.textContent==="7");
 assert.equal(await page.locator('[data-vip-total]').innerText(),"7");
 const snapshot=fixture.rows;fixture.rows=[...snapshot.slice(1),make(6,"2026-12-30",4,["approved","approved","approved","approved"],"CQ03","11:00","11:12")];fixture.status.last_success="2026-12-30T15:00:00Z";
 await page.evaluate(()=>window.dispatchEvent(new Event("online")));await page.waitForTimeout(1500);assert.equal(await page.locator('[data-vip-total]').innerText(),"7","Resposta do mesmo tamanho não pode substituir IDs históricos");
 fixture.rows=snapshot;fixture.status.last_success="2026-12-30T15:15:00Z";
 await c.setOffline(true);await page.waitForFunction(()=>document.documentElement.classList.contains("vitra-offline-mode"));
 await page.locator('.vip-back').click();await page.locator('[data-section="stock"]').click();await page.locator('[data-id="p1"]').click();
 await page.locator('[data-tab="photos"]').click();try{await page.locator('.vp-photo[data-ready="true"]').first().waitFor({timeout:12000});}catch(e){console.log("Offline photo diagnostic",await page.locator('.vp-photo').first().evaluate(el=>({text:el.textContent,ready:el.dataset.ready,attempted:el.dataset.attempted,offline:!navigator.onLine,img:!!el.querySelector("img")})));throw e;}await page.locator('.vp-photo[data-ready="true"]').first().click();await page.locator('.vp-zoom').waitFor();
 await page.locator('[data-vp="zoom-close"]').click();await page.locator('[data-vp="home"]').click();await page.locator('.vip-kpi').click();await page.locator('[data-vip-total]').waitFor();assert.equal(await page.locator('[data-vip-total]').innerText(),"7");await c.close();
 // independent access, even without label permission; authorize offline first access.
 const member={id:"m1",username:"test.member",display_name:"Membro",role:"member",enabled:true,module_access:{stock:true,performance:false,labels:false},action_access:{}};
 const m=await setup(member);await m.page.waitForFunction(()=>document.querySelector('[data-section="stock"] .kpi-total strong')?.textContent==="6");assert.equal(await m.page.locator('.vip-kpi').count(),0);
 await m.c.setOffline(true);await m.page.waitForFunction(()=>document.documentElement.classList.contains("vitra-offline-mode"));await m.page.locator('[data-section="stock"]').click();await m.page.locator('.vp-row').first().waitFor();assert.equal(await m.page.locator('[data-vp-count]').innerText(),"6");await m.c.close();
 const indexOnly={...member,id:"m2",username:"test.index",module_access:{stock:false,performance:true,labels:false}};
 const o=await setup(indexOnly);assert.equal(await o.page.locator('[data-section="stock"]').isVisible(),false);await o.page.locator('.vip-kpi').click();await o.page.locator('[data-vip-total]').waitFor();assert.equal(await o.page.locator('[data-vip-total]').innerText(),"11");await o.c.close();
 // Excess classifications must be reconciled independently of the declared quantity.
 fixture.rows=[
   make(8,"2026-12-29",2,["approved","approved","rejected"],"CQ01","10:00","10:15"),
   make(9,"2026-12-30",2,["rejected","approved","approved"],"CQ01","10:00","10:15"),
   make(10,"2026-12-28",2,["approved"],"CQ01","10:00","10:15")
 ];
 const reconcile=await setup(indexOnly);
 await reconcile.page.locator('.vip-kpi').click();await reconcile.page.locator('[data-vip-total]').waitFor();
 await reconcile.page.locator('[data-perf-period="week"]').click();
 await reconcile.page.locator('.vip-details summary').click();
 assert.equal((await reconcile.page.locator('[data-vip-total]').innerText()).trim(),"6");
 assert((await reconcile.page.locator('.vip-detail-meta').innerText()).includes("7 resultados informados"));
 const reconciliation=(await reconcile.page.locator('[data-perf-reconcile]').innerText()).trim();
 assert(reconciliation.includes("1 caixa sem resultado"));assert(reconciliation.includes("2 resultados excedentes"));
 await reconcile.page.locator('[data-perf-period="day"]').click();
 for(let i=0;i<2;i++){
   assert.equal((await reconcile.page.locator('[data-vip-total]').innerText()).trim(),"2");
   assert.equal((await reconcile.page.locator('.vip-quality-cell.vip-approved strong').innerText()).trim(),"2");
   assert.equal((await reconcile.page.locator('.vip-quality-cell.vip-rejected strong').innerText()).trim(),"1");
   assert((await reconcile.page.locator('[data-perf-reconcile]').innerText()).includes("1 resultado excedente"));
   if(i===0)await reconcile.page.locator('[data-perf-step="-1"]').click();
 }
 await reconcile.c.close();
 console.log("PASS official stock, isolated permissions, index refresh, responsive, prefetch and cached opened photos offline.");
 }finally{await browser.close();server.close();}
