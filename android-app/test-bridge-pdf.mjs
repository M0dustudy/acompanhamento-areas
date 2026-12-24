import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright-core';
const root=resolve("..");
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer((req,res)=>{try{const p=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p));}catch{res.writeHead(500);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
const profile={username:'carlos',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}};
async function setup(p,width=390,touch=true){
 const c=await browser.newContext({viewport:{width,height:844},hasTouch:touch,acceptDownloads:true,serviceWorkers:'block',permissions:['clipboard-read','clipboard-write']});
 await c.route('https://**.supabase.co/**',async route=>{const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});let a;try{a=req.postDataJSON()?.action}catch{}const body=a==='login'?{ok:true,profile:p,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}}:a==='me'?{ok:true,profile:p}:{ok:true,events:[]};await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});});
 const page=await c.newPage();await page.goto(origin);await page.locator('#va-user').fill(p.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));return {c,page};
}
async function open(page,mode){
 await page.locator('.va-account summary').click();await page.locator('#va-mobile-forms').click();const d=page.locator('.vf-dialog');await d.waitFor();if(mode)await d.locator('[data-open-mode='+mode+']').click();return d;
}
async function pick(d,type,values){
 await d.locator('[data-pick='+type+']').click();
 for(const v of values)await d.locator('[data-pick-value="'+v+'"]').check({force:true});
 assert.equal(await d.locator('[data-picked]').innerText(),String(values.length));
 await d.locator('[data-act=pick-confirm]').click();
}
async function qty(d,id,n){const a=d.locator('[data-count="'+id+'"]');await a.fill(String(n));await a.press('Tab');}
async function identify(d){await d.locator('[data-meta=variety]').selectOption('BRS Vitória');await d.locator('[data-meta=area]').fill('TESTE');}

try{
 const {c,page}=await setup(profile);
 const wrapper=readFileSync("src/app.js","utf8").split("// Native PDF channel belongs")[1].split("\n})();")[0];
 const adapter="// Native PDF channel belongs"+wrapper;
 await page.evaluate(code=>{
   window.pdfRequests=[];window.pdfMode="fail";
   window.VitraPdfChannel={postMessage(raw){const j=JSON.parse(raw);window.pdfRequests.push(j);
     if(window.pdfMode==="timeout")return;
     setTimeout(()=>this.onmessage?.({data:JSON.stringify(window.pdfMode==="fail"?{id:j.id,saved:false,message:"Falha MediaStore"}:window.pdfMode==="cancel"?{id:j.id,saved:false,cancelled:true}:{id:j.id,saved:true,filename:j.filename.replace(".pdf"," (1).pdf")})}),0);
   }};
   window.check=()=>{};
   (0,eval)(code);
   const frame=document.createElement("iframe");frame.id="app-test";frame.src="/index.html";frame.style="position:fixed;inset:0;width:100%;height:100%;z-index:999999;border:none";document.body.append(frame);
 },adapter);
 const frame=page.frameLocator("#app-test");
 await frame.locator(".va-account").waitFor({timeout:15000});
 await frame.locator(".va-account summary").click();
 await frame.locator("#va-mobile-forms").click();
 const d=frame.locator(".vf-dialog");await d.waitFor();await d.locator("[data-open-mode=box]").click();
 await pick(d,"classes",["Campesita"]);await pick(d,"lines",["1"]);await qty(d,11,2);
 await d.locator("[data-act=next]").click();
 for(const v of await d.locator("[data-value]").all())await v.fill("250");
 await d.locator("[data-act=next]").click();
 await d.locator("[data-act=pdf]").click();
 await d.locator(".vf-notice").filter({hasText:"Falha MediaStore"}).waitFor();
 assert.match(await d.locator(".vf-notice").innerText(),/Salvar em/);
 assert.equal(await d.locator("[data-act=pdf]").isDisabled(),false);
 await page.evaluate(()=>window.pdfMode="success");
 await d.locator("[data-act=pdf-picker]").click();
 await d.locator(".vf-notice").filter({hasText:"PDF salvo:"}).waitFor();
 assert.match(await d.locator(".vf-notice").innerText(),/\(1\).pdf/);
 const sent=await page.evaluate(()=>window.pdfRequests);
 assert.deepEqual(sent.map(x=>x.mode),["download","picker"]);assert.equal(sent[0].base64,sent[1].base64);
 assert.equal(Buffer.from(sent[0].base64,"base64").subarray(0,8).toString(),"%PDF-1.4");
 await page.evaluate(()=>window.pdfMode="cancel");
 await d.locator("[data-act=pdf-picker]").click();await d.locator(".vf-notice").filter({hasText:"cancelado"}).waitFor();
 await page.evaluate(()=>{window.pdfMode="timeout";const orig=window.setTimeout;window.setTimeout=(f,t,...a)=>orig(f,t===20000?30:t,...a);});
 await d.locator("[data-act=pdf]").click();await d.locator(".vf-notice").filter({hasText:"não confirmou"}).waitFor();
 assert.equal(await d.locator("[data-act=pdf]").isDisabled(),false);
 await page.locator("#app-test").evaluate(el=>{el.contentWindow.HTMLCanvasElement.prototype.getContext=function(){throw Error("Teste de geração");}});
 await d.locator("[data-act=pdf]").click();await d.locator(".vf-notice").filter({hasText:"Falha ao gerar PDF"}).waitFor();
 console.log("PASSOU: iframe real same-origin, adapter real, transporte nativo simulado, falha explicada, SAF, nome duplicado, bytes idênticos, cancelar/timeout, geração falha.");
 await c.close();
}finally{await browser.close();server.close();}
