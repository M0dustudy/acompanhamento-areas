import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFileSync,existsSync,statSync} from "node:fs";
import {resolve,extname} from "node:path";
import {chromium} from "playwright-core";
const root=process.cwd(),types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css",".svg":"image/svg+xml",".webmanifest":"application/manifest+json"};
const server=createServer((req,res)=>{try{const p=decodeURIComponent(new URL(req.url,"http://localhost").pathname);const f=resolve(root,"."+(p==="/"?"/index.html":p));if(!f.startsWith(root+"/")||!existsSync(f)||!statSync(f).isFile()){res.writeHead(404);return res.end()}res.writeHead(200,{"Content-Type":types[extname(f)]||"application/octet-stream"});res.end(readFileSync(f))}catch{res.writeHead(500);res.end()}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port;
const chrome=[process.env.CHROME_BIN,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium","/opt/google/chrome/chrome"].find(p=>p&&existsSync(p));
const browser=await chromium.launch({headless:true,executablePath:chrome,args:["--no-sandbox","--disable-dev-shm-usage"]});
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"POST,OPTIONS"};
const moduleCatalog=[["field","Campo"],["harvest","Colheita"],["paused","Áreas pausadas"],["finished","Áreas finalizadas"],["reception","Recepção"],["titulation","Titulação"],["stock","Estoque"],["labels","Conferência de etiquetas"],["agenda","Calendário de poda"],["performance","Índices de desempenho"],["reports","Relatórios"]].map(([key,label])=>({key,label}));
const actionCatalog=[["area_status","Alterar situação"],["label_save","Registrar conferências"],["label_archive","Arquivar conferências"],["agenda_complete","Concluir avaliações"],["agenda_copy","Copiar programação"],["reports_titulation","Brix e acidez"],["reports_write","Registrar avaliações"],["reports_export","Copiar relatório"],["reports_restore","Restaurar histórico"]].map(([key,label])=>({key,label}));
async function setup(role,granted=false){
 const ctx=await browser.newContext({viewport:{width:1366,height:900},serviceWorkers:"block"});
 let profile={id:role+"-fixture",username:role,display_name:"Teste",role,enabled:true,module_access:granted?{performance:true}:{},action_access:{}};
 const session={access_token:"fixture-token",refresh_token:"fixture-refresh",expires_at:9999999999};
 let members=[{id:"member-fixture",role:"member",enabled:true,username:"membro",display_name:"Colaborador",module_access:{field:true,harvest:true,paused:true,finished:true,reception:true,titulation:true,stock:true,labels:false,agenda:true},action_access:{agenda_copy:true}}],moduleWrite;
 await ctx.route("https://**.supabase.co/**",async route=>{
  const req=route.request();if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
  let payload;try{payload=req.postDataJSON()}catch{};let a=payload?.action;
  if(a==="modules"){moduleWrite=payload.modules;members[0].module_access={...members[0].module_access,...payload.modules};}
  const body=req.url().includes("/vitra-areas")?{ok:true,events:[],can_change:true}:req.url().includes("/vitra-agenda")?{ok:true,current_week:"2026-12-14",calendar:{id:"fixture",first_week:"2026-12-14",last_harvest:"2027-01-04",area_count:0},cycles:[],checks:[],can_edit:true,can_copy:true}:a==="login"?{ok:true,profile,session}:{ok:true,profile,users:members,logs:[],module_catalog:moduleCatalog,action_catalog:actionCatalog};
  await route.fulfill({status:200,headers,contentType:"application/json",body:JSON.stringify(body)});
 });
 const page=await ctx.newPage();let errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(origin,{waitUntil:"domcontentloaded"});await page.locator("#va-user").fill(role);await page.locator("#va-password").fill("fixture-test");await page.locator("#va-submit").click();await page.waitForFunction(()=>!document.documentElement.classList.contains("va-locked"));
 return {ctx,page,errors,grant(v){profile={...profile,module_access:{performance:v}}},getWrite:()=>moduleWrite,getMember:()=>members[0]};
}

try{
 const m=await setup("master");const p=m.page,card=p.locator(".vip-card");
 const tile=p.locator("#vitraKpis .vip-kpi");
 await tile.waitFor({state:"visible"});assert.equal(await card.count(),0,"Painel fechado na entrada");
 for(const width of [320,360,390,412,768,1024,1366,1920]){
  await p.setViewportSize({width,height:900});await p.waitForTimeout(60);
  const g=await tile.evaluate(el=>{
   const a=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect(),t=el.querySelector(".vip-kpi-label").getBoundingClientRect(),i=el.querySelector(".kpi-icon").getBoundingClientRect();
   const cards=[...el.parentElement.querySelectorAll(".vitra-kpi:not([hidden])")].filter(x=>getComputedStyle(x).display!=="none"&&!x.querySelector('.kpi-total')).map(x=>x.getBoundingClientRect());
   const row=cards.filter(x=>Math.abs(x.top-a.top)<1),left=Math.min(...row.map(x=>x.left)),right=Math.max(...row.map(x=>x.right));
   return {equal:row.every(x=>Math.abs(x.width-a.width)<2&&Math.abs(x.height-a.height)<2),center:Math.abs((left+right)/2-(b.left+b.width/2))<3,cols:row.length,height:a.height,labelOverlap:t.top<i.bottom-1,iconCenter:Math.abs((i.left+i.right-a.left-a.right)/2)<2,overflow:el.scrollWidth>el.clientWidth+2||el.querySelector(".vip-kpi-label").scrollWidth>el.querySelector(".vip-kpi-label").clientWidth+2};
  });
  assert(g.equal&&g.center&&g.cols<=(width<360?2:3)&&g.height>=44&&g.height<=130&&!g.labelOverlap&&g.iconCenter&&!g.overflow,"Atalho de desempenho responsivo "+width+" "+JSON.stringify(g));
 }
 await p.setViewportSize({width:360,height:900});const tileShot=await tile.screenshot({type:"jpeg",quality:78});console.log("VIP_TILE_360 "+tileShot.toString("base64"));await tile.click();await card.waitFor({state:"visible"});assert.equal(await p.locator("#vitraKpis").isVisible(),false);await card.locator("[data-perf-period=day]").click();await card.locator("input[type=date]").fill("2026-12-18");assert.equal(await card.locator("[data-vip-total]").innerText(),"33");
 assert.equal(await card.locator("[data-vip-rate]").innerText(),"2,58");assert.equal(await card.locator("[data-vip-daily]").innerText(),"33");assert.equal(await card.locator(".vip-foot").count(),0);
 await card.locator(".vip-details>summary").click();assert.equal(await card.locator(".vip-approved strong").innerText(),"16");assert.equal(await card.locator(".vip-restricted strong").innerText(),"1");assert.equal(await card.locator(".vip-rejected strong").innerText(),"16");assert((await card.locator(".vip-detail-meta").innerText()).includes("11 relatórios"));
 await card.locator(".vip-details>summary").click();
 await card.locator("input[type=date]").fill("2026-12-17");assert.equal(await card.locator("[data-vip-total]").innerText(),"43");
 assert.equal(await card.locator("[data-vip-rate]").innerText(),"3,36");
 await card.locator("[data-perf-period=week]").click();const expectedWeek=await p.evaluate(()=>{const rows=stockData.filter(x=>/^(17|18|19|20)\/12\/2026$/.test(x.date));return {total:rows.reduce((s,x)=>s+(Number(x.sourceIdentification?.quantidadeCaixasAvaliadas)||x.boxDetails?.length||x.boxes.length),0),days:new Set(rows.map(x=>x.date)).size}});assert.equal(await card.locator("[data-vip-total]").innerText(),expectedWeek.total.toLocaleString("pt-BR"));assert.equal(await card.locator("[data-vip-daily]").innerText(),(expectedWeek.total/expectedWeek.days).toLocaleString("pt-BR",{maximumFractionDigits:1}));
 await card.locator("[data-perf-period=month]").click();const expectedMonth=await p.evaluate(()=>stockData.filter(x=>x.date.endsWith("/12/2026")&&Number(x.date.slice(0,2))>=17).reduce((s,x)=>s+(Number(x.sourceIdentification?.quantidadeCaixasAvaliadas)||x.boxDetails?.length||x.boxes.length),0));assert.equal(await card.locator("[data-vip-total]").innerText(),expectedMonth.toLocaleString("pt-BR"));
 await card.locator("[data-perf-period=day]").click();await card.locator("input[type=date]").fill("2026-12-18");
 await card.locator(".vip-details>summary").click();
 for(const width of [320,360,390,412,768,1024,1366,1920]){
  await p.setViewportSize({width,height:900});await p.waitForTimeout(80);
  const titleContrast=await card.locator(".vip-head").evaluate(e=>{
   const style=getComputedStyle(e),color=getComputedStyle(e.querySelector("h2")).color;
   const rgb=color.match(/\d+/g).slice(0,3).map(x=>Number(x)/255);
   const lum=rgb.map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
   return {background:style.backgroundImage,position:style.position,tag:e.tagName,text:color,contrast:(.92+.05)/(lum+.05)};
  });
  assert(titleContrast.background==="none"&&titleContrast.position==="static"&&titleContrast.tag==="DIV"&&titleContrast.contrast>=4.5,"Cabeçalho do painel "+width+" "+JSON.stringify(titleContrast));
  const layout=await card.evaluate(e=>({page:document.documentElement.scrollWidth,width:innerWidth,card:e.getBoundingClientRect().width,scroll:e.scrollWidth,client:e.clientWidth,overflow:[...e.querySelectorAll("strong,button,.vip-date,.vip-person,.vip-metric,.vip-volume,.vip-quality-cell,.vip-detail-meta")].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>[x.className,x.textContent,x.scrollWidth,x.clientWidth])}));
  const quality=await card.evaluate(e=>{
   const box=x=>x.getBoundingClientRect(),cx=x=>box(x).x+box(x).width/2,cy=x=>box(x).y+box(x).height/2;
   const rows=[...e.querySelectorAll(".vip-metrics,.vip-quality-grid")].map(g=>[...g.children]);
   return rows.every(cells=>cells.every(x=>["span","strong"].every(s=>Math.abs(cx(x)-cx(x.querySelector(s)))<2&&cells.filter(k=>Math.abs(box(k).top-box(x).top)<1).every(k=>Math.abs(cy(x.querySelector(s))-cy(k.querySelector(s)))<2))));
  });
  assert(quality,"Alinhamento dos rótulos e números (eixos horizontal e vertical) "+width);
  const tableAligned=await card.evaluate(e=>[...e.querySelectorAll(".vip-person:not(.vip-person-head)")].every(row=>{const cells=[...row.children].slice(1);const y=x=> (x.querySelector("strong")||x).getBoundingClientRect().top;return cells.every(x=>Math.abs(y(x)-y(cells[0]))<2)}));
  assert(tableAligned,"Alinhamento da linha numérica por avaliador "+width);
  assert(layout.page<=layout.width+2&&layout.scroll<=layout.client+2&&layout.overflow.length===0,"Layout "+width+" "+JSON.stringify(layout));
  
  console.log("OK",width);
 }
 await p.evaluate(()=>{window.__perfTestStock=stockData.slice();stockData.splice(0,stockData.length,...Array.from({length:12},(_,i)=>({id:"fixture-"+i,date:"18/12/2026",evaluator:i<5?"CQ 01":"CQ 02",evaluatedBoxes:i<5?2:3,time:i<2?"15:40":"12:00",results:Array.from({length:i<5?2:3},(_,j)=>(i+j)%4===0?"Reprovada":(i+j)%7===0?"Aprovada com restrição":"Aprovada"),boxes:[]})));showHome();});
 await tile.click();await card.waitFor({state:"visible"});assert((await card.locator("[data-vip-extra]").innerText()).includes("+1h extra"));await card.locator(".vip-details>summary").click();
 for(const width of [360,1366]){await p.setViewportSize({width,height:900});const jpg=await card.screenshot({type:"jpeg",quality:72});console.log("VIP_VISUAL_"+width+" "+jpg.toString("base64"));}
 await p.evaluate(()=>{stockData.splice(0,stockData.length,...window.__perfTestStock);delete window.__perfTestStock;showHome();});
 await p.setViewportSize({width:1366,height:900});
 await p.locator(".vip-nav").click();await p.locator("#panel>.vip-card").waitFor({state:"visible"});assert.equal(await p.locator("#panel>.vip-card [data-vip-total]").innerText(),"33");
 await card.locator(".vip-back").click();await tile.waitFor({state:"visible"});assert.equal(await card.count(),0);
 // Existing modules are still reachable and unchanged.
 for(const status of ["acomp","colh","pausa","fim"]){await p.evaluate(s=>ps(s),status);await p.locator("#selectedArea .area-information").waitFor({state:"visible"});assert.equal(await p.locator(".vip-card").count(),0)}
 await p.evaluate(()=>{stockOpen=true;stockDetail=false;renderStock()});assert.equal(await p.locator("#panel .stockpanel").count(),1);await p.evaluate(()=>renderExternalReception());assert((await p.locator("#panel").innerText()).includes("RECEPÇÃO DE PRODUTORES EXTERNOS"));
 await p.evaluate(()=>showHome());await tile.waitFor({state:"visible"});assert.equal(await card.count(),0);
 // Management checkbox is available for master and preserves independent grant.
 await p.locator(".vitra-desktop-header .va-account-toggle").click();await p.locator("#va-mobile-access").click();await p.locator('[data-va-action="permissions"]').first().click();
 assert.equal(await p.locator('input[name="performance"]').isChecked(),false);assert.equal(await p.locator('input[name="agenda"]').isChecked(),true);assert.equal(await p.locator('input[name="agenda_copy"]').isChecked(),true);
 await p.locator('#va-modal-form button[type=submit]').click();await p.locator('#va-management-modal').waitFor({state:"detached"});assert.equal(m.getWrite(),undefined);
 await p.locator('[data-va-action="permissions"]').first().click();await p.locator('input[name="performance"]').check();await p.locator('#va-modal-form button[type=submit]').click();await p.locator('#va-management-modal').waitFor({state:"detached"});
 assert.equal(m.getWrite()?.performance,true);assert.equal(Object.hasOwn(m.getWrite(),"agenda"),false);assert.equal(m.getMember().module_access.agenda,true);assert.equal(m.getMember().action_access.agenda_copy,true);
 assert.deepEqual(m.errors,[]);await m.ctx.close();
 const denied=await setup("member");assert.equal(await denied.page.locator(".vip-card,.vip-nav,.vip-kpi").count(),0);assert.equal(await denied.page.evaluate(()=>VITRA_MODULE_ALLOWED("performance")),false);
 await denied.ctx.setOffline(true);await denied.page.waitForFunction(()=>document.documentElement.classList.contains("vitra-offline-mode"));assert.equal(await denied.page.locator(".vip-card,.vip-nav,.vip-kpi").count(),0);assert.equal(await denied.page.evaluate(()=>VITRA_MODULE_ALLOWED("performance")),false);await denied.ctx.close();
 const delegated=await setup("member",true);await delegated.page.locator(".vip-kpi").waitFor({state:"visible"});assert.equal(await delegated.page.locator(".vip-card").count(),0);await delegated.page.locator(".vip-kpi").click();await delegated.page.locator("#panel>.vip-card").waitFor({state:"visible"});
 await delegated.page.locator("[data-perf-period=day]").click();await delegated.page.locator("input[type=date]").fill("2026-12-18");
 const total=await delegated.page.locator("[data-vip-total]").innerText();
 await delegated.ctx.setOffline(true);await delegated.page.waitForFunction(()=>document.documentElement.classList.contains("vitra-offline-mode"));
 assert.equal(await delegated.page.locator("[data-vip-total]").innerText(),total,"Painel aberto não deve sumir quando a conexão cai");
 assert((await delegated.page.locator(".vip-heading p").innerText()).includes("offline"));
 await delegated.page.locator(".vip-back").click();await delegated.page.locator(".vip-kpi").click();assert.equal(await delegated.page.locator("[data-vip-total]").innerText(),total);
 await delegated.page.locator("[data-perf-period=week]").click();await delegated.page.locator("[data-perf-period=month]").click();
 delegated.grant(false);await delegated.ctx.setOffline(false);await delegated.page.evaluate(()=>window.dispatchEvent(new Event("focus")));await delegated.page.waitForFunction(()=>!document.querySelector(".vip-card,.vip-nav,.vip-kpi"));assert.equal(await delegated.page.evaluate(()=>VITRA_MODULE_ALLOWED("performance")),false);
 await delegated.ctx.setOffline(true);await delegated.page.waitForFunction(()=>document.documentElement.classList.contains("vitra-offline-mode"));assert.equal(await delegated.page.locator(".vip-card,.vip-nav,.vip-kpi").count(),0);
 assert.deepEqual(delegated.errors,[]);await delegated.ctx.close();
 console.log("PASS: dias, semana, mês, 8 larguras, navegação, visualização mestre/membro, delegação/revogação (API simulada).");
}finally{await browser.close();server.close()}
