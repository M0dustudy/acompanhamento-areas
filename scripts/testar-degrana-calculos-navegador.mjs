import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync,writeFileSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium,webkit} from 'playwright-core';
import {normalizeDegrana} from '../tools/vitra-agenda/report-core.ts';
const cloudReports=new Map();
const root=process.cwd();
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer((req,res)=>{try{const p=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p));}catch{res.writeHead(500);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));const engine=process.env.VITRA_TEST_BROWSER||'chromium';const browser=engine==='webkit'?await webkit.launch({headless:true}):await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
const profile={username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}};
async function setup(p,width=390,touch=true,sw='block'){
 const requests=[];
 const c=await browser.newContext({viewport:{width,height:844},hasTouch:touch,acceptDownloads:true,serviceWorkers:sw,permissions:['clipboard-read','clipboard-write']});
 await c.route('https://**.supabase.co/**',async route=>{const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});let a,payload;try{payload=req.postDataJSON();a=payload?.action}catch{}if(req.url().includes('/vitra-reports')){let body,status=200;const owner=p.role==='master'&&p.username==='carlos.chagas',canView=owner||p.module_access?.reports===true,canWrite=owner||p.action_access?.reports_write===true;if(a==='list'){body=canView?{ok:true,reports:[...cloudReports.values()],next_offset:null}:{ok:false,message:'Sem autorização'};status=canView?200:403;}else if(a==='titulation_results'){body={ok:true,reports:[],next_offset:null};}else if(a==='save'&&canView&&canWrite){try{const old=cloudReports.get(payload.id);if(old&&old.revision!==payload.expected_revision){status=409;body={ok:false,current:old,message:'Conflito'};}else{const report={id:payload.id,type:payload.type,payload:normalizeDegrana(payload.payload,payload.id,payload.type),revision:(old?.revision||0)+1,created_at:old?.created_at||new Date().toISOString(),updated_at:new Date().toISOString()};cloudReports.set(report.id,report);body={ok:true,report};}}catch(e){status=400;body={ok:false,message:e.message};}}else{status=403;body={ok:false,message:'Sem autorização'};}return route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(body)});}if(a==='reports_permission'){requests.push(payload.operation);const titular=p.role==='master'&&p.username==='carlos.chagas';const type=payload.report_type,op=payload.operation,rule=p.report_access?.[type],legacyView=type!=='titulacao'||p.action_access?.reports_titulation===true,typed=rule?rule.view===true&&(op==='view'||(op==='create'&&rule.create===true)||(op==='edit'&&rule.edit==='all')||(op==='download'&&rule.download===true)||(op==='share'&&rule.share===true)):legacyView&&(op==='view'||op==='download'||(['create','edit'].includes(op)&&p.action_access?.reports_write===true)||(op==='share'&&p.action_access?.reports_export===true));const allowed=p.enabled===true&&(titular||(p.role==='member'&&p.module_access?.reports===true&&(type?typed:(op==='view'||p.action_access?.[op]===true))));if(!allowed)return route.fulfill({status:403,headers,contentType:'application/json',body:JSON.stringify({error:'Sem autorização'})});}if(req.url().includes('/vitra-etiquetas')){const rows=a==='history'?[{id:'12345678-1234-1234-1234-123456789abc',client:'caco',variety:'vitoria',label_kind:'caixa',created_at:'2026-12-28T12:00:00Z',review_status:'pendente'}]:[];return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({ok:true,rows})});}const key=Buffer.alloc(32,3).toString('base64'),grant={profile:p,stockKey:key,labelKey:key,stockIndexKey:key,issued_at:new Date().toISOString(),expires_at:new Date(Date.now()+864e5).toISOString()};const body=a==='login'?{ok:true,profile:p,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600},offline_grant:grant}:(a==='me'||a==='reports_permission')?{ok:true,profile:p,offline_grant:grant}:{ok:true,events:[]};await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});});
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
async function identify(d){await d.locator('[data-meta=area]').fill('104');assert.equal(await d.locator('[data-meta=area]').getAttribute('aria-invalid'),'true');assert.match(await d.locator('[data-field-issue]').textContent(),/Código incompleto/);assert.equal(await d.locator('[data-act=next]').isDisabled(),true);await d.locator('[data-meta=origin]').selectOption('external');await d.locator('[data-meta=area]').fill('TESTE');await d.locator('[data-meta=producer]').fill('EXPOFRUT');assert.match(await d.locator('[data-field-issue]').textContent(),/produtor próprio/);await d.locator('[data-meta=producer]').fill('PRODUTOR TESTE SINTÉTICO');await d.locator('[data-meta=variety]').selectOption('BRS Vitória');assert.equal(await d.locator('[data-field-issue]').isHidden(),true);}

