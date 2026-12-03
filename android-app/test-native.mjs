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
 let commits=0,raw=0,deny=true;
 await ctx.route("https://**.supabase.co/**",async route=>{const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"POST,OPTIONS"};if(route.request().method()==="OPTIONS")return route.fulfill({status:204,headers});let action;try{action=route.request().postDataJSON()?.action}catch{}const body=action==="login"?{ok:true,profile,session:{access_token:"test",refresh_token:"test",expires_at:Math.floor(Date.now()/1000)+3600}}:action==="me"?{ok:true,profile}:{ok:true,events:[]};return route.fulfill({status:200,headers,contentType:"application/json",body:JSON.stringify(body)})});
 await ctx.route("https://api.github.com/**",r=>{commits++;return r.fulfill({status:403,headers:{"Access-Control-Allow-Origin":"*"},body:"rate limit"})});
 await ctx.route("https://raw.githubusercontent.com/**",r=>{raw++;if(deny)return r.fulfill({status:503,headers:{"Access-Control-Allow-Origin":"*"},body:"indisponível"});const name=new URL(r.request().url()).pathname.split("/").pop();const src=name==="index.html"?resolve("..","index.html"):resolve("..",name);if(!existsSync(src)||!statSync(src).isFile())return r.fulfill({status:404});let body=readFileSync(src,"utf8");if(name==="index.html")body=body.replace("const stockData=","/* atualização teste */const stockData=");return r.fulfill({status:200,headers:{"Access-Control-Allow-Origin":"*"},body})});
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
 console.log("PASSOU: autenticação, reabertura offline, fallback de sincronização e preservação de sessão.");
 await ctx.close();
}finally{await browser.close();server.close()}
