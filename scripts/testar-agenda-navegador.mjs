import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFileSync,existsSync,statSync} from "node:fs";
import {resolve,extname} from "node:path";
import {chromium} from "playwright-core";
const root=process.cwd(),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".webmanifest":"application/manifest+json"};
const sourceFiles=["vitra-agenda.js","vitra-agenda.css","vitra-access.js","vitra-access.css","index.html"];
const [agendaJS,agendaCSS,accessJS,accessCSS,html]=sourceFiles.map(f=>readFileSync(f,"utf8"));
assert(accessJS.startsWith(agendaJS),"Agenda precisa integrar o JS entregue ao APK instalado");
assert(accessCSS.includes(agendaCSS),"Agenda precisa integrar o CSS entregue ao APK instalado");
assert(!/src="[^"]*vitra-agenda\.js|href="[^"]*vitra-agenda\.css/.test(html),"APK instalado não solicita arquivos novos");
for(const f of ["vitra-report-sync.js","vitra-titulacao-projection.js","vitra-titulacao.js"])assert(accessJS.includes(readFileSync(f,"utf8")),"Módulo de relatórios precisa integrar o JS fixo do APK: "+f);
assert(accessCSS.includes(readFileSync("vitra-titulacao.css","utf8")),"CSS dos relatórios precisa integrar o CSS fixo do APK");
assert(!/src="[^"]*vitra-(?:report-sync|titulacao-projection|titulacao)\.js|href="[^"]*vitra-titulacao\.css/.test(html),"APK instalado não solicita recursos externos novos de relatórios");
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
 return html.replace(/<\/body>/i,()=>inline+"</body>");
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
async function setup(role,view,edit,{native=false,shared=null,actor="Teste",copyState=null,moduleOverrides={},clock=null,username="teste"}={}){
 const ctx=await browser.newContext({viewport:{width:412,height:900},serviceWorkers:"block",hasTouch:native,permissions:["clipboard-read","clipboard-write"]});
 const profile={id:"fixture",username,display_name:actor,role,enabled:true,module_access:{agenda:view,field:true,harvest:true,paused:true,finished:true,reception:true,stock:true,titulation:true,labels:false,...moduleOverrides},action_access:{agenda_complete:edit}};
 let week=base,checks=shared||new Map(),requests=0,listFailure=false;
 const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"POST,OPTIONS"};
 await ctx.route("https://**.supabase.co/**",async route=>{
  const req=route.request(),send=(body,status=200)=>route.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(body)});
  if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
  const b=req.postDataJSON()||{},url=req.url(),action=b.action;
  if(url.includes("/vitra-panorama-test")){
   const rows=[{id:"s1",inspectionId:"1234567",date:"2026-12-18",time:"09:00",startedAt:"2026-12-18T09:00",finishedAt:"2026-12-18T09:12",producer:"303 B",variety:"Arra 15",lot:"12345",pallet:"1234",klass:"EXTRA",market:"Interno",evaluator:"CQ 01",evaluated:2,boxes:[{n:1,kind:"approved",fields:[]},{n:2,kind:"rejected",fields:[]}],issues:[],raw:[],revision:1},{id:"s2",inspectionId:"1234568",date:"2026-12-18",time:"10:00",startedAt:"2026-12-18T10:00",finishedAt:"2026-12-18T10:10",producer:"303 A",variety:"Arra 15",lot:"12346",pallet:"1235",klass:"EXTRA",market:"Interno",evaluator:"CQ 02",evaluated:1,boxes:[{n:1,kind:"approved",fields:[]}],issues:[],raw:[],revision:1}];
   return send({ok:true,rows,status:{source_rows:rows.length,last_success:"2026-12-18T13:00:00Z"}});
  }
  if(url.includes("/vitra-access"))return send((action==="me"||action==="reports_permission")?{ok:true,profile}:action==="login"?{ok:true,profile,session}:{ok:true,users:[],logs:[],action_catalog:[]});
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
 await page.waitForFunction(()=>{const brand=document.querySelector(".sidebar-logo"),account=document.querySelector(".va-account");const host=document.querySelector(innerWidth>900?".vitra-desktop-header":".vitra-sidebar");return !!host&&brand?.parentNode===host&&account?.parentNode===host});
 const result=await page.locator("#vitraKpis").evaluate(root=>{
  const box=e=>e.getBoundingClientRect(),css=e=>getComputedStyle(e),b=box(root);
  const visible=[...root.querySelectorAll(":scope > .vitra-kpi")].filter(el=>el.getClientRects().length);
  const metrics=visible.filter(e=>e.querySelector(".kpi-total")),tools=visible.filter(e=>!e.querySelector(".kpi-total"));
  const calendar=root.querySelector(".vag-kpi"),title=calendar.querySelector(".vag-kpi-title"),sub=calendar.querySelector(".vag-kpi-copy span");
  const welcome=document.querySelector(".home-welcome"),sidebar=document.querySelector(".vitra-sidebar"),header=document.querySelector(".vitra-desktop-header"),brand=document.querySelector(".sidebar-logo"),account=document.querySelector(".va-account");
  const bg=css(innerWidth<=900?sidebar:header).backgroundImage;
  const rect=e=>{const r=box(e);return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,w:r.width,h:r.height}};
  const fits=(e,c)=>e.scrollWidth<=e.clientWidth+2&&box(e).left>=box(c).left-1&&box(e).right<=box(c).right+1&&box(e).bottom<=box(c).bottom+1;
  const geometry=metrics.map(e=>{const label=e.querySelector("small"),icon=e.querySelector(".kpi-icon"),value=e.querySelector("strong"),unit=value.nextElementSibling;
   return {...rect(e),iconInset:box(icon).left-box(e).left,count:value.textContent,unit:unit.textContent,icon:rect(icon),label:rect(label),value:rect(value),unitRect:rect(unit),labelsFit:[label,value,unit].every(x=>fits(x,e))};
  });
  const shortcuts=tools.map(e=>{const icon=e.querySelector(".kpi-icon"),label=e.querySelector(".vag-kpi-title,.vip-kpi-label,.vf-report-label");
   return {...rect(e),icon:rect(icon),label:rect(label),fits:fits(label,e),key:e.dataset.section};
  });
  return {geometry,shortcuts,visibleCount:visible.length,visible:root.getClientRects().length>0,
   bounds:{left:b.left,right:b.right},bad:visible.filter(e=>!fits(e,root)||e.scrollHeight>e.clientHeight+2).map(e=>e.dataset.section),viewport:document.documentElement.scrollWidth<=innerWidth+2,
   canvas:css(document.querySelector(".vitra-shell")).backgroundImage,mainCanvas:css(document.querySelector(".vitra-main")).backgroundColor,header:bg.includes("photo-1504279577054-acfeccf8fc52")&&bg.includes("gradient")&&bg.includes("data:image/svg+xml"),
   identity:css(innerWidth<=900?sidebar:header).backgroundSize.split(",").every(x=>x.trim()==="cover")&&brand.querySelector("strong").textContent==="VITRA"&&brand.querySelector("strong").getClientRects().length>0&&box(brand).right<=box(account).left&&brand.querySelector("small").getClientRects().length>0&&box(brand.querySelector("small")).right<=box(account).left,
   noOverlap:innerWidth>900?brand.parentNode===header&&account.parentNode===header&&box(header).left===0&&Math.abs(box(header).right-innerWidth)<2&&Math.abs(box(sidebar).top-box(header).bottom)<1&&Math.abs(box(sidebar).bottom-innerHeight)<2:brand.parentNode===sidebar&&account.parentNode===sidebar&&box(sidebar).height<=112,
   title:title.textContent,sub:sub.textContent,selected:calendar.classList.contains("is-active"),
   redundant:!!document.querySelector(".vitra-hero,.vitra-footer"),welcomeText:welcome?.innerText||"",
   welcomeFits:!!welcome&&welcome.children.length===1&&welcome.scrollWidth<=welcome.clientWidth+1&&welcome.querySelector("h2").scrollWidth<=welcome.querySelector("h2").clientWidth+1,
   headings:[css(root,"::before"),css(root,"::after")].map(x=>x.content)
  };
 });
 const info=width+" "+JSON.stringify(result),cards=result.geometry,tools=result.shortcuts;
 assert(result.header&&result.identity&&result.noOverlap&&result.viewport&&!result.redundant,"Marca, conta e largura "+info);
 assert(result.canvas.includes("radial-gradient")&&result.canvas.includes("repeating-linear-gradient"),"Fundo ilustrado preservado: "+info);assert.equal(result.mainCanvas,"rgba(0, 0, 0, 0)","Conteúdo não pode ocultar o fundo de videiras");
 assert.equal(result.title,"Calendário de poda");assert.equal(result.sub,"Programação semanal");assert.equal(result.selected,active);
 if(active){
  // Ferramenta em tela própria: os cartões do início não aparecem nem mudam de formato.
  assert.equal(result.visible,false,"Grade não deve aparecer na agenda "+info);assert.equal(await page.locator(".vag-module").isVisible(),true);
 } else {
  assert(result.visible);assert.deepEqual(result.bad,[],"Overflow dashboard "+info);
  assert.equal(cards.length,6);assert.equal(tools.length,result.visibleCount-6);assert(tools.length>=1);
  assert(cards.every(({count,unit})=>Number(count)===1?(unit==="área"||unit==="avaliação"):(unit==="áreas"||unit==="avaliações")),"Concordância dos indicadores");
  assert(Math.max(...cards.map(c=>c.h))-Math.min(...cards.map(c=>c.h))<2,"Altura irregular "+info);
  assert(cards.every(c=>c.labelsFit&&c.icon.bottom<=c.label.top+1&&Math.abs((c.icon.left+c.icon.right-c.left-c.right)/2)<2&&Math.abs((c.label.left+c.label.right-c.left-c.right)/2)<2&&Math.abs((c.value.left+c.unitRect.right-c.left-c.right)/2)<2&&c.label.bottom<=c.value.top+1&&c.unitRect.left>=c.value.right-1),"Métricas alinhadas e legíveis "+info);
  assert.equal(new Set(cards.map(x=>Math.round(x.top))).size,width<=900?3:2);
  assert(Math.max(...cards.map(c=>c.bottom))<Math.min(...tools.map(t=>t.top)),"Ferramentas separadas dos indicadores "+info);
  assert(tools.every(t=>t.fits&&t.icon.bottom<=t.label.top+2&&Math.abs((t.icon.left+t.icon.right-t.left-t.right)/2)<2),"Atalhos compactos e legíveis "+info);
  const rows=new Map();for(const item of [...cards,...tools]){const key=Math.round(item.top);rows.set(key,[...(rows.get(key)||[]),item]);}
  assert([...rows.values()].every(row=>Math.abs(Math.min(...row.map(x=>x.left))-result.bounds.left)<2&&Math.abs(Math.max(...row.map(x=>x.right))-result.bounds.right)<2),"Linhas preenchidas "+info);
  assert(result.welcomeFits);assert.equal(result.welcomeText,"Qualidade em sua essência.");
 }
 if(snapshot){const jpg=active?await page.locator(".vag-module .vag-head").screenshot({type:"jpeg",quality:45}):await page.screenshot({clip:{x:0,y:0,width,height:width>900?780:620},type:"jpeg",quality:68});console.log("HOME_VISUAL_"+width+(active?"_ACTIVE":"_INACTIVE")+" "+jpg.toString("base64"));}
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
  return {ordered:f.bottom<t.top&&t.bottom<r.top,aligned:Math.abs(f.left-t.left)<2&&Math.abs(t.left-r.left)<2,outlined:styles.every(x=>parseFloat(x.borderTopWidth)>=1&&["rgb(250, 248, 240)","rgb(255, 255, 255)"].includes(x.backgroundColor))};
 });
 assert(cards.ordered&&cards.aligned&&cards.outlined,"Painéis de área separados e verticais "+JSON.stringify(cards));
 const headingStyles=await page.locator("#selectedArea .area-information>.area-column>h3").evaluateAll(els=>els.map(e=>{const s=getComputedStyle(e),lum=c=>{const v=(c.match(/\d+(?:\.\d+)?/g)||[]).slice(0,3).map(n=>+n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},ratio=(a,b)=>{const aa=lum(a),bb=lum(b);return (Math.max(aa,bb)+.05)/(Math.min(aa,bb)+.05)};const stops=s.backgroundImage.match(/rgba?\([^)]*\)/g)||[s.backgroundColor];return {color:s.color,bg:s.backgroundImage==="none"?s.backgroundColor:s.backgroundImage,accent:s.borderLeftColor,contrast:Math.min(...stops.map(c=>ratio(s.color,c)))}}));
 assert.equal(headingStyles.length,3);assert(headingStyles.every(x=>Number.isFinite(x.contrast)&&x.contrast>=4.5)&&new Set(headingStyles.map(x=>x.bg)).size===3,"Cabeçalhos com identidade cromática distinta e contraste "+JSON.stringify(headingStyles));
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
 await page.locator(".vp-row").first().waitFor();
 const stock=await page.locator(".vp-list").evaluate(list=>{const rows=[...list.querySelectorAll(".vp-row")];return {count:rows.length,noOverflow:rows.every(x=>x.scrollWidth<=x.clientWidth+2),visible:rows.every(x=>x.getBoundingClientRect().width>0)};});
 assert(stock.count===2&&stock.noOverflow&&stock.visible,"Lista integrada de estoque "+JSON.stringify(stock));
 console.log("DESKTOP_STOCK_VISUAL "+(await page.screenshot({type:"jpeg",quality:55})).toString("base64"));
 await page.locator(".vp-row").first().click();assert(await page.locator(".vp-report-shell").isVisible(),"Detalhe integrado de estoque acessível");
 await page.locator('[data-vp="home"]').click();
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
  assert(["left","justify"].includes(layout.align),"Alinhamento de leitura inválido: "+width);assert.deepEqual({...layout,align:undefined},{align:undefined,last:"start",whiteSpace:"normal",breaks:0,overflow:false,manual:false},"Texto alinhado, sem quebra manual ou overflow: "+width);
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
 assert.equal(await master.page.locator("#vitraKpis > .vitra-kpi:not(:has(.kpi-total))").first().getAttribute("data-section"),"agenda");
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
 const handset=await setup("master",false,false,{native:true,shared:fakeChecks,clock:"2026-12-21T02:59:50Z",username:"carlos.chagas"});
 const device=handset.page;
 await device.waitForFunction(async()=>{
  const g=JSON.parse(localStorage.getItem("vitra_offline_access_v1"));
  try{return !!(await window.VITRA_AGENDA.cache.read(g.agendaKey,604800000))}catch{return false}
 },null,{timeout:8000});
 await device.waitForFunction(()=>document.querySelector('[data-section="stock"] .kpi-total strong')?.textContent==="2");
 assert.equal(await device.locator(".vag-module").count(),0);
 await handset.ctx.setOffline(true);
 await device.waitForFunction(()=>document.documentElement.classList.contains("vitra-offline-mode"));
 // A WebView reabre o HTML montado do próprio armazenamento, com o navegador sem rede.
 await handset.ctx.route(origin+"/native-snapshot",r=>r.fulfill({contentType:"text/html; charset=utf-8",body:assemble(nativeFiles)}));
 await device.reload();
 await device.locator(".vf-report-kpi").tap({timeout:8000});
 const form=device.locator(".vf-dialog");await form.locator("[data-open-mode=contentor]").tap();
 // O APK offline usa os mesmos critérios de identidade da versão online: não iniciar com válvula vazia ou incompleta.
 assert.equal(await form.locator("[data-act=next]").isDisabled(),true);
 await form.locator('[data-meta="area"]').fill("309");
 assert.equal(await form.locator('[data-meta="area"]').getAttribute("aria-invalid"),"true");
 assert.match(await form.locator("[data-field-issue]").textContent(),/Código incompleto/);
 assert.equal(await form.locator("[data-act=next]").isDisabled(),true);
 await form.locator('[data-degrana-area="309B"]').tap();
 assert.equal(await form.locator('[data-meta="area"]').inputValue(),"309B");
 assert.equal(await form.locator("[data-own-variety]").inputValue(),"Arra 15");
 assert.equal(await form.locator("[data-act=next]").isEnabled(),true);
 await form.locator("[data-act=next]").tap();
 for(const [k,v] of [["full","12000"],["empty","2000"],["loose","800"]])await form.locator('[data-weight="1:0:'+k+'"]').fill(v);
 await form.locator("[data-act=next]").tap();assert.match(await form.locator(".vf-result").innerText(),/8,00%/);
 await device.evaluate(()=>{window.Capacitor={Plugins:{VitraPdfExport:{savePdf:async data=>{window.vfOfflineNativePdf=data;return {saved:true}}}}};});
 await form.locator("[data-act=pdf]").tap();await device.waitForFunction(()=>window.vfOfflineNativePdf?.base64&&document.querySelector(".vf-notice")?.textContent.includes("Downloads/VITRA"));assert.match(await device.evaluate(()=>atob(window.vfOfflineNativePdf.base64).slice(0,8)),/%PDF-1.4/);
 await device.reload();await device.waitForFunction(()=>!!window.VitraReportSync&&!!window.VitraTitulacao&&!!window.VitraTitulationProjection);await device.locator(".vf-report-kpi").tap({timeout:8000});await device.locator(".vf-dialog [data-act=history]").tap();await device.waitForFunction(()=>document.querySelectorAll(".vf-history-row").length===1,null,{timeout:8000});assert.equal(await device.locator(".vf-history-row").count(),1);await device.reload();
 // A titulação também deve funcionar pela lista fixa de recursos do APK, sem rede.
 await device.locator(".vf-report-kpi").tap({timeout:8000});await form.locator("[data-act=titulacao]").tap();await form.locator(".vt").waitFor();
 await form.locator("[data-field=area-query]").fill("309B");await form.locator("[data-act=choose-area]").first().tap();
 assert.match(await form.locator("[data-harvest]").innerText(),/04\/01\/2027/);
 await form.locator("[data-field=date]").fill("2026-12-21");await form.locator("[data-field=factor-confirmed]").check();
 const brixValues=["158","154","156","158","160","136","138","140","142","144"], finalValues=["67","98","129","160","191","222","253","284","315","346"];
 assert.equal(await form.locator("[data-k=brix]").count(),0,"Não predeterminar faixas ao selecionar área");
 await form.locator("[data-act=range-preset]").tap();
 assert.equal(await form.locator("[data-k=brix]").count(),10);
 for(let i=0;i<10;i++){await form.locator("[data-k=brix]").nth(i).pressSequentially(brixValues[i]);await form.locator("[data-k=vf]").nth(i).pressSequentially(finalValues[i]);}
 await form.locator("[data-act=save]").tap();await form.locator("[data-notice]").filter({hasText:"Sincronização pendente"}).waitFor({timeout:8000});
 await device.reload();await device.locator(".vf-report-kpi").tap({timeout:8000});await form.locator("[data-act=history]").tap();await form.locator("[data-tit-open]").waitFor({timeout:8000});await form.locator("[data-tit-open]").tap();
 assert.equal(await form.locator("[data-k=brix]").nth(0).inputValue(),"15,8");assert.equal(await form.locator("[data-k=brix]").nth(5).inputValue(),"13,6");
 await device.reload();
 await device.locator(".vip-kpi").tap({timeout:8000});await device.locator(".vip-card").waitFor();
 await device.locator("[data-perf-period=day]").click();await device.locator(".vip-card input[type=date]").fill("2026-12-18");
 assert.equal(await device.locator("[data-vip-total]").innerText(),"3");
 assert((await device.locator(".vip-heading p").innerText()).includes("offline"));
 await device.locator(".vip-back").tap();
 await device.locator('[data-section="stock"]').tap();await device.locator(".vp-row").first().waitFor();assert.equal(await device.locator("[data-vp-count]").innerText(),"2");await device.locator('[data-vp="home"]').tap();
 await device.locator(".vag-kpi").tap({timeout:8000});
 await device.locator(".vag-snapshot").waitFor({timeout:8000});assert.equal(await device.locator("#vitraKpis").isVisible(),false);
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
 assert.equal(await device.locator(".vag-kpi,.vag-row,.vf-report-kpi,.vf-dialog").count(),0);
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
