import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright-core';
const root=process.cwd();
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
try{
 const {c,page}=await setup(profile);
 await page.locator('.va-account summary').click();await page.locator('#va-mobile-forms').click();const dialog=page.locator('.vf-dialog');await dialog.waitFor();
 assert.equal(await dialog.locator('[data-act=next]').isDisabled(),true);
 await dialog.locator('[data-meta=cls]').selectOption('Campesita');await dialog.locator('[data-meta=pack]').selectOption('Cumbuca 500 g');
 await dialog.locator('[data-line="1"]').click();await dialog.locator('[data-line="3"]').click();
 await dialog.locator('[data-count="1"]').fill('3');await dialog.locator('[data-count="1"]').press('Tab');
 await dialog.locator('[data-count="3"]').fill('2');await dialog.locator('[data-count="3"]').press('Tab');
 assert.match(await dialog.locator('.vf-total').innerText(),/5 caixas/);if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'setup.png'});
 await dialog.locator('[data-act=next]').click();assert.equal(await dialog.locator('[data-value]').count(),5);assert.equal(await dialog.locator('[data-value^="2:"]').count(),0);
 await dialog.locator('[data-value="1:0"]').fill('101');assert.equal(await dialog.locator('[data-act=next]').isDisabled(),true);
 const vals=['1,2','2,4','3,1','1,7','1,6'];for(let i=0;i<vals.length;i++)await dialog.locator('[data-value]').nth(i).fill(vals[i]);
 assert.match(await dialog.locator('[data-average]').innerText(),/2,00%/);
 await dialog.locator('[data-edit="3:1"]').click();await dialog.locator('[data-extra="3:1:cls"]').selectOption('Extra A');await dialog.locator('[data-edit="3:1"]').click();
 if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'entry.png'});
 await dialog.locator('[data-act=next]').click();assert.match(await dialog.locator('.vf-result').innerText(),/2,00%/);assert.equal(await dialog.locator('.vf-summary-line').count(),2);assert.doesNotMatch(await dialog.innerText(),/Linha 2/);
 if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'report.png'});
 await dialog.locator('[data-act=copy]').click();assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Linha 3/);assert.doesNotMatch(await page.evaluate(()=>navigator.clipboard.readText()),/Linha 2/);
 const [download]=await Promise.all([page.waitForEvent('download'),dialog.locator('[data-act=pdf]').click()]);await download.saveAs('teste-degrana.pdf');
 await page.setViewportSize({width:1366,height:900});await dialog.waitFor({state:'detached'});assert.equal(await page.locator('#va-mobile-forms').isVisible(),false);
 await c.close();
 for(const [p,w,t] of [[{...profile,role:'member'},390,true],[{...profile,username:'outro',display_name:'Outro'},390,true],[profile,1366,false],[profile,390,false]]){const x=await setup(p,w,t);assert.equal(await x.page.locator('#va-mobile-forms').count(),0);await x.c.close();}
 console.log('PASSOU: formulário apenas Carlos mestre móvel; cinco caixas, linhas escolhidas, validação, edição individual, média, PDF e cópia; oculto para colaborador e desktop.');
}finally{await browser.close();server.close();}
