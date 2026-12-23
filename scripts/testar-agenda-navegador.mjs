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
async function setup(role,view,edit,{native=false,shared=null,actor="Teste",copyState=null,moduleOverrides={},clock=null}={}){
 const ctx=await browser.newContext({viewport:{width:412,height:900},serviceWorkers:"block",hasTouch:native,permissions:["clipboard-read","clipboard-write"]});
 const profile={id:"fixture",username:"teste",display_name:actor,role,enabled:true,module_access:{agenda:view,field:true,harvest:true,paused:true,finished:true,reception:true,stock:true,titulation:true,labels:false,...moduleOverrides},action_access:{agenda_complete:edit}};
 let week=base,checks=shared||new Map(),requests=0,listFailure=false;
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
   if(action==="list"&&listFailure)return send({ok:false},503);
   if(action==="list")return send({ok:true,calendar,cycles,checks:[...checks.values()],current_week:week,can_edit:canEdit,can_copy:profile.role==="master"||copyState?.allowed===true,can_manage_copy:profile.role==="master"});
   if(action==="copy_permissions"&&profile.role==="master")return send({ok:true,users:[{id:"fixture-copy-user",username:"colaborador",name:"Colaborador",enabled:true,can_view:true,can_copy:copyState?.allowed===true}]});
   if(action==="set_copy_permission"&&profile.role==="master"&&copyState){copyState.allowed=b.allowed;return send({ok:true,permission:{id:b.user_id,can_copy:b.allowed}});}
   if(action==="set"&&canEdit){const check={cycle_id:b.cycle_id,stage:b.stage,completed:b.completed,actor_name:actor,changed_at:"2026-12-17T09:00:00Z"};checks.set(b.cycle_id+":"+b.stage,check);return send({ok:true,check});}
   return send({ok:false,message:"Sem permissão"},403);
  }
  return send({ok:true});
 });
 const page=await ctx.newPage();if(clock)await page.clock.setFixedTime(new Date(clock));const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(origin+(native?"/native-snapshot":""));await page.locator("#va-user").fill("teste");await page.locator("#va-password").fill("senha-de-teste");await page.locator("#va-submit").click();
 await page.waitForFunction(()=>window.VITRA_MODULE_ALLOWED&&!document.documentElement.classList.contains("va-locked"));
 return {ctx,page,profile,errors,setWeek:w=>week=w,failList:on=>listFailure=on,requests:()=>requests};
}

