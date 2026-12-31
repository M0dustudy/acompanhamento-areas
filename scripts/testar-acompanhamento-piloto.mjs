import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright-core';
const root=process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const p=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));assert(chrome,'Chrome não encontrado');const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
const pic="https://download.paripassu.com.br/public/clicq/0000/test/fictional.jpg";
const row=(id,area,variety,date,forecast,summary,damage,warnings=[])=>({id,inspectionId:id.replace(/(\d)(?=(\d{3})+$)/g,"$1."),area,variety,date,forecast,started:date+" 07:00",finished:date+" 08:00",evaluator:"CQ TESTE",summary,damage,warnings,unquantified:[],photos:[{label:"Danos",url:pic}],revision:1});
const fixture={ok:true,status:{last_success:"2026-12-31T10:07:00Z",source_rows:2,fingerprint:"test-first"},rows:[row("5507758","111A","VITÓRIA","28/12/2026","04/01/2027","Campesita 50% · Extra A 25% · Extra 25% · Potencial Geral de Exportação 60%","Cachos enganchados, Cachos compactos em grande quantidade"),row("4240473","209A","SUGAR CRISP","18/12/2026","04/01/2027","Campesita 30% · Extra A 45% · Extra 35% · Potencial Geral de Exportação 40%","Bagas duras em grande quantidade",["Total das classificações na origem: 110%."])]};
const profiles=[{id:'test-owner',username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}},{id:'test-member',username:'colaborador.teste',display_name:'Colaborador',role:'member',enabled:true,module_access:{field:true,stock:true,reports:true},action_access:{}}];
let photoCalls=0,proxyCalls=0,fieldCalls=0,errors=[];
async function setup(p,width,height){
 const c=await browser.newContext({viewport:{width,height},hasTouch:width<900,serviceWorkers:'block'});
 await c.route('**/*',async route=>{const req=route.request(),u=req.url();if(u.startsWith(origin))return route.continue();
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};
 if(u.includes('supabase.co/')){if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   let a;try{a=req.postDataJSON()?.action}catch{}
   if(u.includes('/vitra-field-pilot')){fieldCalls++;if(a==='photo'&&p.role==='master'){photoCalls++;proxyCalls++;return route.fulfill({status:200,headers,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a4ioAAAAASUVORK5CYII=','base64')})}return route.fulfill({status:p.role==='master'?200:403,headers,contentType:'application/json',body:JSON.stringify(p.role==='master'?fixture:{ok:false})})}
   const key=Buffer.alloc(32,3).toString('base64');
   const me={...p},grant={profile:me,stockKey:key,labelKey:key,stockIndexKey:key,issued_at:new Date().toISOString(),expires_at:new Date(Date.now()+864e5).toISOString()};
   const body=a==='login'?{ok:true,profile:me,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600},offline_grant:grant}:a==='me'?{ok:true,profile:me,offline_grant:grant}:{ok:true,events:[],rows:[],status:{source_rows:0,last_success:"2026-12-31T10:00:00Z"}};
   return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});
 }
 if(u.includes('download.paripassu.com.br')){photoCalls++;if(width===844)return route.abort();return route.fulfill({status:200,headers,contentType:'application/octet-stream',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a4ioAAAAASUVORK5CYII=','base64')})}
 return route.abort();
 });
 const page=await c.newPage();page.on("pageerror",e=>errors.push(e.message));await page.goto(origin);
 await page.locator('#va-user').fill(p.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));return {c,page};
}
try{
 for(const [w,h] of [[390,844],[844,390],[1440,900]]){
  const {c,page}=await setup(profiles[0],w,h);
  await page.locator('.va-account-toggle').click();await page.locator('#va-field-pilot').click();await page.locator('.vf-pilot-banner').waitFor();
  await page.locator('[data-preview-area="111A"]').click();await page.locator('.vf-pilot-meta').waitFor();
  assert((await page.locator('.vf-pilot-meta').innerText()).includes('5.507.758'));
  assert((await page.locator('.field-column').innerText()).includes('60%'));
  const initialTabs=await page.locator('.field-column [data-vf-pilot-index]').count();await page.evaluate(data=>{const revised={...data,status:{...data.status,fingerprint:"test-revised"},rows:data.rows.map(r=>r.id==="5507758"?{...r,summary:r.summary.replace("60%","61%"),revision:2}:r)};window.VITRA_FIELD_PILOT_UPDATE(revised)},fixture);assert((await page.locator('.field-column').innerText()).includes('61%'));assert.equal(await page.locator('.field-column [data-vf-pilot-index]').count(),initialTabs);
  assert((await page.locator('.field-column').innerText()).includes('não necessária')||!(await page.locator('.field-column').innerText()).includes('Pré-limpeza necessária'));
  assert.equal(await page.locator('.tit-column').count(),1);assert.equal(await page.locator('.reception-column').count(),1);assert.equal(await page.locator('.va-area-manage').count(),0);
  const before=photoCalls;await page.waitForTimeout(200);assert.equal(before,photoCalls);
  await page.locator('.vf-pilot-photos summary').click();await page.locator('.vf-pilot-photo').first().scrollIntoViewIfNeeded();await page.waitForFunction(()=>{const im=document.querySelector('.vf-pilot-photo[data-ready=true] img');return !!im&&im.naturalWidth>0});if(w===844)assert(proxyCalls>0,'proxy fallback');await page.locator('.vf-pilot-photo').first().click();await page.waitForFunction(()=>{const im=document.querySelector('.vf-pilot-zoom img');return !!im&&im.naturalWidth>0});await page.locator('.vf-pilot-zoom button').click();
  await page.locator('[data-preview-area="209A"]').click();await page.locator('.vf-pilot-meta').waitFor();
  assert((await page.locator('.field-column').innerText()).includes('Conferir avaliação'));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal page overflow '+w);
  await page.locator('[data-vf-pilot-exit]').click();assert.equal(await page.locator('.vf-pilot-banner').count(),0);
  await page.locator('[data-section="acomp"]').click();await page.locator('[data-preview-area="209A"]').click();assert.equal(await page.locator('.vf-pilot-meta').count(),0);assert.equal(await page.locator('.va-area-manage').count(),1);
  await c.close();console.log('PASS',w,h);
 }
 const {c,page}=await setup(profiles[1],390,844);const prior=fieldCalls;await page.locator('.va-account-toggle').click();assert.equal(await page.locator('#va-field-pilot').count(),0);assert.equal(await page.evaluate(()=>window.VITRA_FIELD_PILOT_ALLOWED()),false);await page.waitForTimeout(200);assert.equal(fieldCalls,prior);await c.close();console.log('PASS member gate; photoCalls',photoCalls,'errors',errors);
 assert.equal(errors.length,0);
}finally{await browser.close();server.close();}
