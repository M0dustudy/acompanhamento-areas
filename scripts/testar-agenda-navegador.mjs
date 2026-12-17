import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFileSync,existsSync,statSync} from "node:fs";
import {resolve,extname} from "node:path";
import {chromium} from "playwright-core";
const root=process.cwd(),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".webmanifest":"application/manifest+json"};
const sourceFiles=["vitra-agenda.js","vitra-agenda.css","vitra-access.js","vitra-access.css","index.html"];
const [agendaJS,agendaCSS,accessJS,accessCSS,html]=sourceFiles.map(f=>readFileSync(f,"utf8"));
assert(accessJS.startsWith(agendaJS),"Agenda precisa integrar o JS entregue ao APK instalado");
assert(accessCSS.endsWith(agendaCSS),"Agenda precisa integrar o CSS entregue ao APK instalado");
assert(!/src="[^"]*vitra-agenda\.js|href="[^"]*vitra-agenda\.css/.test(html),"APK instalado não solicita arquivos novos");
// Rotina assemble da versão Android existente, com a lista fixa de recursos.
const CSS=["vitra-access.css","vitra-labels-smart.css","vitra-areas.css"];
const JS=["vitra-access-config.js","vitra-access.js","vitra-areas.js","vitra-labels-smart.js"];
const nativeFiles=Object.fromEntries(["index.html",...CSS,...JS].map(f=>[f,readFileSync(f,"utf8")]));
let location;
function assemble(fetched){
 let html=fetched["index.html"];
 if(typeof html!=="string"||!html.includes("const A=")||!html.includes("const stockData=")||!html.includes("const titulacaoRuas="))throw Error("Publicação incompleta");
 const cssFound=new Set(),jsFound=new Set();
 html=html.replace(/<link\b[^>]*rel="stylesheet"[^>]*href="\.\/([^"?]+)(?:\?[^"]*)?"[^>]*>/gi,(tag,name)=>{
  if(!CSS.includes(name))return tag;
  cssFound.add(name);
  return '<style data-vitra-mobile="'+name+'">'+fetched[name].replace(/<\/style/gi,"<\\/style")+"</style>";
 });
 html=html.replace(/<script\b[^>]*src="\.\/([^"?]+)(?:\?[^"]*)?"[^>]*><\/script>/gi,(tag,name)=>{
  if(["vitra-auto-update.js","vitra-offline.js"].includes(name))return "";
  if(!JS.includes(name))return tag;
  jsFound.add(name);
  return "";
 });
 if(cssFound.size!==CSS.length||jsFound.size!==JS.length)throw Error("Recursos do site não correspondem à versão atual. Dados anteriores mantidos.");
 const close="</scr"+"ipt>";
 const inline=JS.map(name=>{
  let source=fetched[name];
  // A autenticação oficial já implementa autorização offline persistente.
  // Nunca depender de trechos literais de implementação ou desativar validação.
  if(name==="vitra-access.js"&&(!source.includes("vitra_offline_access_v1")||!source.includes("vitra_access_device_session_v1")))throw Error("Versão sem autorização offline compatível");
  return '<script data-vitra-mobile="'+name+'">'+source.replace(/<\/script/gi,"<\\/script")+close;
 }).join("\n");
 html=html.replace(/<head>/i,'<head><base href="'+location.origin+'/"><style>#va-update-data{display:none!important}html{overscroll-behavior-y:contain}</style>');
 if(!html.includes("</body>"))throw Error("Página VITRA incompleta");
 return html.replace(/<\/body>/i,inline+"</body>");
}

