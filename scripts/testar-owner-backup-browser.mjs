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
 const member={username:'colaborador.teste',display_name:'Colaborador',role:'member',enabled:true,module_access:{reports:true},action_access:{reports_restore:true,reports_export:true,reports_write:true}};
 async function injectButton(d,act){await d.evaluate((e,action)=>{const b=document.createElement('button');b.type='button';b.dataset.act=action;b.dataset.testLegacy='true';b.textContent='Acionar legado';e.append(b);b.click();b.remove();},act);}
 const m=await setup(member);const d=await open(m.page);await d.locator('[data-act=history]').click();assert.equal(await d.locator('.vf-history-backup').count(),0);
 const before=m.requests.length;await injectButton(d,'backup-copy');await m.page.waitForTimeout(200);assert(!m.requests.slice(before).includes('reports_restore'));await injectButton(d,'backup-restore');await m.page.waitForTimeout(200);assert(!m.requests.slice(before).includes('reports_restore'));
 // Confirm stale authorization cannot be used offline, even by triggering a legacy event.
 await m.c.setOffline(true);await m.page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode'));let md=m.page.locator('.vf-dialog');if(!await md.count()){md=await open(m.page);await md.locator('[data-act=history]').click();}
 await injectButton(md,'backup-copy');await m.page.waitForTimeout(200);assert(!m.requests.slice(before).includes('reports_restore'));await m.c.close();
 // The titular is still permitted at the existing server verification gate.
 const o=await setup(profile);const od=await open(o.page);await od.locator('[data-act=history]').click();const old=o.requests.length;await injectButton(od,'backup-copy');await o.page.waitForTimeout(500);assert(o.requests.slice(old).includes('reports_restore'));await o.c.close();
 console.log('PASS browser: stale member backup ID ineffective online/offline and owner legacy action still verifies');
}finally{await browser.close();server.close();}
