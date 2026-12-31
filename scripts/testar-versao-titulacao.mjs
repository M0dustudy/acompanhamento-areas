import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {chromium,webkit} from 'playwright';
const record={id:'fixture-regression',type:'titulacao',version:1,date:'2026-12-01',area:'900Z',variety:'BRS Vitória',producer:'EXPOFRUT',poda:'2026-08-01',cycleId:'fixture-cycle',factor:.15,factorConfirmed:true,observation:'Teste sintético',groups:[{condition:'Negra',rows:[{street:'01 a 08',brix:20,vi:0,vf:3.4},{street:'09 a 16',brix:19,vi:0,vf:3.4}]},{condition:'Vermelha',rows:[{street:'01 a 08',brix:18,vi:0,vf:4},{street:'09 a 16',brix:17,vi:0,vf:4}]}]};const fixture={...record};
let revision='current',calls=0;
const html=rev=>`<!doctype html><html><head><script>const stockData=[];const A=[];const revision="${rev}";</script></head><body><main id="root"></main><script src="./vitra-titulacao.js?v=${rev}"></script><script src="./vitra-auto-update.js?v=${rev}"></script></body></html>`;
const server=createServer((req,res)=>{let path=new URL(req.url,'http://localhost').pathname;if(path==='/'||path==='/index.html'){calls++;res.writeHead(200,{'content-type':'text/html; charset=utf-8','etag':revision});res.end(html(revision));}else if(['/vitra-titulacao.js','/vitra-auto-update.js'].includes(path)){res.writeHead(200,{'content-type':'application/javascript; charset=utf-8'});res.end(readFileSync(path.slice(1)));}else{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/index.html';
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const browser=await engine.launch({headless:true,...(process.env.CHROME_BIN&&engine===chromium?{executablePath:process.env.CHROME_BIN}:{}),...(engine===chromium?{args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
try{
 const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,acceptDownloads:true});
 await c.addInitScript(()=>{window.snapshotOK=false;window.VitraOffline={sync:async()=>window.snapshotOK};window.saveCalls=0;});
 const page=await c.newPage();await page.goto(url);
 await page.evaluate(r=>{window.report=VitraTitulacao.mount('#root',{record:r,canWrite:true,canExport:true,onSave(record){window.saveCalls++;return {record}}});},fixture);
 await page.evaluate(()=>VitraUpdates.check());
 // A leitura inicial é realmente atual: mesmo com falha da cópia, deve permitir visualizar.
 await page.locator('[data-act=preview]').click();await page.locator('[data-preview] canvas').waitFor();
 assert.equal(await page.locator('[data-preview] canvas').count(),1);
 // Mudança detectada online e cópia offline indisponível.
 revision='new';await page.evaluate(()=>VitraUpdates.check());
 await page.locator('[data-act=preview]').click();
 await page.waitForFunction(()=>document.querySelector('[data-export-notice]').textContent.includes('Novo modelo'));
 assert.equal(await page.locator('[data-preview] canvas').count(),0);
 // PDF e PNG bloqueados também no bridge Android; salvar o rascunho antes sem publicar artefato obsoleto.
 await page.evaluate(()=>{window.bridgeCalls=0;window.VitraNative={hasFileChannel:()=>true,saveFile:async()=>{window.bridgeCalls++;return {saved:true}}}});
 await page.locator('[data-field=observation]').fill('Rascunho preservado');
 await page.locator('[data-act=pdf]').click();
 await page.waitForFunction(()=>window.saveCalls===1&&document.querySelector('[data-export-notice]').textContent.includes('Novo modelo'));
 assert.equal(await page.evaluate(()=>window.bridgeCalls),0);assert.equal(await page.evaluate(()=>window.report.getRecord().observation),'Rascunho preservado');
 await page.locator('[data-act=png]').click();
 await page.waitForFunction(()=>document.querySelector('[data-export-notice]').textContent.includes('Novo modelo'));
 assert.equal(await page.evaluate(()=>window.bridgeCalls),0);
 // Rascunho independente de DOM desconectado após rerender permanece bloqueado.
 await page.locator('[data-field=observation]').fill('Não recarregar');
 await page.locator('[data-act=range-open]').click();
 assert.equal(await page.evaluate(()=>document.querySelector('[data-vitra-report-draft]').vitraReportHasUnsavedChanges()),true);
 await page.evaluate(()=>{window.snapshotOK=true;return VitraUpdates.check(true)});
 assert.equal(await page.evaluate(()=>window.report.getRecord().observation),'Não recarregar');
 assert.equal(await page.evaluate(()=>window.report.getRecord().id),'fixture-regression');
 assert.equal(await page.evaluate(()=>window.location.search),'');
 // Abrir versão atual e verificar a rota offline/Android; não depende de uma consulta remota.
 const c2=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,acceptDownloads:true});
 const p=await c2.newPage();await p.goto(url);await p.evaluate(()=>VitraUpdates.check());
 await p.evaluate(r=>{window.bridgeCalls=[];window.saveCalls=0;window.VitraNative={hasFileChannel:()=>true,saveFile:async(a)=>{window.bridgeCalls.push(a);return {saved:true,filename:a.filename}}};VitraTitulacao.mount('#root',{record:r,canWrite:false,canExport:true,onSave(){window.saveCalls++;throw Error('readonly')}})},record);
 await c2.setOffline(true);
 await p.locator('[data-act=preview]').click();await p.locator('[data-preview] canvas').waitFor();
 await p.locator('[data-act=pdf]').click();await p.waitForFunction(()=>bridgeCalls.length===1);
 await p.locator('[data-act=png]').click();await p.waitForFunction(()=>bridgeCalls.length===2);
 const exported=await p.evaluate(()=>({calls:bridgeCalls.map(a=>({filename:a.filename,prefix:atob(a.base64).slice(0,8)})),saveCalls}));
 assert.equal(exported.saveCalls,0);assert.equal(exported.calls[0].prefix.slice(0,4),'%PDF');assert.equal(exported.calls[1].prefix.slice(1,4),'PNG');
 console.log('PASS current preview, confirmed stale with snapshot failure blocks all 3; editable draft retained; native Android mock offline current preview/PDF/PNG; no data writes.');
}finally{await browser.close();server.close();}