try{
 const m=await setup({...profile,id:'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'});
 const p=m.page;
 await p.evaluate(()=>Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:undefined}));
 const verify=async(d,expected,other=[],kind)=>{
   assert.equal(await d.locator('.vf-result-main>strong').innerText(),expected);
   const preview=await d.locator('.vf-copy-source').inputValue();assert(preview.includes(expected));for(const x of other)assert(preview.includes(x),x);
   await d.locator('.vf-visual-preview summary').click();await d.locator('.vf-preview-images img').first().waitFor();assert((await d.locator('.vf-preview-images img').first().getAttribute('src')).startsWith('data:image/png'));
   const src=await d.locator('.vf-preview-images img').first().getAttribute('src');const [file]=await Promise.all([p.waitForEvent('download'),d.locator('[data-act=pdf]').click()]);const bytes=readFileSync(await file.path()),pdf=bytes.toString('latin1');assert(pdf.includes(expected),expected);for(const x of other)assert(pdf.includes(x.replace(/ kg$/,'')),x);assert(pdf.startsWith('%PDF-1.4'));assert(pdf.includes('/MediaBox [0 0 595 842]'));assert(!pdf.includes('/Subtype /Image'));assert(!pdf.includes('VITRA · RELATÓRIO DE QUALIDADE'));assert(!/<\/?(?:html|body|script)>/.test(pdf));assert(pdf.includes('PRODUTOR TESTE SINTÉTICO'));if(process.env.VF_DEGRANA_EVIDENCE==='1'){writeFileSync('degrana-'+kind+'.pdf',bytes);console.log('DEGRANA_PDF_'+kind+' '+bytes.toString('base64'));writeFileSync('degrana-'+kind+'.png',Buffer.from(src.split(',')[1],'base64'));}
   await d.locator('[data-act=copy]').click();await p.waitForFunction(()=>document.querySelector('.vf-notice')?.textContent.toLowerCase().includes('copiado'));
   assert((await p.evaluate(()=>navigator.clipboard.readText())).includes(expected));
 };
 let d=await open(p,'box');await identify(d);await pick(d,'classes',['Extra A','Extra']);await pick(d,'lines',['1']);await qty(d,13,4);await qty(d,14,3);await d.locator('[data-act=next]').click();
 const vals=['948','569','514','495','1400','680','850'];for(let i=0;i<vals.length;i++)await d.locator('[data-value]').nth(i).fill(vals[i]);
 const first=d.locator('[data-value]').first();await first.fill('1,005');assert.equal(await first.inputValue(),'1,01');await first.fill('0');assert.equal(await d.locator('[data-progress]').innerText(),'7/7');await first.fill('948');
 await d.locator('[data-box-number="13:3"]').fill('06');assert.equal(await d.locator('[data-average]').innerText(),'7,79%');
 await d.locator('[data-act=next]').click();await d.locator('.vf-result').waitFor();await verify(d,'7,79%',['6,32%','9,77%','4,95%'],'caixa');
 await d.locator('[data-act=history]').click();await d.locator('.vf-history-row').first().waitFor();assert((await d.locator('.vf-history-row').first().innerText()).includes('7,79%'));await d.locator('[data-hist-open]').first().click();assert.equal(await d.locator('.vf-result-main>strong').innerText(),'7,79%');
 await d.locator('.vf-head [data-act=back]').click();await d.locator('.vf-head [data-act=back]').click();await d.locator('[data-open-mode=contentor]').click();await identify(d);await qty(d,1,5);await d.locator('[data-act=next]').click();
 const weight=(i,k)=>d.locator('[data-weight="1:'+i+':'+k+'"]');
 for(const [k,v] of [['full','300'],['empty','100'],['loose','200']])await weight(0,k).fill(v);
 assert.equal(await d.locator('[data-net="1:0"]').innerText(),'0,200 kg');assert.equal(await d.locator('[data-weight-result="1:0"]').innerText(),'100,00%');
 await weight(0,'loose').fill('201');assert.equal(await d.locator('[data-weight-result="1:0"]').innerText(),'—');await weight(0,'loose').fill('0');assert.equal(await d.locator('[data-weight-result="1:0"]').innerText(),'0,00%');
 await weight(0,'full').fill('999001');assert.equal(await d.locator('[data-weight-result="1:0"]').innerText(),'—');
 const weights=[['12555','1980','946'],['11285','2040','751'],['13755','1930','1837'],['11705','1980','486'],['11535','2000','566']];
 for(let i=0;i<weights.length;i++)for(const [k,j]of [['full',0],['empty',1],['loose',2]])await weight(i,k).fill(weights[i][j]);
 assert.equal(await d.locator('[data-average]').innerText(),'9,01%');assert.equal(await d.locator('[data-progress]').innerText(),'5/5');await d.locator('[data-act=next]').click();await d.locator('.vf-result').waitFor();
 await verify(d,'9,01%',['50,905 kg','4,586 kg'],'contentor');await d.locator('[data-act=history]').click();await d.locator('.vf-history-row').first().waitFor();assert((await d.locator('.vf-history-row').first().innerText()).includes('9,01%'));await d.locator('[data-hist-open]').first().click();assert.equal(await d.locator('.vf-result-main>strong').innerText(),'9,01%');
 assert.equal(cloudReports.size,2);assert([...cloudReports.values()].some(x=>x.payload.report.mean===458600/50905));
 // Actual history export in desktop and native Android channel, with long pagination.
 const now=Date.now()+1000,id='cccccccc-cccc-4ccc-accc-cccccccccccc',longProducer='PRODUTOR SINTÉTICO DE TESTE COM IDENTIFICAÇÃO EXTERNA EXTENSA PARA VALIDAR QUEBRA DE LINHA DE IMPRESSÃO';
 const longRecord=normalizeDegrana({at:now,updatedAt:now,d:{identityVersion:1,origin:'external',producer:longProducer,area:'V-LONGA',variety:'BRS Vitória',date:'31/12/2026',mode:'contentor',lines:[{line:1,count:100,boxes:Array.from({length:100},(_,i)=>({boxNumber:String(i+1),full:12.555,empty:1.98,loose:.946}))}]}},id,'contentores');
 cloudReports.set(id,{id,type:'contentores',payload:longRecord,revision:1,created_at:new Date(now).toISOString(),updated_at:new Date(now).toISOString()});
 const pc=await setup({...profile,id:'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'},1440,false);await pc.page.evaluate(()=>Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:undefined}));const pd=await open(pc.page);await pd.locator('[data-act=history]').click();await pd.locator('.vf-history-row').first().waitFor();const card=pd.locator('.vf-history-row').filter({hasText:'V-LONGA'});await card.waitFor();await card.locator('[data-hist-open]').click();
 await pd.locator('.vf-visual-preview summary').click();await pd.locator('.vf-preview-images img').first().waitFor();assert((await pd.locator('.vf-preview-images img').count())>1,'long report must paginate');
 const [longFile]=await Promise.all([pc.page.waitForEvent('download'),pd.locator('[data-act=pdf]').click()]);const longBytes=readFileSync(await longFile.path()),longPdf=longBytes.toString('latin1');const pages=[...longPdf.matchAll(/\/Type \/Page \/Parent/g)].length;assert(pages>=5);assert.equal(pages,longPdf.split('Degrana \\(kg\\)').length-1,'table header repeats every page');assert(longPdf.includes('(100)'));assert(longPdf.includes('V-LONGA'));assert(!longPdf.includes('/Subtype /Image'));if(process.env.VF_DEGRANA_EVIDENCE==='1')writeFileSync('degrana-contentor-longo.pdf',longBytes);
 await pc.c.close();
 // Reopen actual saved contentor in mobile fixture while offline, then use the same native PDF bridge as APK.
 await m.c.setOffline(true);await p.evaluate(()=>{window.VitraNative={hasPdfChannel:()=>true,savePdf:async(args)=>{window.__nativePdf=args;return {saved:true,filename:args.filename};}};});
 await d.locator('[data-act=pdf]').click();await p.waitForFunction(()=>!!window.__nativePdf);const saved=await p.evaluate(()=>window.__nativePdf);assert(saved.filename.includes('degrana-contentor'));assert(Buffer.from(saved.base64,'base64').toString('latin1').includes('9,01%'));await m.c.setOffline(false);
 console.log('PASS: PDF A4 vetorial, paginação de 100 contentores, histórico desktop e canal nativo Android offline, somente fixtures locais.');
 await m.c.close();console.log('PASS navegador Degrana: cálculo parcial, revisão, PDF vetorial, prévia PNG, WhatsApp copiado e histórico coincidem; limites 100%, zero e invalidade; somente dados fictícios locais.');
}finally{await browser.close();server.close();}
