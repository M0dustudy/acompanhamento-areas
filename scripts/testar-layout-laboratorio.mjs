import {webkit} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync('vitra-titulacao.js','utf8');
const record={id:'mock-report',date:'2026-12-31',area:'999A',variety:'Arra 15',poda:'2026-08-24',cycleId:'test-cycle',producer:'EXPOFRUT',factor:0.15,factorConfirmed:true,observation:'Teste de renderização (dados fictícios).',groups:[{condition:'Madura',rows:[{street:'01 a 08',brix:18.6,vi:0,vf:4},{street:'09 a 16',brix:19.2,vi:0,vf:4}]},{condition:'Verde',rows:[{street:'01 a 08',brix:16,vi:0,vf:5},{street:'17 a 24',brix:17,vi:0,vf:5}]}]};
const b=await webkit.launch({headless:true});
try{
 for(const chart of [false,true]){
 const page=await b.newPage({acceptDownloads:true,viewport:{width:390,height:844}});
 await page.setContent('<main id="root"></main>');
 await page.addScriptTag({content:source.replace('const SHOW_BRIX_CHART=true;','const SHOW_BRIX_CHART='+chart+';')});
 await page.addStyleTag({path:'vitra-titulacao.css'});
 await page.evaluate(record=>{window.saveCalls=0;VitraTitulacao.mount('#root',{record,canWrite:false,canExport:true,onSave(){window.saveCalls++;throw Error('No writing allowed')}})},record);
 await page.locator('[data-act=preview]').click();await page.locator('[data-preview] canvas').waitFor();
 assert.equal(await page.locator('[data-preview] canvas').count(),1);
 const bytes=await page.evaluate(async r=>[...new Uint8Array(await VitraTitulacao.pdf(r).arrayBuffer())],record);
 const pdf=Buffer.from(bytes).toString('latin1');
 for(const token of ['CONTROLE DE QUALIDADE · LABORATÓRIO','(ÁREA)','(VARIEDADE)','(PODA)','(IDADE)','(PRODUTOR)','(EXPOFRUT)','OBSERVAÇÃO DE CAMPO']) assert(pdf.includes(token));
 assert(pdf.includes('/MediaBox [0 0 595 842]'));assert(!pdf.includes('PODA / IDADE'));assert(!pdf.includes('PRÉ-COLHEITA'));assert.equal(pdf.match(/\(VITRA\)/g)?.length,1);assert.equal(pdf.includes('Brix por intervalo'),chart);
 const png=await page.evaluate(async r=>{const [blob]=await VitraTitulacao.png(r);return [...new Uint8Array(await blob.arrayBuffer()).slice(0,8)]},record);
 assert.deepEqual(png,[137,80,78,71,13,10,26,10]);
 const external=await page.evaluate(r=>VitraTitulacao.pages(VitraTitulacao.validate({...r,area:'V6',producer:'PRODUTOR TESTE',origin:'external'}),true)[0].stream,record);
 assert(!external.includes('(PODA)'));assert(!external.includes('(IDADE)'));assert(external.includes('(VÁLVULA)'));
 const long=await page.evaluate(r=>{const fixture={...r,observation:'Texto de teste para validar as quebras de página. '.repeat(38),groups:r.groups.map((g,gi)=>({condition:g.condition,rows:Array.from({length:35-gi},(_,i)=>({street:String(i+1).padStart(2,'0')+(i%2?' · Ponto 1':' · Ponto 2'),brix:16+(i%13)/10,vi:0,vf:4}))}))};return VitraTitulacao.pages(VitraTitulacao.validate(fixture),true).map(x=>x.stream);},record);
 assert(long.length>2);assert(long.every(s=>s.includes('CONTROLE DE QUALIDADE')));
 assert.equal(await page.evaluate(()=>window.saveCalls),0);
 await page.close();
 }
 console.log('PASS WebKit: duas variantes, prévia, PNG, PDF A4, gráfico distinto, multipáginas e sem gravações');
}finally{await b.close();}