async function checkDashboard(page,width,{active=false,snapshot=false}={}){
 await page.setViewportSize({width,height:1000});
 // O menu muda de pai pelo evento matchMedia; aguardar o estado efetivo antes de medir.
 await page.waitForFunction(()=>{const brand=document.querySelector(".sidebar-logo"),account=document.querySelector(".va-account");const host=document.querySelector(innerWidth>900?".vitra-desktop-header":".vitra-sidebar");return !!host&&brand?.parentNode===host&&account?.parentNode===host});
 const result=await page.locator("#vitraKpis").evaluate(root=>{
  const b=root.getBoundingClientRect(),visible=[...root.querySelectorAll(":scope > .vitra-kpi")].filter(el=>el.getClientRects().length);
  const items=visible.filter(el=>!el.classList.contains("vag-kpi")&&!el.classList.contains("vip-kpi"));
  const tile=root.querySelector(".vag-kpi"),title=tile.querySelector(".vag-kpi-title"),sub=tile.querySelector(".vag-kpi-copy span");
  const center=e=>{const a=e.getBoundingClientRect();return a.x+a.width/2};
  const css=e=>getComputedStyle(e);
  const welcome=document.querySelector(".home-welcome"),sidebar=document.querySelector(".vitra-sidebar"),header=document.querySelector(".vitra-desktop-header"),brand=document.querySelector(".sidebar-logo"),account=document.querySelector(".va-account");
  const box=e=>e.getBoundingClientRect(),rect=e=>({left:box(e).left,right:box(e).right,top:box(e).top,bottom:box(e).bottom});
  const bad=visible.filter(e=>box(e).left<b.left-2||box(e).right>b.right+2||e.scrollWidth>e.clientWidth+2).map(e=>e.dataset.section);
  const geometry=items.map(e=>{
   const name=e.querySelector("small"),icon=e.querySelector(".kpi-icon"),value=e.querySelector("strong"),unit=value.nextElementSibling;
   const [n,i,v,u]=[name,icon,value,unit].map(rect);
   return {id:e.dataset.section,h:box(e).height,headerDelta:Math.abs(center(e)-(i.left+n.right)/2),metricDelta:Math.max(Math.abs(center(name)-center(value)),Math.abs(center(name)-center(unit))),
     top:box(e).top,iconInset:i.left-box(e).left,iconY:(i.top+i.bottom)/2,nameY:(n.top+n.bottom)/2,valueY:(v.top+v.bottom)/2,unitY:(u.top+u.bottom)/2,
     inline:i.right<=n.left&&i.bottom>=n.top&&i.top<=n.bottom,vBelow:Math.max(i.bottom,n.bottom)<=v.top+1&&v.bottom<=u.top+1,
     labelFits:[name,value,unit].every(x=>x.scrollWidth<=x.clientWidth+1&&box(x).left>=box(e).left+1&&box(x).right<=box(e).right-1)&&u.bottom<=box(e).bottom-1&&i.left>=box(e).left+1,color:css(name).webkitTextFillColor,unit:unit.textContent,count:value.textContent};
  });
  const bg=css(innerWidth<=900?sidebar:header).backgroundImage;
  const open=!!welcome;
  return {bad,geometry,viewport:document.documentElement.scrollWidth<=innerWidth+1,
   header:bg.includes("photo-1504279577054-acfeccf8fc52")&&bg.includes("gradient")&&bg.includes("data:image/svg+xml"),
   mobileIdentity:innerWidth>900||css(sidebar).backgroundSize.split(",").every(x=>x.trim()==="cover")&&css(document.querySelector(".vitra-shell")).backgroundColor==="rgb(204, 220, 202)"&&css(document.querySelector(".vitra-shell")).backgroundImage.includes("repeating-linear-gradient")&&brand.querySelector("small").getClientRects().length>0&&box(brand.querySelector("small")).right<=box(account).left&&parseFloat(css(items[0]).borderTopWidth)>=3,
   desktopIdentity:innerWidth<=900||css(header).backgroundSize.split(",").every(x=>x.trim()==="cover")&&box(header).height>=114&&css(document.querySelector(".vitra-shell")).backgroundColor==="rgb(204, 220, 202)"&&css(document.querySelector(".vitra-shell")).backgroundImage.includes("repeating-linear-gradient")&&css(items[0]).backgroundImage.includes("gradient")&&parseFloat(css(items[0]).borderTopWidth)>=3&&css(document.querySelector("#cards .card.active[data-main] .vitra-icon")).filter==="brightness(0)",
   noOverlap:innerWidth>900?brand.parentNode===header&&account.parentNode===header&&box(header).left===0&&Math.abs(box(header).right-innerWidth)<2&&Math.abs(box(sidebar).top-box(header).bottom)<1&&Math.abs(box(sidebar).bottom-innerHeight)<2&&box(brand).right<box(account).left&&brand.querySelector("strong").textContent==="VITRA"&&brand.querySelector("strong").getClientRects().length>0&&box(brand).width>100:box(brand).right<box(account).left&&box(sidebar).height<=112&&box(sidebar).bottom<=b.top+1,
   tileDelta:Math.abs(center(tile)-center(title)),tileSubDelta:Math.abs(center(tile)-center(sub)),tileTitle:css(title).webkitTextFillColor,tileSub:css(sub).webkitTextFillColor,
   fullWidth:Math.abs(box(tile).width-b.width)<2,tileHeight:box(tile).height,title:title.textContent,sub:sub.textContent,selected:tile.classList.contains("is-active"),
   redundant:!!document.querySelector(".vitra-hero,.vitra-footer"),welcome:open?box(welcome).height:0,welcomeText:welcome?.innerText||"",
   welcomeFits:open&&welcome.children.length===1&&welcome.scrollWidth<=welcome.clientWidth+1&&welcome.querySelector("h2").scrollWidth<=welcome.querySelector("h2").clientWidth+1};
 });
 assert.deepEqual(result.bad,[],"Overflow dashboard "+width);
 const info=width+" "+JSON.stringify(result),cards=result.geometry,heights=cards.map(c=>c.h);
 assert.equal(cards.length,6);
 assert(cards.every(({count,unit})=>Number(count)===1?(unit==="área"||unit==="avaliação"):(unit==="áreas"||unit==="avaliações")),"Concordância dos indicadores");
 assert(Math.max(...heights)-Math.min(...heights)<2,"Altura irregular "+info);
 assert(cards.every(c=>c.headerDelta<2&&c.metricDelta<2&&c.inline&&c.vBelow&&c.labelFits),"Geometria dos cartões "+info);
 assert(cards.every(c=>Math.abs(c.iconInset-cards[0].iconInset)<1&&cards.filter(k=>Math.abs(k.top-c.top)<1).every(k=>["iconY","nameY","valueY","unitY"].every(key=>Math.abs(k[key]-c[key])<2))),"Eixos entre cartões da mesma linha "+info);
 assert(result.tileDelta<2&&result.tileSubDelta<2&&result.fullWidth&&result.tileHeight<=75,"Calendário compacto "+info);
 assert.equal(result.tileTitle,"rgb(255, 255, 255)");assert.equal(result.tileSub,"rgb(211, 233, 221)");assert(cards.every(c=>c.color==="rgb(49, 86, 71)"),"Contraste dos rótulos");
 assert(result.header&&result.desktopIdentity&&result.mobileIdentity&&result.noOverlap&&result.viewport&&!result.redundant,"Marca, conta e fundo "+info);
 if(!active){
  assert(result.welcome>=44&&result.welcome<=58&&result.welcomeFits,"Faixa inferior "+info);
  assert.equal(result.welcomeText,"Qualidade em sua essência.");
 }
 assert.equal(result.title,"Calendário de poda");assert.equal(result.sub,"Programação semanal");assert.equal(result.selected,active);
 if(snapshot){const jpg=active?await page.locator("#vitraKpis").screenshot({type:"jpeg",quality:45}):await page.screenshot({clip:{x:0,y:0,width,height:width>900?780:620},type:"jpeg",quality:68});console.log("HOME_VISUAL_"+width+(active?"_ACTIVE":"_INACTIVE")+" "+jpg.toString("base64"));}
}

