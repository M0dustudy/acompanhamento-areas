import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import fs from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
(async()=>{
const browser=await chromium.launch({executablePath:[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>p&&fs.existsSync(p)),args:['--no-sandbox']});
const context=await browser.newContext({offline:true});
const page=await context.newPage();await page.setContent('<div id="root"></div>');
await page.addStyleTag({content:fs.readFileSync(resolve(root,'vitra-titulacao.css'),'utf8')});
await page.addScriptTag({content:fs.readFileSync(resolve(root,'vitra-titulacao.js'),'utf8')});
await page.addScriptTag({content:fs.readFileSync(resolve(root,'tools/vitra-agenda/report-core.ts'),'utf8').replace(/export /g,'')+'\nwindow.normalizeTitulacao=normalizeTitulacao;'});
const record={id:'b03feaee-8cfd-4d87-9df4-3b52b050ccae',version:1,type:'titulacao',origin:'external',date:'2026-12-30',area:'TEST',variety:'Arra 15',producer:'FORA',poda:null,cycleId:null,age:null,observation:'',factor:.15,factorConfirmed:true,groups:[{condition:'Madura',rows:[{street:'25 a 32',brix:20,vi:0,vf:4,viMode:'manual'},{street:'33 a 40',brix:20,vi:4,vf:9,viMode:'auto'}]},{condition:'Verde',rows:[{street:'25 a 32',brix:20,vi:9,vf:14,viMode:'auto'},{street:'33 a 40',brix:20,vi:14,vf:19,viMode:'auto'}]}]};
await page.evaluate(record=>{window.saved=null;window.m=VitraTitulacao.mount('#root',{record,factorConfirmed:true,onSave:r=>{window.saved=normalizeTitulacao(r,r.id);return {record:window.saved,pending:true};}})},record);
const row=(g,i)=>page.locator('[data-row="'+g+'-'+i+'"]');
const value=(g,i,k)=>row(g,i).locator('[data-k="'+k+'"]');
const data=()=>page.evaluate(()=>m.getRecord());
const zero=async(g,i)=>row(g,i).locator('[data-act="zero"]').first().click();
const check=async(g,i,vg,att,ratio)=>{const actual=await page.evaluate(([g,i])=>VitraTitulacao.calculate(m.getRecord().groups[g].rows[i],.15),[g,i]);assert.equal(actual.vg,vg);assert.equal(actual.att,att);assert.ok(Math.abs(actual.ratio-ratio)<1e-9);};
await zero(0,1);await value(0,1,'vf').fill('5');await value(0,1,'vf').press('Tab');assert.equal(await value(0,1,'vf').inputValue(),'5,0');await check(0,1,5,.75,20/.75);
assert.equal(Number((await data()).groups[1].rows[0].vi.replace(',','.')),5);
await zero(1,0);await value(1,0,'vf').fill('5,5');await check(1,0,5.5,.825,20/.825);
await zero(1,1);await value(1,1,'vf').fill('0.5');await check(1,1,.5,.075,20/.075);
await value(1,1,'vf').fill('5,');assert.match(await row(1,1).locator('[data-result]').innerText(),/Informe Brix/);
await value(1,1,'vf').fill('5,1234');assert.match(await row(1,1).locator('[data-result]').innerText(),/três casas/);
await value(1,1,'vf').fill('5,123');await check(1,1,5.123,.76845,20/.76845);
await page.locator('[data-act="save"]').click();let saved=await page.evaluate(()=>window.saved);assert.equal(saved.groups[1].rows[1].viMode,'manual');assert.equal(saved.groups[1].rows[1].vg,5.123);
await row(1,1).locator('[data-act="edit-vi"]').first().click();await row(1,1).locator('[data-act="auto-vi"]').click();await value(1,1,'vf').fill('8');await check(1,1,2.5,.375,20/.375);
await page.locator('[data-act="save"]').click();saved=await page.evaluate(()=>window.saved);assert.equal(saved.groups[1].rows[1].viMode,'auto');
await value(1,0,'vf').fill('6');await check(1,1,2,.3,20/.3);assert.equal((await data()).groups[0].rows[1].vi,0);
await page.locator('[data-act="save"]').click();saved=await page.evaluate(()=>window.saved);
await page.evaluate(s=>{m.destroy();window.m=VitraTitulacao.mount('#root',{record:s,factorConfirmed:true,onSave:r=>r})},saved);
await value(1,0,'vf').fill('7');await check(1,1,1,.15,20/.15);
for(const [typed,ml] of [['0,1',.1],['1',1],['5',5],['10',10],['0.125',.125],['0,001',.001]]){
 await zero(1,1);await value(1,1,'vf').fill('');await value(1,1,'vf').pressSequentially(typed);await value(1,1,'vf').press('Tab');await check(1,1,ml,Math.round(ml*1000)*15/100000,20/(Math.round(ml*1000)*15/100000));
 const normalized=await page.evaluate(()=>{let r=VitraTitulacao.validate(m.getRecord());return normalizeTitulacao(r,r.id).groups[1].rows[1];});assert.equal(normalized.vg,ml);assert.equal(normalized.att,Math.round(ml*1000)*15/100000);const display=normalized.att.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:normalized.att<0.1?5:2});assert.ok((await row(1,1).locator('[data-result]').innerText()).includes('Acidez '+display));
}
const small=await page.evaluate(async()=>new TextDecoder('windows-1252').decode(await VitraTitulacao.pdf(m.getRecord()).arrayBuffer()));assert.match(small,/0,00015/);
for(const width of [320,390,844,1366]){await page.setViewportSize({width,height:844});assert.ok(await page.locator('.vt').evaluate(el=>el.scrollWidth<=el.clientWidth+2));}
await value(1,1,'vf').fill('67');await value(1,1,'vf').press('Tab');await check(1,1,67,10.05,20/10.05);
await value(1,1,'vf').fill('5');await value(1,1,'vf').press('Tab');
const exports=await page.evaluate(async()=>{const r=m.getRecord();let pdf=VitraTitulacao.pdf(r);const png=await VitraTitulacao.png(r);return {pdf:pdf.size,png:png.map(b=>b.size)};});assert.ok(exports.pdf>1000&&exports.png[0]>1000);
console.log('PASS offline actual mount, reset, carry across groups, repeated reset, comma and dot, invalid partial/precision, backend parity, save/reopen/edits, PDF and PNG',exports);await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
