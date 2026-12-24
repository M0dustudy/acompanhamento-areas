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
 await page.locator('.va-account summary').click();await page.locator('#va-mobile-forms').click();const dialog=page.locator('.vf-dialog');await dialog.waitFor();if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'report-menu.png'});await dialog.locator('[data-open-mode=class]').click();
 assert.equal(await dialog.locator('[data-act=next]').isDisabled(),true);
 await dialog.locator('[data-grouping]').selectOption('line');await dialog.locator('[data-meta=cls]').selectOption('Campesita');await dialog.locator('[data-meta=pack]').selectOption('Cumbuca 500 g');
 await dialog.locator('[data-add-line]').selectOption('1');await dialog.locator('[data-add-line]').selectOption('2');await dialog.locator('[data-line="2"]').click();await dialog.locator('[data-add-line]').selectOption('3');assert.equal(await dialog.locator('.vf-selected-row').count(),2);
 await dialog.locator('[data-count="1"]').fill('3');await dialog.locator('[data-count="1"]').press('Tab');
 await dialog.locator('[data-count="3"]').fill('2');await dialog.locator('[data-count="3"]').press('Tab');
 assert.match(await dialog.locator('.vf-total').innerText(),/5 caixas/);
 const colors=async sel=>dialog.locator(sel).evaluate(e=>{const c=getComputedStyle(e);return [c.color,c.webkitTextFillColor,c.backgroundColor]});
 assert.equal(await dialog.locator('[data-line="1"]').getAttribute('aria-label'),'Remover linha 1');
 assert.deepEqual((await colors('[data-act="next"]')).slice(0,2),['rgb(255, 255, 255)','rgb(255, 255, 255)']);
 assert.deepEqual((await colors('.vf-back')).slice(0,2),['rgb(255, 255, 255)','rgb(255, 255, 255)']);
 assert.equal(await dialog.locator('.vf-body').evaluate(e=>e.scrollWidth<=e.clientWidth),true);if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'setup.png'});
 await dialog.locator('[data-act=next]').click();assert.equal(await dialog.locator('[data-value]').count(),5);assert.equal(await dialog.locator('[data-value^="2:"]').count(),0);
 await dialog.locator('[data-value="1:0"]').fill('101');assert.equal(await dialog.locator('[data-act=next]').isDisabled(),true);
 await dialog.locator('[data-value="1:0"]').fill('0');assert.match(await dialog.locator('[data-progress]').innerText(),/1\/5/);
 await dialog.locator('[data-value="1:0"]').press('Enter');assert.equal(await dialog.locator('[data-value="1:1"]').evaluate(e=>e===document.activeElement),true);
 await page.setViewportSize({width:390,height:430}); await page.waitForFunction(()=>document.querySelector('.vf-dialog')?.classList.contains('vf-keyboard'));assert.equal(await dialog.locator('.vf-footer').isVisible(),false);
 await page.setViewportSize({width:390,height:844}); await page.waitForFunction(()=>!document.querySelector('.vf-dialog')?.classList.contains('vf-keyboard'));
 const vals=['1,2','2,4','3,1','1,7','1,6'];for(let i=0;i<vals.length;i++)await dialog.locator('[data-value]').nth(i).fill(vals[i]);
 assert.match(await dialog.locator('[data-average]').innerText(),/2,00%/);
 await dialog.locator('[data-edit="3:1"]').click();await dialog.locator('[data-extra="3:1:cls"]').selectOption('Extra A');await dialog.locator('[data-edit="3:1"]').click();
 if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'entry.png'});
 await dialog.locator('[data-act=next]').click();assert.match(await dialog.locator('.vf-result').innerText(),/2,00%/);assert.equal(await dialog.locator('.vf-summary-line').count(),2);
 assert.equal((await dialog.innerText()).split('Cumbuca 500 g').length-1,1);
 assert.match(await dialog.innerText(),/Extra A/);assert.equal((await dialog.innerText()).split('Campesita').length-1,1);assert.match(await dialog.innerText(),/Padrão:/);
 assert.equal(await dialog.locator('.vf-body').evaluate(e=>e.scrollWidth<=e.clientWidth),true);assert.doesNotMatch(await dialog.innerText(),/Linha 2/);
 if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'report.png'});
 await dialog.locator('[data-act=copy]').click();assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Linha 3/);assert.doesNotMatch(await page.evaluate(()=>navigator.clipboard.readText()),/Linha 2/);
 const copied=await page.evaluate(()=>navigator.clipboard.readText());assert.equal(copied.split('Cumbuca 500 g').length-1,1);assert.match(copied,/Extra A/);assert.equal(copied.split('Campesita').length-1,1);assert.match(copied,/Padrão:/);assert.match(copied,/Média de degrana: 2,00%/);assert.doesNotMatch(copied,/Carlos|avaliador/i);assert.match(copied,/\*RESULTADO GERAL\*/);assert.match(copied,/_Média da linha:/);assert.doesNotMatch(await dialog.innerText(),/Carlos|avaliador/i);
 await page.evaluate(()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async payload=>{window.vfSharedPayload=payload}});});
 await dialog.locator('[data-act=share-image]').click();assert.equal(await page.evaluate(()=>window.vfSharedPayload.files[0].type),'image/png');
 await page.evaluate(()=>{window.vfSharedPayload=null;});
 const [download]=await Promise.all([page.waitForEvent('download'),dialog.locator('[data-act=pdf]').click()]);await download.saveAs('teste-degrana.pdf');assert.equal(await page.evaluate(()=>window.vfSharedPayload),null);assert.equal(readFileSync('teste-degrana.pdf').subarray(0,8).toString(),'%PDF-1.4');
 await dialog.locator('[data-act=share-pdf]').click();assert.equal(await page.evaluate(()=>window.vfSharedPayload.files[0].type),'application/pdf');
 await page.setViewportSize({width:1366,height:900});await dialog.waitFor({state:'detached'});assert.equal(await page.locator('#va-mobile-forms').isVisible(),false);
 await c.close();
 for(const width of [320,360,412,768]){const x=await setup(profile,width,true);await x.page.locator('.va-account summary').click();await x.page.locator('#va-mobile-forms').click();const dlg=x.page.locator('.vf-dialog');await dlg.waitFor();await dlg.locator('[data-open-mode=class]').click();
 await dlg.locator('[data-grouping]').selectOption('line');await dlg.locator('[data-meta=cls]').selectOption('Campesita');await dlg.locator('[data-meta=pack]').selectOption('Cumbuca 500 g');await dlg.locator('[data-add-line]').selectOption('1');await dlg.locator('[data-add-line]').selectOption('2');await dlg.locator('[data-qty="1"][data-delta="1"]').click();assert.equal(await dlg.locator('.vf-body').evaluate(e=>e.scrollWidth<=e.clientWidth),true);
 await dlg.locator('[data-act=next]').click();assert.equal(await dlg.locator('[data-value]').count(),3);for(const v of await dlg.locator('[data-value]').all())await v.fill('2');assert.equal(await dlg.locator('.vf-body').evaluate(e=>e.scrollWidth<=e.clientWidth),true);await dlg.locator('[data-act=next]').click();assert.equal(await dlg.locator('.vf-body').evaluate(e=>e.scrollWidth<=e.clientWidth),true);assert.equal((await dlg.innerText()).split('Campesita').length-1,1);if(process.env.VF_SCREENSHOTS)await x.page.screenshot({path:'report-'+width+'.png'});await dlg.locator('[data-act=copy]').click();await dlg.locator('[data-act=new]').click();assert.equal(await dlg.locator('.vf-selected-row').count(),0);await x.c.close();}
 // Classification-only mode, preserving actual (non-sequential) box IDs.
 const a=await setup(profile,390,true);await a.page.locator('.va-account summary').click();await a.page.locator('#va-mobile-forms').click();const ag=a.page.locator('.vf-dialog');await ag.locator('[data-open-mode=class]').click();
 await ag.locator('[data-add-line]').selectOption('3');await ag.locator('[data-add-line]').selectOption('4');
 await ag.locator('[data-count="3"]').fill('2');await ag.locator('[data-count="3"]').press('Tab');
 await ag.locator('[data-act=next]').click();await ag.locator('[data-value="3:0"]').fill('5,5');await ag.locator('[data-value="3:1"]').fill('4,5');await ag.locator('[data-value="4:0"]').fill('8');
 await ag.locator('[data-box-number="3:1"]').fill('1');assert.equal(await ag.locator('[data-act=next]').isDisabled(),true);await ag.locator('[data-box-number="3:1"]').fill('6');assert.equal(await ag.locator('[data-act=next]').isDisabled(),false);
 await ag.locator('[data-act=next]').click();assert.match(await ag.innerText(),/Extra A/);assert.match(await ag.innerText(),/Caixa 06/);assert.doesNotMatch(await ag.innerText(),/Linha [0-9]/);
 await ag.locator('[data-act=copy]').click();const classText=await a.page.evaluate(()=>navigator.clipboard.readText());assert.match(classText,/Caixa 06 — 4,50%/);assert.match(classText,/Média de degrana: 6,00%/);assert.doesNotMatch(classText,/Linha [0-9]/);
 if(process.env.VF_SCREENSHOTS){await a.page.screenshot({path:'report-class.png'});const [pic]=await Promise.all([a.page.waitForEvent('download'),ag.locator('[data-act=share-image]').click()]);await pic.saveAs('report-visual-class.png');}
 await ag.locator('[data-act=new]').click();await ag.locator('[data-open-mode=contentor]').click();await ag.locator('[data-count="1"]').fill('2');await ag.locator('[data-count="1"]').press('Tab');
 await ag.locator('[data-act=next]').click();
 for(const [i,full,empty,loose] of [[0,'12','2','1'],[1,'22','2','1']]){for(const [key,v] of [['full',full],['empty',empty],['loose',loose]])await ag.locator('[data-weight="1:'+i+':'+key+'"]').fill(v);}
 assert.match(await ag.locator('[data-average]').innerText(),/6,67%/);assert.match(await ag.locator('[data-net="1:0"]').innerText(),/10,000 kg/);
 await ag.locator('[data-weight="1:1:loose"]').fill('21');assert.equal(await ag.locator('[data-act=next]').isDisabled(),true);await ag.locator('[data-weight="1:1:loose"]').fill('1');
 if(process.env.VF_SCREENSHOTS)await a.page.screenshot({path:'entry-contentor.png'});
 await ag.locator('[data-act=next]').click();assert.match(await ag.locator('.vf-result').innerText(),/6,67%/);assert.match(await ag.innerText(),/Contentor 02/);await ag.locator('[data-act=copy]').click();const contentorText=await a.page.evaluate(()=>navigator.clipboard.readText());assert.match(contentorText,/Peso total da uva: 30,000 kg/);assert.match(contentorText,/Percentual geral: 6,67%/);assert.doesNotMatch(contentorText,/avaliador|Caixa [0-9]/i);
 const [contentorDownload]=await Promise.all([a.page.waitForEvent('download'),ag.locator('[data-act=pdf]').click()]);await contentorDownload.saveAs('teste-contentor.pdf');
 if(process.env.VF_SCREENSHOTS){await a.page.screenshot({path:'report-contentor.png'});const [pic]=await Promise.all([a.page.waitForEvent('download'),ag.locator('[data-act=share-image]').click()]);await pic.saveAs('report-visual-contentor.png');}await a.c.close();
 for(const [p,w,t] of [[{...profile,role:'member'},390,true],[{...profile,username:'outro',display_name:'Outro'},390,true],[profile,1024,false],[profile,1366,false],[profile,1920,false],[profile,390,false]]){const x=await setup(p,w,t);assert.equal(await x.page.locator('#va-mobile-forms').count(),0);await x.c.close();}
 console.log('PASSOU: formulário apenas Carlos mestre móvel; cinco caixas, linhas escolhidas, validação, edição individual, média, PDF e cópia; oculto para colaborador e desktop.');
}finally{await browser.close();server.close();}
