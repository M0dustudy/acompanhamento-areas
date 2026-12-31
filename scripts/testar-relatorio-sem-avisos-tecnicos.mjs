import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {chromium} from 'playwright-core';
const src=readFileSync('vitra-titulacao.js','utf8');
assert(readFileSync('vitra-access.js','utf8').includes(src),'Standalone and embedded must match');
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&existsSync(p));
const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const record={id:'00000000-0000-4000-8000-000000000001',type:'titulacao',version:1,date:'2026-12-31',area:'304B',variety:'BRS Vitória',producer:'EXPOFRUT',poda:'2026-08-31',cycleId:'synthetic-cycle',factor:.15,factorConfirmed:true,age:122,observation:'Teste sintético.',groups:[{condition:'Negra',rows:[{street:'01 a 02',brix:21.6,vi:0,vf:3.1}]},{condition:'Vermelha',rows:[{street:'01 a 02',brix:17.2,vi:0,vf:4.3}]}]};
try{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:844}});await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div>');
  await page.addStyleTag({path:'vitra-titulacao.css'});await page.addScriptTag({content:src});
  await page.evaluate(record=>{window.saved=[];window.VitraNative={hasFileChannel:()=>true,saveFile:async(args,pick)=>{window.saved.push({filename:args.filename,size:args.base64.length,pick});return window.failExport?{saved:false,message:'O dispositivo não confirmou o salvamento.'}:{saved:true,filename:args.filename}}};window.VitraUpdates={ensureReportCurrent:async()=>{}};window.mount=window.VitraTitulacao.mount(document.querySelector('#root'),{record,factorConfirmed:true,canWrite:true,canExport:true,sharedHeader:true});},record);
  const header=page.locator('.vt > :first-child');assert.equal(await header.getAttribute('data-notice'),'');assert.equal(await page.locator('[data-notice]').isVisible(),false);
  assert.equal(await page.locator('.vt-guidance').count(),0);
  for(const [action,text,extension] of [['png','Imagem salva.','.png'],['pdf','PDF salvo.','.pdf']]){
   await page.locator('[data-act='+action+']').click();
   await page.locator('[data-export-notice]').filter({hasText:text}).waitFor();
   assert.equal(await page.locator('[data-notice]').isVisible(),false);
   assert(!/(Bureta em mL|Downloads\/VITRA|VITRA-titulacao-)/.test(await page.locator('body').innerText()));
   assert(await page.evaluate(extension=>window.saved.some(x=>x.filename.endsWith(extension)&&x.size>100),extension));
   await page.locator('[data-export-notice]').waitFor({state:'hidden',timeout:5000});
  }
  await page.evaluate(()=>window.failExport=true);
  await page.locator('[data-act=png]').click();await page.locator('[data-export-notice]').filter({hasText:'O dispositivo não confirmou o salvamento.'}).waitFor();
  assert(await page.locator('[data-export-notice]').isVisible());assert.equal(await page.locator('[data-notice]').isVisible(),false);
  await page.evaluate(()=>window.mount.destroy());await page.close();
 }
 console.log('PASS: standalone/embedded identical; historical report opens without guidance; actual native PNG/PDF bytes, concise temporary confirmations, error remains visible, mobile/desktop.');
}finally{await browser.close();}
