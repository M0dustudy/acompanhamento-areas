import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFileSync,existsSync} from "node:fs";
import {chromium} from "playwright-core";
const sources=Object.fromEntries(["vitra-sw.js","vitra-offline.js","vitra-auto-update.js"].map(n=>[n,readFileSync(n,"utf8")]));
let revision=1,fail=false,pdfFetches=0;
const html=()=>'<html><head><script src="./fixture.js?v='+revision+'" defer></script><script src="./vitra-offline.js" defer></script><script src="./vitra-auto-update.js" defer></script></head><body><script>const A={};const stockData=[{id:'+revision+'}];const titulacaoRuas={};</script><div id="revision">'+revision+'</div></body></html>';
const server=createServer((req,res)=>{
 const u=new URL(req.url,"http://localhost"),name=u.pathname.slice(1);
 if(name.endsWith(".pdf")){pdfFetches++;res.writeHead(404);return res.end()}
 if(name==="fixture.js"&&fail&&u.searchParams.get("v")==="3"){res.writeHead(503);return res.end("falha")}
 const body=name==="index.html"||!name?html():sources[name]??(name==="fixture.js"?"window.fixture="+u.searchParams.get("v"):"");
 res.writeHead(200,{"Content-Type":name.endsWith(".js")?"application/javascript":"text/html","Cache-Control":"no-store","ETag":'"'+revision+'"'});
 res.end(req.method==="HEAD"?undefined:body);
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port,chrome=[process.env.CHROME_BIN,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium"].find(p=>p&&existsSync(p));
const browser=await chromium.launch({headless:true,executablePath:chrome,args:["--no-sandbox","--disable-dev-shm-usage"]});
try{
 const ctx=await browser.newContext();
 await ctx.route("https://cdn.jsdelivr.net/**",r=>r.fulfill({status:200,contentType:"application/javascript",body:"export {};"}));
 let page=await ctx.newPage();
 await page.goto(origin);await page.waitForFunction(()=>navigator.serviceWorker.controller&&window.VitraOffline);
 assert.equal(await page.locator("#revision").textContent(),"1");
 assert.equal(await page.evaluate(()=>window.VitraOffline.sync()),true);
 // PDF previamente consultado (o outro teste abre PDF real no visualizador).
 await page.evaluate(async()=>{const c=await caches.open("vitra-pdfs-v1");await c.put(location.origin+"/relatorios/visitado.pdf",new Response("%PDF-1.7 teste"))});
 revision=2;
 await page.evaluate(()=>window.VitraUpdates.check(true));
 await page.waitForFunction(()=>document.querySelector("#revision")?.textContent==="2",{},{timeout:45000});
 assert.equal(await page.evaluate(()=>window.fixture),2);
 assert.equal(await page.evaluate(()=>window.VitraOffline.sync()),true);
 await page.close();await ctx.setOffline(true);page=await ctx.newPage();await page.goto(origin);
 assert.equal(await page.locator("#revision").textContent(),"2");assert.equal(await page.evaluate(()=>window.fixture),2);
 assert.equal(await page.evaluate(async()=>!!(await (await caches.open("vitra-pdfs-v1")).match(location.origin+"/relatorios/visitado.pdf"))),true);
 assert.equal(pdfFetches,0);
 await ctx.setOffline(false);revision=3;fail=true;
 assert.equal(await page.evaluate(()=>window.VitraOffline.sync()),false);
 await page.close();await ctx.setOffline(true);page=await ctx.newPage();await page.goto(origin);
 assert.equal(await page.locator("#revision").textContent(),"2");assert.equal(await page.evaluate(()=>window.fixture),2);
 assert.equal(await page.evaluate(async()=> (await (await caches.open("vitra-pdfs-v1")).keys()).length),1);
 console.log("PASSOU: revisão B sincronizada e reaberta offline, revisão C incompleta recusada, PDF anterior preservado, zero PDFs pré-baixados.");
 await ctx.close();
}finally{await browser.close();server.close()}
