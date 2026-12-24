import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFileSync,existsSync,statSync} from "node:fs";
import {resolve,extname} from "node:path";
import {chromium} from "playwright-core";
const root=resolve("www"),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".mjs":"text/javascript",".png":"image/png",".svg":"image/svg+xml"};
const server=createServer((req,res)=>{try{const u=new URL(req.url,"http://localhost"),f=resolve(root,"."+decodeURIComponent(u.pathname==="/" ? "/index.html":u.pathname));if(!f.startsWith(root+"/")||!existsSync(f)||!statSync(f).isFile()){res.writeHead(404);return res.end()}res.writeHead(200,{"Content-Type":types[extname(f)]||"application/octet-stream"});res.end(readFileSync(f))}catch{res.writeHead(500);res.end()}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port,chrome=[process.env.CHROME_BIN,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium","/opt/google/chrome/chrome"].find(p=>p&&existsSync(p));
const browser=await chromium.launch({headless:true,executablePath:chrome,args:["--no-sandbox","--disable-dev-shm-usage"]});
try{
 const ctx=await browser.newContext({viewport:{width:412,height:850},hasTouch:true});
 const profile={username:"teste.apk",display_name:"Teste APK",role:"master",enabled:true,module_access:{}};
 let commits=0,raw=0,deny=true,revision=1,missingResource=false;
 await ctx.route("https://**.supabase.co/**",async route=>{const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"POST,OPTIONS"};if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});let action;try{action=route.request().postDataJSON()?.action}catch{}const body=action==="login"?{ok:true,profile,session:{access_token:"test",refresh_token:"test",expires_at:Math.floor(Date.now()/1000)+3600}}:action==="me"?{ok:true,profile}:{ok:true,events:[]};return route.fulfill({status:200,headers,contentType:"application/json",body:JSON.stringify(body)})});
 await ctx.route("https://api.github.com/**",r=>{commits++;return r.fulfill({status:403,headers:{"Access-Control-Allow-Origin":"*"},body:"rate limit"})});
 await ctx.route("https://raw.githubusercontent.com/**",r=>{raw++;if(deny||(missingResource&&r.request().url().includes("/vitra-areas.js")))return r.fulfill({status:503,headers:{"Access-Control-Allow-Origin":"*"},body:"indisponível"});const name=new URL(r.request().url()).pathname.split("/").pop();const src=name==="index.html"?resolve("..","index.html"):resolve("..",name);if(!existsSync(src)||!statSync(src).isFile())return r.fulfill({status:404});let body=readFileSync(src,"utf8");if(name==="index.html")body=body.replace("const stockData=","/* atualização teste */const stockData=").replace("</body>",'<div id="audit-revision" hidden>'+revision+'</div></body>');return r.fulfill({status:200,headers:{"Access-Control-Allow-Origin":"*"},body})});
 let page=await ctx.newPage();await page.goto(origin);
 let frame=page.frameLocator("#view");await frame.locator("#va-user").fill("teste.apk");await frame.locator("#va-password").fill("senha");await frame.locator("#va-submit").click();
 await frame.locator(".va-account").waitFor();
 await page.waitForFunction(()=>document.querySelector("#view").contentWindow.localStorage.getItem("vitra_offline_access_v1"));
 // Fechar processo de página, abrir novamente com rede externa bloqueada e navigator offline.
 await page.close();await ctx.setOffline(true);page=await ctx.newPage();
 // O servidor local representa os recursos embutidos no APK; manter HTTP local acessível.
 await ctx.setOffline(false);await page.addInitScript(()=>Object.defineProperty(Navigator.prototype,"onLine",{get:()=>false,configurable:true}));
 await page.goto(origin);frame=page.frameLocator("#view");await frame.locator(".va-account").waitFor();
 assert.equal(await page.evaluate(()=>document.querySelector("#view").contentDocument.documentElement.classList.contains("vitra-offline-mode")),true);
 assert.equal(await page.evaluate(()=>document.querySelector("#view").contentDocument.documentElement.classList.contains("va-locked")),false);
 await page.close();deny=false;page=await ctx.newPage();await page.goto(origin);
 await page.frameLocator("#view").locator(".va-account").waitFor();
 await page.waitForFunction(()=>!!window.VitraNative);
 await page.evaluate(()=>window.VitraNative.sync());
 await page.waitForFunction(()=>document.querySelector("#view").srcdoc.includes("atualização teste"),{},{timeout:65000});
 assert(commits>0&&raw>0,"Fallback GitHub Raw não exercitado");
 assert.equal(await page.evaluate(()=>!!document.querySelector("#view").contentWindow.localStorage.getItem("vitra_offline_access_v1")),true);
 assert.equal(await page.frameLocator("#view").locator("#audit-revision").textContent(),"1");
 // A later synchronization status must not cover modal footer controls.
 await page.evaluate(()=>{const d=document.querySelector("#view").contentDocument,modal=d.createElement("dialog");modal.id="va-management-modal";modal.className="vf-dialog";d.body.append(modal);modal.showModal();});
 await page.waitForFunction(()=>document.querySelector("#sync-status").hasAttribute("data-form-open"));
 assert.equal(await page.locator("#sync-status").evaluate(el=>getComputedStyle(el).display),"none");
 await page.evaluate(()=>document.querySelector("#view").contentDocument.querySelector("#va-management-modal").remove());
 await page.waitForFunction(()=>!document.querySelector("#sync-status").hasAttribute("data-form-open"));
 await page.close();revision=2;page=await ctx.newPage();await page.goto(origin);
 await page.frameLocator("#view").locator(".va-account").waitFor();
 await page.evaluate(()=>window.VitraNative.sync());
 await page.waitForFunction(()=>document.querySelector("#view").contentDocument.querySelector("#audit-revision")?.textContent==="2",{},{timeout:65000});
 const dash=await (await page.locator("#view").elementHandle()).contentFrame();
 for(const width of [320,360,390,412,768,1024,1366,1920]){
  await page.setViewportSize({width,height:900});
  const result=await dash.evaluate(()=>{
   const bad=[];let areas=0,stocks=0;
   const check=(key,selectors)=>{for(const n of document.querySelectorAll(selectors))if(n.getClientRects().length&&n.clientWidth&&n.scrollWidth>n.clientWidth+3)bad.push(key+" "+n.className);if(document.documentElement.scrollWidth>innerWidth+2)bad.push(key+" viewport")};
   showHome();check("Início",".vitra-kpi");
   for(const [status,codes] of Object.entries(groups)){ps(status);for(const code of codes){pa(code);areas++;const card=document.querySelector("#area-"+code),info=card?.querySelector(".area-information");if(!info||info.clientWidth<card.clientWidth-4)bad.push(code+" largura");check(code,".area-column,.vtp-navigation,.vtp-overview-row,.field-quality-grid,.recep-class");for(const tab of [...card.querySelectorAll(".vtp [data-vtp-view]")]){tab.click();check(code,".area-column,.vtp-navigation,.vtp-overview-row,.field-quality-grid,.recep-class")}}}
   openExternalReception();check("Externa",".external-reception-columns,.area-column");
   stockOpen=true;stockDetail=false;stockFilter="all";stockSearch="";stockVisibleLimit=stockData.length;renderStock();check("Lista",".stock-record-card,.stock-record-footer");
   for(const [key,rows] of stockGroups()){stockOpen=true;stockDetail=true;stockGroup=key;stockLot=rows[0].lot;stockReport=rows[0].id;renderStock();stocks++;check(rows[0].id,".stockgrid,.stockbox,.stock-box-detail,.stockbadge")}
   return {areas,stocks,bad:bad.slice(0,20)};
  });assert.deepEqual(result.bad,[],"Layout APK "+width);console.log("PASSOU APK "+width+"px "+result.areas+" áreas "+result.stocks+" estoques");
 }
 await page.close();page=await ctx.newPage();await page.addInitScript(()=>Object.defineProperty(Navigator.prototype,"onLine",{get:()=>false,configurable:true}));await page.goto(origin);
 await page.frameLocator("#view").locator(".va-account").waitFor();
 assert.equal(await page.frameLocator("#view").locator("#audit-revision").textContent(),"2");
 await page.close();revision=3;missingResource=true;page=await ctx.newPage();await page.goto(origin);
 await page.frameLocator("#view").locator(".va-account").waitFor();
 await page.evaluate(()=>window.VitraNative.sync());
 assert.equal(await page.frameLocator("#view").locator("#audit-revision").textContent(),"2","Revisão incompleta não pode substituir o snapshot");
 await page.close();page=await ctx.newPage();await page.addInitScript(()=>Object.defineProperty(Navigator.prototype,"onLine",{get:()=>false,configurable:true}));await page.goto(origin);
 await page.frameLocator("#view").locator(".va-account").waitFor();
 assert.equal(await page.frameLocator("#view").locator("#audit-revision").textContent(),"2");
 console.log("PASSOU: autenticação, revisão B persistida offline, revisão C recusada, layout de áreas e estoque, fallback e sessão.");
 await ctx.close();
}finally{await browser.close();server.close()}

