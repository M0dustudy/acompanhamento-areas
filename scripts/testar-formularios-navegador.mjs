import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright-core';
import {normalizeDegrana} from '../tools/vitra-agenda/report-core.ts';
const cloudReports=new Map();
const root=process.cwd();
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer((req,res)=>{try{const p=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p));}catch{res.writeHead(500);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
const profile={username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}};
async function setup(p,width=390,touch=true,sw='block'){
 const requests=[];
 const c=await browser.newContext({viewport:{width,height:844},hasTouch:touch,acceptDownloads:true,serviceWorkers:sw,permissions:['clipboard-read','clipboard-write']});
 await c.route('https://**.supabase.co/**',async route=>{const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});let a,payload;try{payload=req.postDataJSON();a=payload?.action}catch{}if(req.url().includes('/vitra-reports')){let body,status=200;const owner=p.role==='master'&&p.username==='carlos.chagas',canView=owner||p.module_access?.reports===true,canWrite=owner||p.action_access?.reports_write===true;if(a==='list'){body=canView?{ok:true,reports:[...cloudReports.values()],next_offset:null}:{ok:false,message:'Sem autorização'};status=canView?200:403;}else if(a==='titulation_results'){body={ok:true,reports:[],next_offset:null};}else if(a==='save'&&canView&&canWrite){try{const old=cloudReports.get(payload.id);if(old&&old.revision!==payload.expected_revision){status=409;body={ok:false,current:old,message:'Conflito'};}else{const report={id:payload.id,type:payload.type,payload:normalizeDegrana(payload.payload,payload.id,payload.type),revision:(old?.revision||0)+1,created_at:old?.created_at||new Date().toISOString(),updated_at:new Date().toISOString()};cloudReports.set(report.id,report);body={ok:true,report};}}catch(e){status=400;body={ok:false,message:e.message};}}else{status=403;body={ok:false,message:'Sem autorização'};}return route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(body)});}if(a==='reports_permission'){requests.push(payload.operation);const titular=p.role==='master'&&p.username==='carlos.chagas';const allowed=p.enabled===true&&(titular||(p.role==='member'&&p.module_access?.reports===true&&(payload.operation==='view'||p.action_access?.[payload.operation]===true)));if(!allowed)return route.fulfill({status:403,headers,contentType:'application/json',body:JSON.stringify({error:'Sem autorização'})});}if(req.url().includes('/vitra-etiquetas')){const rows=a==='history'?[{id:'12345678-1234-1234-1234-123456789abc',client:'caco',variety:'vitoria',label_kind:'caixa',created_at:'2026-12-28T12:00:00Z',review_status:'pendente'}]:[];return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({ok:true,rows})});}const body=a==='login'?{ok:true,profile:p,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}}:(a==='me'||a==='reports_permission')?{ok:true,profile:p}:{ok:true,events:[]};await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});});
 const page=await c.newPage();await page.goto(origin);await page.locator('#va-user').fill(p.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));return {c,page,requests};
}
async function open(page,mode){
 assert.equal(await page.locator('#va-mobile-forms').count(),0);await page.locator('.vf-report-kpi').click();const d=page.locator('.vf-dialog');await d.waitFor();assert(await d.evaluate(e=>{const r=e.getBoundingClientRect();return Math.abs(r.left)<2&&Math.abs(r.top)<2&&Math.abs(r.width-innerWidth)<2&&Math.abs(r.height-(visualViewport?.height||innerHeight))<2;}),'Relatórios devem ocupar a tela inteira');if(mode)await d.locator('[data-open-mode='+mode+']').click();return d;
}
async function pick(d,type,values){
 await d.locator('[data-pick='+type+']').click();
 for(const v of values)await d.locator('[data-pick-value="'+v+'"]').check({force:true});
 assert.equal(await d.locator('[data-picked]').innerText(),String(values.length));
 await d.locator('[data-act=pick-confirm]').click();
}
async function qty(d,id,n){const a=d.locator('[data-count="'+id+'"]');await a.fill(String(n));await a.press('Tab');}
// Regressão: PDF de diretoria não pode conter fragmentos de marcação HTML.
function validatePdfText(bytes,expected){
 const raw=Buffer.isBuffer(bytes)?bytes.toString('latin1'):String(bytes);
 assert.doesNotMatch(raw,/<\/?(?:body|html|script|style)\b/i,'Marcação HTML indevida no PDF');
 assert(raw.includes('Degrana \\('+expected+'\\)'), 'Cabeçalho Degrana precisa preservar os parênteses');
}
async function identify(d){await d.locator('[data-meta=variety]').selectOption('BRS Vitória');await d.locator('[data-meta=area]').fill('TESTE');}
try{
 const {c,page}=await setup(profile);
 await page.evaluate(()=>Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:undefined}));
 const d=await open(page);if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'forms-menu.png'});await d.locator('[data-open-mode=box]').click();
 assert.equal(await d.locator('[data-act=next]').isDisabled(),true);await identify(d);
 await pick(d,'classes',['Campesita','Extra']);await pick(d,'lines',['1','3','5']);
 assert.equal(await d.locator('.vf-matrix-line').count(),3);assert.equal(await d.locator('[data-count]').count(),6);
 await qty(d,11,2);await qty(d,34,1);await qty(d,51,1);
 assert.match(await d.locator('[data-total]').innerText(),/4 caixas/);
 if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'setup.png'});
 await d.locator('[data-act=next]').click();await d.locator('.vf-measurements').waitFor();assert.equal(await d.locator('[data-value]').count(),4);assert.equal(await d.locator('[data-value^="14:"]').count(),0);
 const vals=['100','200','350','550'];for(let i=0;i<vals.length;i++)await d.locator('[data-value]').nth(i).fill(vals[i]);
 assert.equal(await d.locator('[data-value="11:0"]').inputValue(),'1,00');assert.equal(await d.locator('[data-value="11:1"]').inputValue(),'2,00');
 const first=d.locator('[data-value="11:0"]');await first.fill('');await first.pressSequentially('514');assert.equal(await first.inputValue(),'5,14');await first.fill('10100');assert.equal(await d.locator('[data-act=next]').isDisabled(),true);await first.fill('100');
 await d.locator('[data-box-number="11:1"]').fill('1');assert.equal(await d.locator('[data-act=next]').isDisabled(),true);await d.locator('[data-box-number="11:1"]').fill('6');
 assert.match(await d.locator('[data-average]').innerText(),/3,00%/);
 if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'entry.png'});
 await d.locator('[data-act=next]').click();await d.locator('.vf-result').waitFor();assert.match(await d.locator('.vf-result').innerText(),/3,00%/);assert.match(await d.innerText(),/Linha 1 · Campesita/);assert.match(await d.innerText(),/Linha 3 · Extra/);assert.match(await d.innerText(),/Caixa 06/);assert.doesNotMatch(await d.innerText(),/Linha 1 · Extra/);assert.match(await d.innerText(),/Médias por classificação/);assert.equal(await d.locator('[data-act^=share]').count(),0);
 assert.match(await d.locator('.vf-notice').innerText(),/Salvo na nuvem|sincronização pendente/i);
 if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'report.png'});
 await d.locator('[data-act=copy]').click();await page.waitForFunction(()=>document.querySelector('.vf-notice')?.textContent.includes('copiado'));const txt=await page.evaluate(()=>navigator.clipboard.readText());assert.match(txt,/Média de degrana: 3,00%/);assert.match(txt,/MÉDIAS POR CLASSIFICAÇÃO/);assert.doesNotMatch(txt,/avaliador|Linha 1 · Extra/i);
 const [download]=await Promise.all([page.waitForEvent('download'),d.locator('[data-act=pdf]').click()]);await download.saveAs('teste-degrana.pdf');validatePdfText(readFileSync('teste-degrana.pdf'),'%');assert.equal(readFileSync('teste-degrana.pdf').subarray(0,8).toString(),'%PDF-1.4');assert.match(readFileSync('teste-degrana.pdf').toString('latin1'),/\/MediaBox \[0 0 595 842\]/);assert.equal(await d.locator('a[download]').count(),1);
 await page.evaluate(()=>{window.Capacitor={Plugins:{VitraPdfExport:{savePdf:async data=>{window.vfNativePdf=data;return {saved:true}}}}};});
 await d.locator('[data-act=pdf]').click();await page.waitForFunction(()=>window.vfNativePdf?.base64&&document.querySelector('.vf-notice')?.textContent.includes('Downloads/VITRA'));assert.match(await d.locator('.vf-notice').innerText(),/Downloads\/VITRA/);assert.match(await page.evaluate(()=>atob(window.vfNativePdf.base64).slice(0,8)),/%PDF-1.4/);validatePdfText(await page.evaluate(()=>atob(window.vfNativePdf.base64)),'%');await page.evaluate(()=>{window.Capacitor={PluginHeaders:[{name:"VitraPdfExport",methods:[{name:"savePdf",rtype:"promise"}]}],nativePromise:async (name,method,args)=>{window.vfNativePdf={name,method,...args};return {saved:true}}};});await d.locator('[data-act=pdf]').click();await page.waitForFunction(()=>window.vfNativePdf?.name==='VitraPdfExport'&&document.querySelector('[data-act=pdf]')?.disabled===false);assert.equal(await page.evaluate(()=>window.vfNativePdf.name),'VitraPdfExport');assert.match(await d.locator('.vf-notice').innerText(),/Downloads\/VITRA/);await page.evaluate(()=>{delete window.Capacitor;});
 // New evaluation must not destroy the first. Compare and reopen history.
 await d.locator('[data-act=new]').click();await identify(d);await pick(d,'classes',['Campesita']);await pick(d,'lines',['1']);await qty(d,11,1);await d.locator('[data-act=next]').click();await d.locator('[data-value="11:0"]').fill('500');await d.locator('[data-act=next]').click();
 await d.locator('[data-act=history]').click();assert.equal(await d.locator('.vf-history-row').count(),2);assert.equal(await d.locator('[data-act=new]').count(),0);for(const t of await d.locator('[data-hist-toggle]').all())await t.click();assert.match(await d.locator('.vf-delta').innerText(),/\+2,00 p\.p\./);await d.locator('[data-hist-open]').last().click();assert.match(await d.locator('.vf-result').innerText(),/3,00%/);assert.match(await d.innerText(),/Registro salvo/);await d.locator('.vf-head [data-act=back]').click();assert.equal(await d.locator('.vf-history-row').count(),2);
 // Histórico: busca combinada sem acentos, filtros independentes, nenhum overflow.
 await d.locator('[data-history-filter=query]').fill('TESTE vitoria');assert.equal(await d.locator('.vf-history-row').count(),2);
 await d.locator('[data-history-type=contentores]').click();assert.equal(await d.locator('.vf-history-row').count(),0);
 await d.locator('[data-act=history-clear]').click();assert.equal(await d.locator('.vf-history-row').count(),2);
 await d.locator('[data-history-filter=variety]').selectOption('BRS Vitória');assert.equal(await d.locator('.vf-history-row').count(),2);
 await d.locator('[data-act=history-clear]').click();assert(await d.locator('.vf-history-filters').evaluate(e=>e.scrollWidth<=e.clientWidth+2&&getComputedStyle(e.querySelector('label')).display==='grid'));
 for(const [width,height] of [[320,740],[390,844],[844,390],[1366,768]]){await page.setViewportSize({width,height});assert(await d.locator('.vf-history-filters').evaluate(e=>e.scrollWidth<=e.clientWidth+2));if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'/tmp/vitra-history-'+width+'.png'});}
 await page.setViewportSize({width:390,height:844});
 if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'report-history.png'});
 await d.locator('.vf-head [data-act=back]').click();await d.locator('[data-open-mode=contentor]').click();await identify(d);assert.equal(await d.locator('[data-pick]').count(),0);await qty(d,1,2);await d.locator('[data-act=next]').click();
 const contentor=[['12000','2000','1000'],['22000','2000','1000']];for(let i=0;i<2;i++){for(const [k,j] of [['full',0],['empty',1],['loose',2]])await d.locator('[data-weight="1:'+i+':'+k+'"]').fill(contentor[i][j]);}
 assert.equal(await d.locator('[data-weight="1:0:full"]').inputValue(),'12,000');assert.match(await d.locator('[data-net="1:0"]').innerText(),/10,000 kg/);
 await d.locator('[data-weight="1:0:loose"]').fill('800');assert.equal(await d.locator('[data-weight="1:0:loose"]').inputValue(),'0,800');await d.locator('[data-weight="1:0:loose"]').fill('1000');assert.match(await d.locator('[data-average]').innerText(),/6,67%/);
 await d.locator('[data-weight="1:1:loose"]').fill('21000');assert.equal(await d.locator('[data-act=next]').isDisabled(),true);await d.locator('[data-weight="1:1:loose"]').fill('1000');
 if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'report-contentor-entry.png'});
 await d.locator('[data-act=next]').click();await d.locator('.vf-result').waitFor();assert.match(await d.locator('.vf-result').innerText(),/6,67%/);assert.doesNotMatch(await d.innerText(),/Linha [0-9]/);await d.locator('[data-act=copy]').click();await page.waitForFunction(()=>document.querySelector('.vf-notice')?.textContent.includes('copiado'));assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Peso total da uva: 30,000 kg/);
 const [pdf2]=await Promise.all([page.waitForEvent('download'),d.locator('[data-act=pdf]').click()]);await pdf2.saveAs('teste-contentor.pdf');validatePdfText(readFileSync('teste-contentor.pdf'),'kg');assert.equal(readFileSync('teste-contentor.pdf').subarray(0,8).toString(),'%PDF-1.4');assert.match(readFileSync('teste-contentor.pdf').toString('latin1'),/\/MediaBox \[0 0 595 842\]/);
 await d.locator('.vf-visual-preview summary').click();await d.locator('.vf-preview-images img').first().waitFor({state:'visible'});assert.ok(await d.locator('.vf-preview-images img').count()>0);
 if(process.env.VF_SCREENSHOTS)await page.screenshot({path:'report-contentor.png'});
 await d.locator('[data-act=history]').click();assert.equal(await d.locator('.vf-history-row').count(),3);
 await page.reload();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));const reopened=await open(page);await reopened.locator('[data-act=history]').click();assert.equal(await reopened.locator('.vf-history-row').count(),3);
 assert.equal(await reopened.locator('.vf-history-backup').count(),0);
 const y=await setup(profile,390,true);const ydlg=await open(y.page);await ydlg.locator('[data-act=history]').click();await ydlg.locator('.vf-history-row').nth(2).waitFor();assert.equal(await ydlg.locator('.vf-history-row').count(),3);
 assert.equal(await ydlg.locator('.vf-history-backup').count(),0);
 await y.c.close();cloudReports.clear();

 await c.close();
 for(const width of [320,360,412,768,1024,1366,1920]){const x=await setup(profile,width,width<901);const tile=x.page.locator('.vf-report-kpi');assert.equal(await tile.count(),1);assert.equal(await x.page.evaluate(()=>VITRA_MODULE_ALLOWED('reports')),true);assert(await tile.evaluate(e=>e.getBoundingClientRect().height>=44&&e.scrollWidth<=e.clientWidth+2&&document.documentElement.scrollWidth<=innerWidth+2));if(width===1366){await x.page.locator('.vf-report-nav').click();await x.page.locator('.vf-dialog [data-act=back]').click();}const dlg=await open(x.page,'box');await pick(dlg,'classes',['Exportação','Extra A']);await pick(dlg,'lines',['2','4']);await qty(dlg,22,1);await qty(dlg,43,1);assert.equal(await dlg.locator('.vf-body').evaluate(e=>e.scrollWidth<=e.clientWidth),true);await dlg.locator('[data-act=next]').click();await dlg.locator('.vf-measurements').waitFor();for(const v of await dlg.locator('[data-value]').all())await v.fill('200');await dlg.locator('[data-act=next]').click();await dlg.locator('.vf-result').waitFor();assert.equal(await dlg.locator('.vf-body').evaluate(e=>e.scrollWidth<=e.clientWidth),true);assert.match(await dlg.locator('.vf-result').innerText(),/2,00%/);if(width===1366){await x.page.evaluate(()=>Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:async()=>({createWritable:async()=>({write:async blob=>{window.vfDesktopPdf=new Uint8Array(await blob.arrayBuffer())},close:async()=>{}})})}));await dlg.locator('[data-act=pdf]').click();await x.page.waitForFunction(()=>window.vfDesktopPdf&&document.querySelector('.vf-notice')?.textContent.includes('PDF salvo'));assert.match(await dlg.locator('.vf-notice').innerText(),/PDF salvo/);assert.equal(await x.page.evaluate(()=>String.fromCharCode(...window.vfDesktopPdf.slice(0,8))),'%PDF-1.4');}if(process.env.VF_SCREENSHOTS)await x.page.screenshot({path:'report-'+width+'.png'});await x.c.close();}
 for(const [p,w,t] of [[{...profile,username:'carlos.outro',display_name:'Carlos'},390,true],[{...profile,role:'member'},390,true],[{...profile,username:'outro',display_name:'Outro'},390,true],[{...profile,role:'member'},1366,false],[{...profile,username:'outro',display_name:'Outro'},1366,false]]){const x=await setup(p,w,t);assert.equal(await x.page.locator('#va-mobile-forms,.vf-report-kpi,.vf-report-nav').count(),0);assert.equal(await x.page.evaluate(()=>VITRA_MODULE_ALLOWED('reports')),false);await x.c.close();}
 const onlyView={...profile,id:'member-view-1',username:'colab.view',role:'member',module_access:{reports:true},action_access:{}};
 const view=await setup(onlyView);const vd=await open(view.page);assert.equal(await vd.locator('[data-open-mode=box]').isVisible(),false);assert.equal(await vd.locator('[data-open-mode=contentor]').isVisible(),false);
 await vd.locator('[data-act=history]').click();await vd.locator('.vf-history-row').nth(6).waitFor();assert.equal(await vd.locator('.vf-history-row').count(),7);
 assert.equal(await vd.locator('.vf-history-backup').isVisible(),false);assert.equal(await vd.locator('[data-act=backup-copy]').isVisible(),false);assert.equal(await vd.locator('[data-act=backup-restore]').isVisible(),false);await view.c.close();cloudReports.clear();

 // Real site worker: first login, no previous report visit, network cut, full report and re-open.
 const off=await setup(profile,390,true,'allow');
 await off.page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:60000});
 await off.page.waitForFunction(async()=>{try{return await new Promise(resolve=>{const req=indexedDB.open('vitra-label-offline-v1',1);req.onsuccess=()=>{const db=req.result;if(!db.objectStoreNames.contains('reads')){db.close();return resolve(false)}const tx=db.transaction('reads'),count=tx.objectStore('reads').count();count.onsuccess=()=>{db.close();resolve(count.result>=4)}};req.onerror=()=>resolve(false)})}catch{return false}},{},{timeout:15000});
 await off.c.setOffline(true);
 await off.page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode'));
 await off.page.reload();await off.page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode')&&!document.documentElement.classList.contains('va-locked'));
 assert(await off.page.locator('.vag-kpi').isVisible());assert(await off.page.locator('.vip-kpi').isVisible());assert(await off.page.locator('.vf-report-kpi').isVisible());
 const od=await open(off.page,'contentor');await identify(od);await od.locator('[data-act=next]').click();
 for(const [k,v] of [['full','12000'],['empty','2000'],['loose','800']])await od.locator('[data-weight="1:0:'+k+'"]').fill(v);
 await od.locator('[data-act=next]').click();await od.locator('.vf-result').waitFor();assert.match(await od.locator('.vf-result').innerText(),/8,00%/);
 assert.match(await od.locator('.vf-notice').innerText(),/Salvo na nuvem|sincronização pendente/i);
 await od.locator('[data-act=copy]').click();await off.page.waitForFunction(()=>document.querySelector('.vf-notice')?.textContent.includes('copiado'));
 await off.page.evaluate(()=>Object.defineProperty(window,"showSaveFilePicker",{configurable:true,value:undefined}));
 const [offlinePdf]=await Promise.all([off.page.waitForEvent('download'),od.locator('[data-act=pdf]').click()]);
 assert.match(offlinePdf.suggestedFilename(),/contentor/);
 await off.page.reload();await off.page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode')&&!document.documentElement.classList.contains('va-locked'));const history=await open(off.page);await history.locator('[data-act=history]').click();assert.equal(await history.locator('.vf-history-row').count(),1);
 await off.page.reload();await off.page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode')&&!document.documentElement.classList.contains('va-locked'));
 await off.page.locator('.va-account-toggle').click();await off.page.locator('#va-mobile-labels').click();await off.page.locator('.vl2').waitFor();assert.match(await off.page.locator('.vl2').innerText(),/Modo offline/);assert.equal(await off.page.locator('#vitraKpis').isVisible(),false);
 await off.page.locator('.vl3-history summary').first().click();await off.page.waitForFunction(()=>document.querySelector('#vl2-history')?.textContent.includes('Cópia local'));
 assert.match(await off.page.locator('#vl2-history').innerText(),/Vitória/);await off.c.close();
 // Local actions remain independently permissioned and the in-progress evaluation survives a network switch.
 const writer={...onlyView,id:'writer-1',username:'writer',action_access:{reports_write:true,reports_export:false}};
 const ow=await setup(writer);const wd=await open(ow.page,'contentor');await identify(wd);await wd.locator('[data-act=next]').click();await wd.locator('[data-weight="1:0:full"]').fill('12000');
 await ow.c.setOffline(true);await ow.page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode'));assert.equal(await wd.locator('[data-weight="1:0:full"]').inputValue(),'12,000');
 await wd.locator('[data-weight="1:0:empty"]').fill('2000');await wd.locator('[data-weight="1:0:loose"]').fill('800');await wd.locator('[data-act=next]').click();await wd.locator('.vf-result').waitFor();assert.equal(await wd.locator('[data-act=pdf]').isVisible(),true);assert.equal(await wd.locator('[data-act=copy]').isVisible(),false);
 await ow.page.evaluate(()=>Object.defineProperty(window,"showSaveFilePicker",{configurable:true,value:undefined}));
 const [memberOfflinePdf]=await Promise.all([ow.page.waitForEvent('download'),wd.locator('[data-act=pdf]').click()]);assert.match(memberOfflinePdf.suggestedFilename(),/contentor/);
 await ow.c.setOffline(false);await ow.page.waitForFunction(()=>!document.documentElement.classList.contains('vitra-offline-mode'));
 await wd.locator('[data-act=pdf]').waitFor();const [memberOnlinePdf]=await Promise.all([ow.page.waitForEvent('download'),wd.locator('[data-act=pdf]').click()]);assert.match(memberOnlinePdf.suggestedFilename(),/contentor/);assert.equal(ow.requests.at(-1),'view');
 await ow.page.evaluate(()=>{window.Capacitor={Plugins:{VitraPdfExport:{savePdf:async data=>{window.memberPdf=data;return {saved:true}}}}};});
 await wd.locator('[data-act=pdf]').click();await ow.page.waitForFunction(()=>window.memberPdf?.base64&&document.querySelector('.vf-notice')?.textContent.includes('Downloads/VITRA'));assert.equal(await ow.page.evaluate(()=>atob(window.memberPdf.base64).slice(0,8)),'%PDF-1.4');assert.equal(ow.requests.at(-1),'view');
 // Acesso somente para consulta: histórico próprio continua exportável em PDF.
 writer.action_access={reports_export:true};await ow.page.reload();await ow.page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));const textOnly=await open(ow.page);await textOnly.locator('[data-act=history]').click();assert.equal(await textOnly.locator('.vf-history-backup').isVisible(),false);await textOnly.locator('[data-hist-open]').first().click();assert.equal(await textOnly.locator('[data-act=copy]').isVisible(),true);await textOnly.locator('[data-act=copy]').click();await ow.page.waitForFunction(()=>document.querySelector('.vf-notice')?.textContent.includes('copiado'));assert.equal(ow.requests.at(-1),'reports_export');
 writer.action_access={reports_restore:true};await ow.page.reload();await ow.page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));const backupOnly=await open(ow.page);await backupOnly.locator('[data-act=history]').click();assert.equal(await backupOnly.locator('.vf-history-backup').count(),0);
 writer.action_access={};await ow.page.reload();await ow.page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));const reader=await open(ow.page);assert.equal(await reader.locator('[data-open-mode=contentor]').isVisible(),false);await reader.locator('[data-act=history]').click();await reader.locator('[data-hist-open]').first().click();assert.equal(await reader.locator('[data-act=copy]').isVisible(),false);assert.equal(await reader.locator('[data-act=pdf]').isVisible(),true);await ow.page.evaluate(()=>Object.defineProperty(window,"showSaveFilePicker",{configurable:true,value:undefined}));const [readerPdf]=await Promise.all([ow.page.waitForEvent('download'),reader.locator('[data-act=pdf]').click()]);assert.match(readerPdf.suggestedFilename(),/contentor/);assert.equal(ow.requests.at(-1),'view');
 // Revogar a visualização no servidor deve bloquear exportação, mesmo com diálogo já aberto.
 writer.module_access={reports:false};await reader.locator('[data-act=pdf]').click();await ow.page.waitForFunction(()=>!document.querySelector('.vf-dialog'));assert.equal(await ow.page.locator('.vf-report-kpi').count(),0);
 await ow.c.close();cloudReports.clear();
 const ov=await setup(onlyView);await ov.c.setOffline(true);await ov.page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode'));const vd2=await open(ov.page);assert.equal(await vd2.locator('[data-open-mode=box]').isVisible(),false);await vd2.locator('[data-act=history]').click();assert.equal(await vd2.locator('.vf-history-row').count(),0);await ov.c.close();
 const no=await setup({...onlyView,module_access:{reports:false}});await no.c.setOffline(true);await no.page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode'));assert.equal(await no.page.locator('.vf-report-kpi').count(),0);await no.c.close();
 console.log('PASSOU: reabertura offline real, relatório local, PDF, WhatsApp, etiquetas sincronizadas, concessões separadas e perda de rede durante preenchimento.');
 console.log('PASSOU: multisseleção de classes e linhas, máscara percentual/kg, histórico/consulta/comparação, PDF e cópia, ponte nativa simulada e acesso privado mobile/desktop.');
}finally{await browser.close();server.close();}