const server=createServer((req,res)=>{
 try{const p=decodeURIComponent(new URL(req.url,"http://localhost").pathname);if(p==="/native-snapshot"){res.writeHead(200,{"Content-Type":"text/html","Cache-Control":"no-store"});return res.end(assemble(nativeFiles));}const f=resolve(root,"."+(p==="/"?"/index.html":p));if(!f.startsWith(root+"/")||!existsSync(f)||!statSync(f).isFile()){res.writeHead(404);return res.end();}res.writeHead(200,{"Content-Type":types[extname(f)]||"application/octet-stream","Cache-Control":"no-store"});res.end(readFileSync(f));}catch{res.writeHead(500);res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port;location={origin};
const chrome=[process.env.CHROME_BIN,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium"].find(p=>p&&existsSync(p));
const browser=await chromium.launch({headless:true,executablePath:chrome,args:["--no-sandbox","--disable-dev-shm-usage"]});
const plus=(s,n)=>{const d=new Date(s+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
// Exclusivamente dados fictícios: nunca publicar as previsões privadas em testes ou logs.
const base="2026-12-14",id="fixture";
const cycles=[[7,3],[14,1],[21,4],[28,2]].flatMap(([n,num],g)=>Array.from({length:num},(_,i)=>{
 const h=plus(base,n),area=String(900+g*10+i)+"A",pruning_date=plus(h,-112);
 return {id:id+":"+area+":"+pruning_date,calendar_id:id,area,variety:i%2?"Vitória":"Arra 15",source_label:"TESTE",pruning_date,harvest_date:h,cycle_days:112,source_page:1,source_row:g+1};
}));
const calendar={id,source_file:"CALENDARIO FICTICIO.pdf",published_on:base,first_week:base,last_harvest:plus(base,28),row_count:4,area_count:cycles.length};
const session={access_token:"fixture-token",refresh_token:"fixture-refresh",expires_at:9999999999};
async function setup(role,view,edit,{native=false,shared=null,actor="Teste",copyState=null,moduleOverrides={}}={}){
 const ctx=await browser.newContext({viewport:{width:412,height:900},serviceWorkers:"block",hasTouch:native,permissions:["clipboard-read","clipboard-write"]});
 const profile={id:"fixture",username:"teste",display_name:actor,role,enabled:true,module_access:{agenda:view,field:true,harvest:true,paused:true,finished:true,reception:true,stock:true,titulation:true,labels:false,...moduleOverrides},action_access:{agenda_complete:edit}};
 let week=base,checks=shared||new Map(),requests=0;
 const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"POST,OPTIONS"};
 await ctx.route("https://**.supabase.co/**",async route=>{
  const req=route.request(),send=(body,status=200)=>route.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(body)});
  if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
  const b=req.postDataJSON()||{},url=req.url(),action=b.action;
  if(url.includes("/vitra-access"))return send(action==="me"?{ok:true,profile}:action==="login"?{ok:true,profile,session}:{ok:true,users:[],logs:[],action_catalog:[]});
  if(url.includes("/vitra-areas"))return send({ok:true,events:[],can_change:false});
  if(url.includes("/vitra-agenda")){
   requests++;
   if(profile.role!=="master"&&profile.module_access.agenda!==true)return send({ok:false,message:"Acesso negado"},403);
   const canEdit=profile.role==="master"||profile.action_access.agenda_complete===true;
   if(action==="list")return send({ok:true,calendar,cycles,checks:[...checks.values()],current_week:week,can_edit:canEdit,can_copy:profile.role==="master"||copyState?.allowed===true,can_manage_copy:profile.role==="master"});
   if(action==="copy_permissions"&&profile.role==="master")return send({ok:true,users:[{id:"fixture-copy-user",username:"colaborador",name:"Colaborador",enabled:true,can_view:true,can_copy:copyState?.allowed===true}]});
   if(action==="set_copy_permission"&&profile.role==="master"&&copyState){copyState.allowed=b.allowed;return send({ok:true,permission:{id:b.user_id,can_copy:b.allowed}});}
   if(action==="set"&&canEdit){const check={cycle_id:b.cycle_id,stage:b.stage,completed:b.completed,actor_name:actor,changed_at:"2026-12-17T09:00:00Z"};checks.set(b.cycle_id+":"+b.stage,check);return send({ok:true,check});}
   return send({ok:false,message:"Sem permissão"},403);
  }
  return send({ok:true});
 });
 const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(origin+(native?"/native-snapshot":""));await page.locator("#va-user").fill("teste");await page.locator("#va-password").fill("senha-de-teste");await page.locator("#va-submit").click();
 await page.waitForFunction(()=>window.VITRA_MODULE_ALLOWED&&!document.documentElement.classList.contains("va-locked"));
 return {ctx,page,profile,errors,setWeek:w=>week=w,requests:()=>requests};
}

async function checkDashboard(page,width,{active=false,snapshot=false}={}){
 await page.setViewportSize({width,height:1000});
 const result=await page.locator("#vitraKpis").evaluate(root=>{
  const b=root.getBoundingClientRect(),visible=[...root.querySelectorAll(":scope > .vitra-kpi")].filter(el=>el.getClientRects().length);
  const items=visible.filter(el=>!el.classList.contains("vag-kpi"));
  const tile=root.querySelector(".vag-kpi"),title=tile.querySelector(".vag-kpi-title"),sub=tile.querySelector(".vag-kpi-copy span");
  const center=e=>{const a=e.getBoundingClientRect();return a.x+a.width/2};
  const css=e=>getComputedStyle(e);
  const hero=document.querySelector(".vitra-hero"),heroTitle=hero.querySelector("h1"),eyebrow=hero.querySelector(".hero-eyebrow"),range=document.createRange();range.selectNodeContents(heroTitle);const lineRects=[...range.getClientRects()]; const welcome=document.querySelector(".home-welcome");
  const bad=visible.filter(e=>{const r=e.getBoundingClientRect();return r.left<b.left-2||r.right>b.right+2||e.scrollWidth>e.clientWidth+2}).map(e=>e.dataset.section);
  return {bad,count:items.length,heights:items.map(e=>e.getBoundingClientRect().height),alignment:items.map(e=>Math.abs(center(e)-center(e.querySelector("small")))),icons:items.map(e=>Math.abs(center(e)-center(e.querySelector(".kpi-icon")))),tileDelta:Math.abs(center(tile)-center(title)),tileSubDelta:Math.abs(center(tile)-center(sub)),tileTitle:getComputedStyle(title).webkitTextFillColor,tileSub:getComputedStyle(sub).webkitTextFillColor,labels:items.map(e=>e.querySelector("small").textContent),units:items.map(e=>[e.querySelector("strong").textContent,e.querySelector("div:not(.kpi-icon)>span").textContent]),title:title.textContent,sub:sub.textContent,selected:tile.classList.contains("is-active"),cardColors:items.map(e=>css(e.querySelector("small")).webkitTextFillColor),hero:!!document.querySelector(".vitra-hero")?.getClientRects().length,heroText:document.querySelector(".vitra-hero h1")?.textContent,welcome:document.querySelector(".home-welcome")?.getBoundingClientRect().height||0,welcomeTitle:document.querySelector(".home-welcome h2")?.textContent,footer:!!document.querySelector(".vitra-footer"),heroHeight:hero.getBoundingClientRect().height,heroLines:lineRects.length,heroFits:heroTitle.scrollWidth<=heroTitle.clientWidth+1&&eyebrow.scrollWidth<=eyebrow.clientWidth+1,heroBackground:css(hero).backgroundImage,welcomeChildren:welcome?.children.length||0,welcomeText:welcome?.innerText||"",welcomeFits:!welcome||(welcome.scrollWidth<=welcome.clientWidth+1&&welcome.querySelector("h2").scrollWidth<=welcome.querySelector("h2").clientWidth+1),welcomeWidths:welcome?[welcome.scrollWidth,welcome.clientWidth,welcome.querySelector("h2").scrollWidth,welcome.querySelector("h2").clientWidth]:[]};
 });
 assert.deepEqual(result.bad,[],"Overflow dashboard "+width);
 assert.equal(result.count,6);
 assert(result.units.every(([n,u])=>Number(n)===1?(u==="área"||u==="avaliação"):(u==="áreas"||u==="avaliações")),"Concordância dos indicadores");
 assert(Math.max(...result.heights)-Math.min(...result.heights)<2,"Altura irregular "+width);
 assert(result.alignment.every(x=>x<2)&&result.icons.every(x=>x<2),"Cartões fora do centro "+width);
 assert(result.tileDelta<2&&result.tileSubDelta<2,"Calendário fora do centro "+width);
 assert.equal(result.tileTitle,"rgb(255, 255, 255)");assert.equal(result.tileSub,"rgb(211, 233, 221)");assert(result.cardColors.every(c=>c==="rgb(49, 86, 71)"),"Contraste dos rótulos");
 assert(result.hero&&result.heroText==="Precisão em cada etapa"&&result.footer,"Identidade visual original");
 assert.equal(result.heroLines,1,"Título superior em uma só linha");assert(result.heroFits,"Texto superior não pode cortar");assert(result.heroBackground.includes("url("),"Preservar a foto original");if(width<=900)assert(result.heroHeight<=125,"Banner superior compacto: "+result.heroHeight);
 if(!active){assert(result.welcome>=44&&result.welcome<=58,"Faixa inferior slim: "+result.welcome);assert.equal(result.welcomeTitle,"Qualidade e rastreabilidade");assert.equal(result.welcomeText,"Qualidade e rastreabilidade");assert(result.welcomeChildren===1&&result.welcomeFits,"Sem subtítulos ou corte na faixa: "+JSON.stringify({width,children:result.welcomeChildren,measurements:result.welcomeWidths}));}
 assert.equal(result.title,"Calendário de poda");assert.equal(result.sub,"Programação semanal");assert.equal(result.selected,active);
 if(snapshot){const jpg=await page.locator(active?"#vitraKpis":".vitra-main").screenshot({type:"jpeg",quality:45});console.log("HOME_VISUAL_"+width+(active?"_ACTIVE":"_INACTIVE")+" "+jpg.toString("base64"));}
}

try{
 const m=await setup("master",false,false),page=m.page;
 for(const width of [320,360,412,768,1024,1366,1920])await checkDashboard(page,width,{snapshot:width===360||width===1366});
 await page.setViewportSize({width:360,height:900});
 await page.evaluate(()=>{
  const code="207B",section=Object.keys(groups).find(k=>groups[k].includes(code));
  if(!section)throw Error("Área real ausente da base");
  ps(section);ar=code;latest();areaSelection(code).c=2;areaSelection(code).r=0;render();
 });
 assert.equal(await page.locator(".vq-classification").count(),2);
 assert.deepEqual(await page.locator(".field-column .vq-class-line strong").allTextContents(),["60%","25%","15%"]);
 assert.deepEqual(await page.locator(".reception-column .vq-class-line strong").allTextContents(),["50%","50%"]);
 assert.match(await page.locator(".field-column .field-damages-summary").innerText(),/Podridão.*cicatrizes.*cachos ralos.*mosca.*cigarrinha.*translúcida/i);
 assert.equal(await page.locator(".field-column .field-preclean-indication strong").innerText(),"Pré-limpeza necessária");
 assert.match(await page.locator(".reception-column .prob.campodanos").innerText(),/cicatrizes.*mosca.*desuniformidade.*lagarta.*cigarrinha.*manchas foliares.*queima solar/is);
 assert.equal(await page.locator(".reception-column .field-preclean-indication,.vq-defect-tags,.vq-damage-action").count(),0);
 for(const width of [320,360,412,768,1366]){
  await page.setViewportSize({width,height:900});
  const bad=await page.locator("#panel").evaluate(root=>{const b=root.getBoundingClientRect();return [...root.querySelectorAll(".vq-classification,.prob.campodanos,.vq-class-line,.field-preclean-indication")].filter(e=>{const r=e.getBoundingClientRect();return r.left<b.left-2||r.right>b.right+2||e.scrollWidth>e.clientWidth+3}).map(e=>e.className)});
  assert.deepEqual(bad,[],"Overflow classificação e danos "+width);
  if(width===360){const jpg=await page.locator("#panel").screenshot({type:"jpeg",quality:50});console.log("QUALITY_VISUAL_360 "+jpg.toString("base64"));}
 }
 await page.evaluate(()=>showHome());assert.equal(await page.locator(".home-welcome").isVisible(),true);
 await page.locator(".vag-kpi").click();await page.locator(".vag-row").first().waitFor();
 await checkDashboard(page,412,{active:true,snapshot:true});
 assert.equal(await page.locator(".vag-row").count(),8);
 for(const [stage,n] of [[21,4],[14,1],[7,3]])assert.equal(await page.locator(".vag-stage-"+stage+" .vag-row").count(),n);
 for(const width of [320,360,412,768,1024,1366,1920]){
  await page.setViewportSize({width,height:1000});
  const layout=await page.locator(".vag-module").evaluate(root=>{const box=root.getBoundingClientRect(),bad=[];for(const x of root.querySelectorAll(".vag-row,.vag-stage,.vag-week,.vag-summary,.vag-identity,.vag-date,button,select")){if(!x.getClientRects().length)continue;const b=x.getBoundingClientRect();if(b.left<box.left-2||b.right>box.right+2||x.scrollWidth>x.clientWidth+3)bad.push(x.className||x.tagName);}return {bad,viewport:document.documentElement.scrollWidth<=innerWidth+2}});
  assert.deepEqual(layout.bad,[],"Overflow agenda "+width);assert(layout.viewport,"Overflow viewport "+width);
  if(width===360||width===1366){const jpg=await page.locator(".vag-module").screenshot({type:"jpeg",quality:35});console.log("AGENDA_VISUAL_"+width+" "+jpg.toString("base64"));}
 }
 await page.setViewportSize({width:412,height:900});
 await page.locator(".vag-stage-21 .vag-task").first().locator(".vag-identity").click();await page.locator(".vag-state-done").waitFor();assert.match(await page.locator(".vag-count").textContent(),/1\s*\/\s*8/);
 await page.locator(".vag-next").click();assert.equal(await page.locator(".vag-row").count(),7);assert.equal(await page.locator(".vag-module .vag-task:disabled").count(),7);
 for(const [stage,n] of [[21,2],[14,4],[7,1]])assert.equal(await page.locator(".vag-stage-"+stage+" .vag-row").count(),n);
 await page.locator(".vag-prev").click();assert.equal(await page.locator(".vag-stage-21 .vag-task").first().getAttribute("aria-checked"),"true");
 await page.locator(".vag-copy").click();await page.getByText("Programação copiada.",{exact:true}).waitFor();const copied=await page.evaluate(()=>navigator.clipboard.readText());assert(copied.includes("920A  |  Arra 15\n921A  |  Vitória"));
 await page.locator(".vag-stage-21 .vag-task").first().click();await page.waitForFunction(()=>document.querySelectorAll(".vag-state-done").length===0);
 m.setWeek("2026-12-21");await page.locator(".vag-refresh").click();await page.waitForFunction(()=>document.querySelector("#vag-week").value==="2026-12-21");assert.equal(await page.locator(".vag-row").count(),7);
 await page.locator(".vag-back").click();assert.equal(await page.locator(".vag-module").count(),0);

 assert.deepEqual(m.errors,[]);await m.ctx.close();
 // O APK já instalado usa apenas a lista fixa: comprovar login, presença e sincronização nas duas sessões.
 const shared=new Map(),copyState={allowed:false};
 const master=await setup("master",false,false,{native:true,shared,actor:"Administrador",copyState});
 const member=await setup("member",true,true,{shared,actor:"Colaborador",copyState});
 const denied=await setup("member",false,false,{native:true,shared,moduleOverrides:{field:false,harvest:false,paused:false,finished:false}});
 const mixed=await setup("member",false,false,{moduleOverrides:{field:false}});
 assert.equal(await mixed.page.locator("#vitraKpis [data-section=\"acomp\"]").isVisible(),false);assert.equal(await mixed.page.locator("#vitraKpis [data-section=\"colh\"]").isVisible(),true);
 assert.deepEqual(mixed.errors,[]);await mixed.ctx.close();
 assert.equal(await denied.page.locator("#vitraKpis [data-section=\"acomp\"]").isVisible(),false);assert.equal(await denied.page.locator("#vitraKpis [data-section=\"stock\"]").isVisible(),true);
 assert.equal(await denied.page.locator(".vag-kpi,#va-mobile-agenda").count(),0);assert.equal(denied.requests(),0);
 assert.equal(await master.page.locator("#vitraKpis > :first-child").getAttribute("data-section"),"agenda");
 assert.equal(await master.page.locator("#va-mobile-agenda").count(),0);
 assert.equal(await master.page.locator(".vag-kpi").count(),1);
 assert.equal(await member.page.locator("#va-mobile-agenda").count(),0);
 for(const session of [master,member]){await session.page.locator(".vag-kpi").click();await session.page.locator(".vag-row").first().waitFor();}
 await member.page.locator(".vag-stage-21 .vag-task").first().click();await member.page.locator(".vag-state-done").waitFor();
 await master.page.locator(".vag-refresh").click();await master.page.locator(".vag-state-done").waitFor();
 assert.equal(await master.page.locator(".vag-stage-21 .vag-task").first().getAttribute("aria-checked"),"true");
 assert.equal(await master.page.locator(".vag-completed .vag-row-state").first().innerText(),"Concluída");
 assert(!(await master.page.locator(".vag-completed").first().innerText()).includes("Colaborador"));
 assert.equal(await master.page.locator(".vag-source").count(),0);
 assert.equal(await master.page.locator(".vag-head h2").innerText(),"Calendário de poda");
 assert.equal(await master.page.locator(".vag-head p").innerText(),"Programação semanal");
 assert(!/\d{2}\/\d{2}\/\d{4}/.test(await master.page.locator(".vag-head").innerText()));
 const rowHeights=await master.page.locator(".vag-stage-21 .vag-task").evaluateAll(rows=>rows.map(row=>row.getBoundingClientRect().height));
 assert(Math.max(...rowHeights)-Math.min(...rowHeights)<=2,"Linhas concluídas e pendentes devem ter a mesma altura");
 const cleanShot=await master.page.locator(".vag-stage-21").screenshot({type:"jpeg",quality:45});console.log("CLEAN_COMPLETED_VISUAL_412 "+cleanShot.toString("base64"));

 await master.page.locator(".vag-stage-21 .vag-task").first().tap();await master.page.waitForFunction(()=>!document.querySelector(".vag-state-done"));
 await member.page.locator(".vag-refresh").click();await member.page.waitForFunction(()=>!document.querySelector(".vag-state-done"));

 assert.equal(await member.page.locator(".vag-copy,.vag-perm-toggle").count(),0);
 assert.equal(await master.page.locator(".vag-copy").innerText(),"Copiar");
 await master.page.locator(".vag-perm-toggle").tap();await master.page.locator(".vag-perm-switch").first().waitFor();
 assert.equal(await master.page.locator(".vag-perm-switch").first().getAttribute("aria-checked"),"false");
 await master.page.locator(".vag-perm-switch").first().tap();await master.page.waitForFunction(()=>document.querySelector(".vag-perm-switch").getAttribute("aria-checked")==="true");
 await member.page.locator(".vag-refresh").click();await member.page.locator(".vag-copy").waitFor();
 await master.page.locator(".vag-perm-switch").first().tap();await master.page.waitForFunction(()=>document.querySelector(".vag-perm-switch").getAttribute("aria-checked")==="false");
 await member.page.locator(".vag-refresh").click();await member.page.waitForFunction(()=>!document.querySelector(".vag-copy"));
 assert.equal(await member.page.locator(".vag-task:enabled").count(),8);
 const permissionShot=await master.page.locator(".vag-permissions").screenshot({type:"jpeg",quality:35});console.log("COPY_VISUAL_412 "+permissionShot.toString("base64"));
 await master.page.locator(".vag-perm-close").tap();
 await master.page.locator(".vag-back").click();
 await master.page.evaluate(()=>ps("pausa"));
 const meta=master.page.locator(".vtp .vtp-hero").first();await meta.waitFor();
 for(const width of [320,360,412,768,1024,1366,1920]){
   await master.page.setViewportSize({width,height:1000});
   const b=await meta.evaluate(el=>({height:el.getBoundingClientRect().height,scroll:el.scrollWidth,client:el.clientWidth,text:el.innerText}));
   assert(b.height<=85,"Titulação muito alta em "+width+": "+b.height);assert(b.scroll<=b.client+3,"Titulação overflow "+width);assert(/Idade/.test(b.text)&&/Poda/.test(b.text));
   if(width===360){const jpg=await meta.screenshot({type:"jpeg",quality:45});console.log("META_VISUAL_360 "+jpg.toString("base64"));}
 }
 for(const session of [master,member,denied]){assert.deepEqual(session.errors,[]);await session.ctx.close();}
 console.log("PASSOU: montagem real do APK de lista fixa, toque nativo, duas sessões compartilham conclusões, permissão de cópia concedida e revogada independentemente, quadro de titulação compacto.");
 for(const [view,edit] of [[false,false],[true,false],[true,true]]){
  const m=await setup("member",view,edit),p=m.page;assert.equal(await p.locator(".vag-kpi").count(),view?1:0);
  if(view){
   await p.locator(".vag-kpi").click();await p.locator(".vag-row").first().waitFor();
   assert.equal(await p.locator(".vag-module .vag-task:enabled").count(),edit?8:0);assert.equal(await p.locator(".vag-copy,.vag-perm-toggle").count(),0);
   if(edit){await p.locator(".vag-stage-21 .vag-task").first().click();await p.locator(".vag-state-done").waitFor();}
   m.profile.module_access.agenda=false;await p.locator(".vag-refresh").click();await p.locator(".vag-errorbox").waitFor();assert.equal(await p.locator(".vag-row").count(),0);
   await p.evaluate(()=>window.dispatchEvent(new Event("focus")));await p.waitForFunction(()=>!document.querySelector(".vag-kpi"));
  }else assert.equal(m.requests(),0);
  assert.deepEqual(m.errors,[]);await m.ctx.close();
 }
 console.log("PASSOU: agenda responsiva em 7 larguras, acesso negado por padrão, leitura delegada, conclusão e reabertura, permissão revogada, semana seguinte e cópia vertical.");
}finally{await browser.close();server.close();}