try{
 const m=await setup("master",false,false),page=m.page;
 for(const width of [320,360,390,412,768,900,901,1024,1280,1366,1920])await checkDashboard(page,width,{snapshot:width===360||width===412||width===1366});
 await page.setViewportSize({width:1366,height:768});
 await page.locator(".vitra-desktop-header .va-account-toggle").click();
 assert(await page.locator("#va-mobile-access").isVisible());
 assert(await page.locator("#va-mobile-labels").isVisible());
 assert.equal(await page.locator("#cards .va-admin-nav:visible,#cards .vl-nav:visible").count(),0);
 assert.equal(await page.locator("#cards .vag-nav:visible").count(),1,"Calendário visível na lateral para administrador");
 await page.locator(".vitra-desktop-header .va-account-toggle").click();
 await page.locator("#cards .vag-nav").click();
 assert(await page.locator("#panel .vag-module").isVisible(),"Calendário acessível pela lateral");
 await page.evaluate(()=>showHome());
 await page.keyboard.press("Escape");
 await page.evaluate(()=>{const code="207B",section=Object.keys(groups).find(k=>groups[k].includes(code));if(!section)throw Error("Área 207B ausente");ps(section);pa(code);});
 assert.equal(await page.locator("#vitraKpis").isVisible(),false);
 const cards=await page.locator("#selectedArea .area-information").evaluate(info=>{
  const box=k=>info.querySelector(k).getBoundingClientRect();
  const [f,t,r]=[".field-column",".tit-column",".reception-column"].map(box);
  const styles=[...info.querySelectorAll(":scope > .area-column")].map(x=>getComputedStyle(x));
  return {ordered:f.bottom<t.top&&t.bottom<r.top,aligned:Math.abs(f.left-t.left)<2&&Math.abs(t.left-r.left)<2,outlined:styles.every(x=>parseFloat(x.borderTopWidth)>=1&&x.backgroundColor==="rgb(250, 248, 240)")};
 });
 assert(cards.ordered&&cards.aligned&&cards.outlined,"Painéis de área separados e verticais "+JSON.stringify(cards));
 const headingStyles=await page.locator("#selectedArea .area-information>.area-column>h3").evaluateAll(els=>els.map(e=>({color:getComputedStyle(e).color,bg:getComputedStyle(e).backgroundImage})));
 assert.equal(headingStyles.length,3);assert(headingStyles.every(x=>x.color==="rgb(255, 255, 255)"&&x.bg.includes("linear-gradient"))&&new Set(headingStyles.map(x=>x.bg)).size===3,"Cabeçalhos com identidade cromática distinta e contraste");
 console.log("DESKTOP_FIELD_VISUAL "+(await page.screenshot({type:"jpeg",quality:55})).toString("base64"));
 const receipt=page.locator("#selectedArea .reception-column");
 const tit=page.locator("#selectedArea .tit-column");
 const layout=await page.evaluate(()=>{
  const b=x=>x?.getBoundingClientRect(),a=document.querySelector(".recep-quality-layout>.vq-classification"),r=document.querySelector(".recep-quality-layout>.recep-quality-metrics"),t=document.querySelector(".vtp-overview-summary"),g=document.querySelector(".vtp-overview-chart");
  return {reception:!!a&&!!r&&b(a).right+8<b(r).left&&Math.abs(b(a).top-b(r).top)<2,overview:!!t&&!!g&&b(t).right+8<b(g).left&&Math.abs(b(t).top-b(g).top)<2,main:b(document.querySelector(".vitra-main")).width};
 });
 assert(layout.reception&&layout.overview&&layout.main<=1240,"Conteúdo desktop agrupado e leitura próxima "+JSON.stringify(layout));
 await receipt.evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));console.log("DESKTOP_RECEPTION_VISUAL "+(await receipt.screenshot({type:"jpeg",quality:65})).toString("base64"));
 await tit.evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));console.log("DESKTOP_TITULACAO_VISUAL "+(await tit.screenshot({type:"jpeg",quality:65})).toString("base64"));

 await page.evaluate(()=>window.scrollTo(0,800));
 await page.waitForTimeout(150);
 assert(await page.evaluate(()=>{const s=document.querySelector(".vitra-sidebar").getBoundingClientRect(),h=document.querySelector(".vitra-desktop-header").getBoundingClientRect();return scrollY>0&&h.top===0&&Math.abs(s.top-h.bottom)<1&&Math.abs(s.bottom-innerHeight)<2;}),"Cabeçalho e lateral contínuos ao rolar");
 await page.evaluate(()=>toggleStock());
 const stock=await page.locator(".stocklist").evaluate(list=>{
  const [a,b]=[...list.querySelectorAll(".stock-record-card")].map(x=>x.getBoundingClientRect());
  const c=list.querySelector(".stock-record-card");
  return {vertical:b.top>a.bottom&&Math.abs(a.left-b.left)<2,compact:a.height<125,border:parseFloat(getComputedStyle(c).borderLeftWidth)>=4};
 });
 assert(stock.vertical&&stock.compact&&stock.border,"Lista de estoque por linha "+JSON.stringify(stock));
 console.log("DESKTOP_STOCK_VISUAL "+(await page.screenshot({type:"jpeg",quality:55})).toString("base64"));
 await page.locator(".stock-record-card").first().click();
 assert(await page.locator(".stockgrid").isVisible(),"Detalhe de estoque acessível");
 await page.evaluate(()=>showHome());
 console.log("PASSOU: marca VITRA e cabeçalho, calendário na lateral, painéis independentes, classificação e Brix próximos, média e gráfico juntos, estoque em linhas e detalhe.");
 await page.setViewportSize({width:360,height:900});
 await page.evaluate(()=>{
  const code="207B",section=Object.keys(groups).find(k=>groups[k].includes(code));
  if(!section)throw Error("Área real ausente da base");
  ps(section);ar=code;latest();areaSelection(code).c=2;areaSelection(code).r=0;render();
 });
 assert.equal(await page.locator(".vq-classification").count(),2);
 assert.deepEqual(await page.locator(".field-column .vq-class-line strong").allTextContents(),["60%","25%","15%"]);
 assert.deepEqual(await page.locator(".reception-column .vq-class-line strong").allTextContents(),["50%","50%"]);
 const damagePanel=page.locator(".field-column [data-field-damage-panel]");
 assert.equal(await damagePanel.count(),1);
 assert.match(await damagePanel.locator('[data-occurrence="moderada"]').innerText(),/Quantidade moderada[\s\S]*Podridão.*cicatrizes.*cachos ralos/i);
 assert.match(await damagePanel.locator('[data-occurrence="pequena"]').innerText(),/Pequena quantidade[\s\S]*cachos afetados por mosca-da-fruta e cigarrinha[\s\S]*bagas translúcidas/i);
 assert.equal(await damagePanel.locator('[data-occurrence="grande"],[data-occurrence="minima"]').count(),0);
 assert.equal(await page.locator(".field-column .field-preclean-indication strong").innerText(),"Pré-limpeza necessária");
 assert.equal(await damagePanel.locator('[data-occurrence="outra"]').count(),0);
 assert.equal(await damagePanel.locator(".field-harvest-explanation,.field-harvest-label,.field-damage-impact").count(),0,"Sem seções redundantes no caso operacional");
 assert.match(await damagePanel.locator(".field-harvest-impact").innerText(),/Problemas que dificultam a colheita[\s\S]*podridão[\s\S]*cachos enganchados/i);
 assert.equal(await damagePanel.locator(".field-harvest-reasons").innerText().then(s=>/mosca-da-fruta|cigarrinha|cicatrizes/i.test(s)),false,"Danos de ocorrência pequena ou fora da regra não viram motivo operacional");
 assert.match(await page.locator(".reception-column .prob.campodanos").innerText(),/cicatrizes.*mosca.*desuniformidade.*lagarta.*cigarrinha.*manchas foliares.*queima solar/is);
 assert.equal(await page.locator(".reception-column .field-preclean-indication,.vq-defect-tags,.vq-damage-action").count(),0);
 for(const width of [320,360,412,768,1366]){
  await page.setViewportSize({width,height:900});
  const bad=await page.locator("#panel").evaluate(root=>{const b=root.getBoundingClientRect();return [...root.querySelectorAll(".vq-classification,.prob.campodanos,.vq-class-line,.field-preclean-indication,.field-damage-row,.field-damage-impact,.field-harvest-impact")].filter(e=>{const r=e.getBoundingClientRect();return r.left<b.left-2||r.right>b.right+2||e.scrollWidth>e.clientWidth+3}).map(e=>e.className)});
  assert.deepEqual(bad,[],"Overflow classificação e danos "+width);
  if(width===360){const jpg=await page.locator("#panel").screenshot({type:"jpeg",quality:50});console.log("QUALITY_VISUAL_360 "+jpg.toString("base64"));}
 }
 await page.setViewportSize({width:360,height:900});
 await page.evaluate(()=>{
  const code="104A",section=Object.keys(groups).find(k=>groups[k].includes(code));
  if(!section)throw Error("Área real 104A ausente");
  ps(section);ar=code;latest();areaSelection(code).c=3;render();
 });
 const clearPanel=page.locator(".field-column [data-field-damage-panel]");
 assert.match(await clearPanel.locator('[data-occurrence="grande"]').innerText(),/Cachos afetados por cigarrinha e lagartas/);
 assert.equal(await clearPanel.locator(".field-harvest-text").innerText(),"Bagas duras, podridão e cachos enganchados podem dificultar o processo. Até a data da colheita, os percentuais de classificação podem variar devido aos danos observados.");
 assert.equal(await clearPanel.locator(".field-harvest-impact p").count(),1,"Um único parágrafo sem separação entre os efeitos");
 assert.equal(await clearPanel.locator(".field-harvest-impact").count(),1,"Manter síntese operacional única");
 for(const width of [320,360,412,768,1366]){
  await page.setViewportSize({width,height:900});
  const layout=await clearPanel.locator(".field-harvest-text").evaluate(p=>({align:getComputedStyle(p).textAlign,last:getComputedStyle(p).textAlignLast,whiteSpace:getComputedStyle(p).whiteSpace,breaks:p.querySelectorAll("br").length,overflow:p.scrollWidth>p.clientWidth+2,manual:/[\r\n]/.test(p.textContent)}));
  assert.deepEqual(layout,{align:"justify",last:"start",whiteSpace:"normal",breaks:0,overflow:false,manual:false},"Texto justificado, sem quebra manual ou overflow: "+width);
  if(width===360||width===1366)console.log("FIELD_STANDARD_104A_"+width+" "+(await clearPanel.screenshot({type:"jpeg",quality:70})).toString("base64"));
 }
 await page.setViewportSize({width:360,height:900});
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
 for(const width of [320,360,390,412])await checkDashboard(master.page,width);
 await master.page.setViewportSize({width:412,height:900});
 console.log("NATIVE_HOME_VISUAL_412 "+(await master.page.screenshot({clip:{x:0,y:0,width:412,height:720},type:"jpeg",quality:65})).toString("base64"));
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
 console.log("PASSOU: painel em 11 larguras, agenda em 7 larguras, acesso negado por padrão, leitura delegada, conclusão e reabertura, permissão revogada, semana seguinte e cópia vertical.");
 // Cenário do aplicativo instalado. Nenhuma consulta ao Supabase real.
 const fakeChecks=new Map([[cycles[0].id+":7",{cycle_id:cycles[0].id,stage:7,completed:true,actor_name:"Autor privado",changed_at:"2026-12-17T12:34:00Z"}]]);
 const handset=await setup("master",false,false,{native:true,shared:fakeChecks,clock:"2026-12-21T02:59:50Z"});
 const device=handset.page;
 await device.waitForFunction(async()=>{
  const g=JSON.parse(localStorage.getItem("vitra_offline_access_v1"));
  try{return !!(await window.VITRA_AGENDA.cache.read(g.agendaKey,604800000))}catch{return false}
 },null,{timeout:8000});
 assert.equal(await device.locator(".vag-module").count(),0);
 await handset.ctx.setOffline(true);
 await device.waitForFunction(()=>document.documentElement.classList.contains("vitra-offline-mode"));
 // A WebView reabre o HTML montado do próprio armazenamento, com o navegador sem rede.
 await handset.ctx.route(origin+"/native-snapshot",r=>r.fulfill({contentType:"text/html; charset=utf-8",body:assemble(nativeFiles)}));
 await device.reload();
 await device.locator(".vip-kpi").tap({timeout:8000});await device.locator(".vip-card").waitFor();
 await device.locator("[data-perf-period=day]").click();await device.locator(".vip-card input[type=date]").fill("2026-12-18");
 assert.equal(await device.locator("[data-vip-total]").innerText(),"33");
 assert((await device.locator(".vip-heading p").innerText()).includes("offline"));
 await device.locator(".vip-back").tap();
 await device.locator(".vag-kpi").tap({timeout:8000});
 await device.locator(".vag-snapshot").waitFor({timeout:8000});
 assert.equal(await device.locator("#vag-week").inputValue(),base);
 assert.equal(await device.locator(".vag-task:disabled").count(),8);
 assert.equal(await device.locator(".vag-completed").count(),1);
 assert.equal(await device.locator(".vag-perm-toggle,.va-admin-nav").count(),0);
 assert(!JSON.stringify(await device.evaluate(async()=>window.VITRA_AGENDA.cache.read(JSON.parse(localStorage.getItem("vitra_offline_access_v1")).agendaKey,604800000))).includes("Autor privado"));
 const beforeOffline=handset.requests();
 await device.locator(".vag-next").tap();assert.equal(await device.locator(".vag-row").count(),7);
 await device.locator(".vag-prev").tap();
 await device.clock.setFixedTime(new Date("2026-12-21T03:00:05Z"));
 await device.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
 await device.waitForFunction(()=>document.querySelector("#vag-week")?.value==="2026-12-21",null,{timeout:6000});
 for(const [stage,n] of [[21,2],[14,4],[7,1]])assert.equal(await device.locator(".vag-stage-"+stage+" .vag-task:disabled").count(),n);
 assert.equal(await device.locator(".vag-completed").count(),0);
 assert.equal(handset.requests(),beforeOffline);
 handset.setWeek("2026-12-21");
 await handset.ctx.setOffline(false);
 await device.locator(".vag-task:enabled").first().waitFor({timeout:8000});
 assert.equal(await device.locator(".vag-snapshot").count(),0);
 await device.locator(".vag-task").first().tap();await device.locator(".vag-completed").waitFor();
 await handset.ctx.setOffline(true);
 await device.locator(".vag-snapshot").waitFor({timeout:6000});
 assert.equal(await device.locator(".vag-completed:disabled").count(),1);
 await device.locator(".va-account-toggle").tap();await device.locator("#va-signout").tap();await device.locator("#va-user").waitFor();
 assert.equal(await device.evaluate(()=>localStorage.getItem("vitra_offline_access_v1")),null);
 assert.equal(await device.locator(".vag-kpi,.vag-row").count(),0);
 assert.deepEqual(handset.errors,[]);await handset.ctx.close();
 const viewer=await setup("member",true,true,{clock:"2026-12-18T10:10:00Z"});
 await viewer.page.locator(".vag-kpi").click();await viewer.page.locator(".vag-task").first().waitFor();
 viewer.failList(true);await viewer.page.locator(".vag-refresh").click();await viewer.page.locator(".vag-snapshot").waitFor({timeout:6000});
 assert.equal(await viewer.page.locator(".vag-task:enabled,.vag-copy,.vag-perm-toggle").count(),0);
 viewer.failList(false);await viewer.ctx.setOffline(true);
 await viewer.page.waitForFunction(()=>document.documentElement.classList.contains("vitra-offline-mode"));
 viewer.profile.module_access.agenda=false;await viewer.ctx.setOffline(false);
 await viewer.page.waitForFunction(()=>!document.querySelector(".vag-kpi,.vag-module"),null,{timeout:6000});
 assert.equal(await viewer.page.evaluate(()=>!!JSON.parse(localStorage.getItem("vitra_offline_access_v1")).agendaKey),false);
 await viewer.ctx.setOffline(true);
 await viewer.page.waitForFunction(()=>document.documentElement.classList.contains("vitra-offline-mode"));
 assert.equal(await viewer.page.locator(".vag-kpi,.vag-nav").count(),0);
 assert.deepEqual(viewer.errors,[]);await viewer.ctx.close();
 const expired=await setup("master",false,false,{clock:"2026-12-18T10:10:00Z"});
 await expired.page.locator(".vag-kpi").click();await expired.page.locator(".vag-task").first().waitFor();
 await expired.ctx.setOffline(true);await expired.page.locator(".vag-snapshot").waitFor({timeout:7000});
 await expired.page.clock.setFixedTime(new Date("2026-12-25T10:10:01Z"));
 await expired.page.evaluate(()=>window.dispatchEvent(new Event("focus")));
 await expired.page.waitForFunction(()=>document.documentElement.classList.contains("va-locked"));
 assert.equal(await expired.page.locator(".vag-kpi,.vag-row,.vip-kpi,.vip-card,.vip-nav").count(),0);
 assert.deepEqual(expired.errors,[]);await expired.ctx.close();
 console.log("PASSOU: consulta offline no HTML do APK, reabertura, virada de segunda no Recife, reconexão, falha 503, saída, revogação e validade.");
}finally{await browser.close();server.close();}
