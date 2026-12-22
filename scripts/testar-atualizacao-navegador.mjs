import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFileSync,existsSync} from "node:fs";
import {chromium} from "playwright-core";
const js=readFileSync("vitra-auto-update.js","utf8");
const make=n=>'<html><head><script src="/vitra-auto-update.js" defer></script></head><body><script>const A={};const stockData='+JSON.stringify(Array(n).fill({id:1}))+';</script><div id="count">'+n+'</div></body></html>';
let remote=565,probes=0,fail=false;
const server=createServer((req,res)=>{
 const u=new URL(req.url,"http://localhost");
 if(u.pathname==="/vitra-auto-update.js"){res.writeHead(200,{"Content-Type":"text/javascript"});return res.end(js)}
 if(u.searchParams.has("_vitra_verificacao")){probes++;if(fail){res.writeHead(503);return res.end("Sem conexão")}}
 const n=u.searchParams.has("old")?554:remote;
 res.writeHead(200,{"Content-Type":"text/html","Cache-Control":"no-store","ETag":'"'+n+'"'});
 res.end(req.method==="HEAD"?undefined:make(n));
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port;
const chrome=[process.env.CHROME_BIN,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium","/opt/google/chrome/chrome"].find(p=>p&&existsSync(p));
const browser=await chromium.launch({headless:true,executablePath:chrome,args:["--no-sandbox","--disable-dev-shm-usage"]});
try{
 const page=await browser.newPage();
 await page.goto(origin+"/?old=1");
 assert.equal(await page.locator("#count").textContent(),"554");
 await page.waitForFunction(()=>window.VitraUpdates&&document.querySelector("#count").textContent==="565",{},{timeout:35000});
 assert(probes>0);
 await page.evaluate(()=>{localStorage.setItem("test_preservado","ok")});
 fail=true;
 assert.equal(await page.evaluate(()=>window.VitraUpdates.check(true)),false);
 assert.equal(await page.locator("#count").textContent(),"565");
 assert.equal(await page.evaluate(()=>localStorage.getItem("test_preservado")),"ok");
 fail=false;remote=566;
 await page.evaluate(()=>{window.VitraUpdates.check(true)});
 await page.waitForFunction(()=>document.querySelector("#count").textContent==="566",{},{timeout:35000});
 assert.equal(await page.evaluate(()=>localStorage.getItem("test_preservado")),"ok");
 console.log("PASSOU: HTML antigo na primeira abertura, atualização manual, falha de rede sem perda de dados.");
}finally{await browser.close();server.close()}

await import('./testar-desempenho-navegador.mjs');
await import('./testar-agenda-navegador.mjs');
