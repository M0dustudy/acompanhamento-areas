import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium,webkit} from 'playwright-core';
const root=process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.mjs':'application/javascript'};
const server=createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const p=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const engine=process.env.VITRA_TEST_BROWSER||'chromium';
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));if(engine==='chromium')assert(chrome,'Chrome não encontrado');const browser=engine==='webkit'?await webkit.launch({headless:true}):await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
const pic="https://download.paripassu.com.br/public/clicq/0000/test/fictional.jpg";
const pic2=pic.replace("fictional","fictional2");
const row=(id,area,variety,date,forecast,summary,damage,warnings=[])=>({id,inspectionId:id.replace(/(\d)(?=(\d{3})+$)/g,"$1."),area,variety,date,forecast,started:date+" 07:00",finished:date+" 08:00",evaluator:"CQ TESTE",summary,damage,warnings,unquantified:[],photos:[{label:"NECESSIDADE DE PRÉ - LIMPEZA",url:pic},{label:"DANOS",url:pic2}],revision:1});
const fixture={ok:true,status:{last_success:"2026-12-31T10:07:00Z",source_rows:3,fingerprint:"test-first"},rows:[row("5507758","111A","VITÓRIA","28/12/2026","04/01/2027","Campesita 50% · Extra A 25% · Extra 25% · Potencial Geral de Exportação 60%","Cachos enganchados, Cachos compactos em grande quantidade"),row("4240473","209A","SUGAR CRISP","18/12/2026","04/01/2027","Campesita 30% · Extra A 45% · Extra 35% · Potencial Geral de Exportação 40%","Bagas duras em grande quantidade",["Total das classificações na origem: 110%."]),row("7777777","999Z","VITÓRIA","28/12/2026","04/01/2027","Campesita 100% · Potencial Geral de Exportação 100%","")]};
const profiles=[{id:'test-owner',username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}},{id:'test-member',username:'colaborador.teste',display_name:'Colaborador',role:'member',enabled:true,module_access:{field:true,stock:true,reports:true},action_access:{}}];
let photoCalls=0,proxyCalls=0,fieldCalls=0,errors=[];
async function setup(p,width,height,sw=false){
 let current=structuredClone(fixture);
 const c=await browser.newContext({viewport:{width,height},hasTouch:width<900,serviceWorkers:sw?'allow':'block'});
 await c.route('**/*',async route=>{const req=route.request(),u=req.url();if(u.startsWith(origin))return route.continue();
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};
 if(u.includes('supabase.co/')){if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   let a;try{a=req.postDataJSON()?.action}catch{}
   if(u.includes('/vitra-field-pilot')){fieldCalls++;if(a==='photo'&&p.role==='master'){photoCalls++;proxyCalls++;return route.fulfill({status:200,headers,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAADAAAAAkCAIAAABAJy5dAAAAO0lEQVR4nO3OMQ0AIBAAsXeJByxgHg1Mx9CkAjrr7K9MPhASEhKqB0JCQkL1QEhISKgeCAkJCdUDoUcXKJ1Ved4MV7QAAAAASUVORK5CYII=','base64')})}return route.fulfill({status:p.role==='master'?200:403,headers,contentType:'application/json',body:JSON.stringify(p.role==='master'?(req.postDataJSON()?.known===current.status.fingerprint?{ok:true,unchanged:true,status:current.status}:current):{ok:false})})}
   const key=Buffer.alloc(32,3).toString('base64');
   const me={...p},grant={profile:me,stockKey:key,labelKey:key,stockIndexKey:key,issued_at:new Date().toISOString(),expires_at:new Date(Date.now()+864e5).toISOString()};
   const body=a==='login'?{ok:true,profile:me,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600},offline_grant:grant}:a==='me'?{ok:true,profile:me,offline_grant:grant}:{ok:true,events:[],rows:[],status:{source_rows:0,last_success:"2026-12-31T10:00:00Z"}};
   return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});
 }
 if(u.includes('download.paripassu.com.br')){photoCalls++;if(width===844)return route.abort();return route.fulfill({status:200,headers,contentType:'application/octet-stream',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAADAAAAAkCAIAAABAJy5dAAAAO0lEQVR4nO3OMQ0AIBAAsXeJByxgHg1Mx9CkAjrr7K9MPhASEhKqB0JCQkL1QEhISKgeCAkJCdUDoUcXKJ1Ved4MV7QAAAAASUVORK5CYII=','base64')})}
 return route.abort();
 });
 const page=await c.newPage();page.on("pageerror",e=>errors.push(e.message));await page.goto(origin);
 await page.locator('#va-user').fill(p.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));return {c,page,setSource:value=>{current=value}};
}
try{
 for(const [w,h] of [[320,680],[390,844],[844,390],[1440,900]]){
  const {c,page,setSource}=await setup(profiles[0],w,h);
  const original=await page.evaluate(()=>JSON.stringify(A));
  await page.locator('.va-account-toggle').click();await page.locator('#va-field-pilot').click();await page.locator('.vf-pilot-banner').waitFor();assert((await page.locator('.vf-pilot-unlinked summary').innerText()).includes('1 avaliação'));await page.locator('.vf-pilot-unlinked summary').click();assert((await page.locator('.vf-pilot-unlinked').innerText()).includes('999Z'));
  await page.locator('[data-preview-area="111A"]').click();await page.locator('.vf-pilot-meta').waitFor();
  assert((await page.locator('.vf-pilot-meta').innerText()).includes('5.507.758'));
  assert((await page.locator('.field-column').innerText()).includes('60%'));
  const initialTabs=await page.locator('.field-column [data-vf-pilot-index]').count();const revision={...fixture,status:{...fixture.status,fingerprint:"test-revised"},rows:fixture.rows.map(r=>r.id==="5507758"?{...r,summary:r.summary.replace("60%","61%"),revision:2}:r)};setSource(revision);
  await page.evaluate(()=>window.dispatchEvent(new Event("online")));await page.waitForFunction(()=>document.querySelector('.field-column')?.innerText.includes('61%'));assert.equal(await page.locator('.field-column [data-vf-pilot-index]').count(),initialTabs);
  assert((await page.locator('.field-column').innerText()).includes('não necessária')||!(await page.locator('.field-column').innerText()).includes('Pré-limpeza necessária'));
  assert.equal(await page.locator('.tit-column').count(),1);assert.equal(await page.locator('.reception-column').count(),1);assert.equal(await page.locator('.va-area-manage').count(),0);
  const before=photoCalls;await page.waitForTimeout(200);assert.equal(before,photoCalls);
  await page.locator('.vf-pilot-photos summary').click();await page.locator('.vf-pilot-photos .vf-pilot-group-head').first().waitFor();assert.equal(await page.locator('.vf-pilot-photos .vf-pilot-group-head').count(),2);await page.locator('.vf-pilot-photo').first().scrollIntoViewIfNeeded();await page.waitForFunction(()=>{const im=document.querySelector('.vf-pilot-photo[data-ready=true] img');return !!im&&im.naturalWidth>0},{},{timeout:20000}).catch(async e=>{console.log('thumbnail debug',engine,w,photoCalls,proxyCalls,await page.locator('.vf-pilot-photo').evaluateAll(bs=>bs.map(b=>({text:b.textContent,ready:b.dataset.ready,queued:b.dataset.queued,state:b.dataset.photoState,loaded:b.querySelector('img')?.naturalWidth,rect:{w:b.clientWidth,h:b.clientHeight}}))));throw e});if(w===844)assert(proxyCalls>0,'proxy fallback');await page.locator('.vf-pilot-photo').first().click();await page.waitForFunction(()=>{const im=document.querySelector('.vf-pilot-zoom img');return !!im&&im.naturalWidth>0});assert.equal(await page.locator('[data-photo-counter]').textContent(),'1 de 2');assert(await page.locator('[data-photo-prev]').isDisabled());await page.locator('[data-photo-next]').click();await page.waitForFunction(()=>document.querySelector('[data-photo-counter]')?.textContent==='2 de 2'&&document.querySelector('.vf-pilot-zoom img')?.naturalWidth>0);assert(await page.locator('[data-photo-next]').isDisabled());assert(await page.evaluate(()=>{const d=document.querySelector('.vf-pilot-zoom').getBoundingClientRect();return d.left>=0&&d.right<=innerWidth+1&&d.top>=0&&d.bottom<=innerHeight+1}),'viewer must fit viewport');await page.locator('[data-photo-close]').click();
  await page.locator('[data-preview-area="209A"]').click();await page.locator('.vf-pilot-meta').waitFor();
  assert((await page.locator('.field-column').innerText()).includes('Conferir avaliação'));
  const fallback=await page.evaluate(()=>Object.keys(A['209A'].fieldPdfHistory||{}).map(Number).find(i=>A['209A'].fieldReportHistory?.[i]?.date!=='18/12/2026'));if(Number.isInteger(fallback)){const b=page.locator('[data-vf-pilot-index="'+fallback+'"]');if(await b.count()){await b.evaluate(e=>{const d=e.closest('details');if(d)d.open=true;e.click()});assert.equal(await page.locator('.field-column .area-doc-links a').count(),2);}}
  assert.equal(await page.evaluate(()=>JSON.stringify(A)),original,'official catalogue changed in pilot');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal page overflow '+w);
  await page.locator('[data-vf-pilot-exit]').click();assert.equal(await page.locator('.vf-pilot-banner').count(),0);
  await page.locator('[data-section="acomp"]').click();await page.locator('[data-preview-area="209A"]').click();assert.equal(await page.locator('.vf-pilot-meta').count(),0);assert.equal(await page.locator('.va-area-manage').count(),1);
  await c.close();console.log('PASS',w,h);
 }
 // Cold offline boot after online sync, without downloading unvisited originals.
 if(engine==='chromium'){
  const {c,page}=await setup(profiles[0],390,844,true);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:60000});
  await page.locator('.va-account-toggle').click();await page.locator('#va-field-pilot').click();
  await page.locator('[data-preview-area="111A"]').click();await page.locator('.vf-pilot-meta').waitFor();
  await page.locator('.vf-pilot-photos summary').click();await page.locator('.vf-pilot-photo').first().scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.vf-pilot-photo[data-ready=true] img')?.naturalWidth>0);
  await page.locator('.vf-pilot-photo').first().click();await page.waitForFunction(()=>document.querySelector('.vf-pilot-zoom img')?.naturalWidth>0);
  await page.waitForFunction(async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open("vitra-panorama-private-v2",1);r.onsuccess=()=>ok(r.result);r.onerror=no;});try{const read=key=>new Promise((ok,no)=>{const q=db.transaction("owner","readonly").objectStore("owner").get(key);q.onsuccess=()=>ok(q.result);q.onerror=no});const vals=await Promise.all([read("vitra_field_pilot_owner_v1"),read("vitra_field_pilot_photos_v1")]);return vals.every(x=>{if(!x)return false;const obj=JSON.parse(x);return typeof obj.iv==="string"&&typeof obj.data==="string"&&!x.includes("fictional")&&!x.includes("CQ TESTE")});}finally{db.close()}},{},{timeout:20000});
  await page.locator('[data-photo-close]').click();const requests=photoCalls;await page.close();await c.setOffline(true);
  const reopened=await c.newPage();reopened.on("pageerror",e=>errors.push(e.message));await reopened.goto(origin);await reopened.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));
  await reopened.locator('.va-account-toggle').click();await reopened.locator('#va-field-pilot').click();await reopened.locator('[data-preview-area="111A"]').click();await reopened.locator('.vf-pilot-meta').waitFor();
  assert((await reopened.locator('.vf-pilot-connection').innerText()).includes('offline'));assert((await reopened.locator('.field-column').innerText()).includes('60%'));
  await reopened.locator('.vf-pilot-photos summary').click();await reopened.locator('.vf-pilot-photo').first().scrollIntoViewIfNeeded();await reopened.waitForFunction(()=>document.querySelector('.vf-pilot-photo[data-ready=true] img')?.naturalWidth>0);
  await reopened.locator('.vf-pilot-photo').first().click();await reopened.waitForFunction(()=>document.querySelector('.vf-pilot-zoom img')?.naturalWidth>0);await reopened.locator('[data-photo-next]').click();await reopened.waitForFunction(()=>document.querySelector('.vf-pilot-view-body')?.innerText.includes('ainda não aberta'));assert.equal(photoCalls,requests,'offline attempted photo requests');await reopened.locator('[data-photo-close]').click();
  await c.close();console.log('PASS cold offline boot, encrypted snapshot, cached photo, unavailable unvisited original');
 }
 const {c,page}=await setup(profiles[1],390,844);const prior=fieldCalls;await page.locator('.va-account-toggle').click();assert.equal(await page.locator('#va-field-pilot').count(),0);assert.equal(await page.evaluate(()=>window.VITRA_FIELD_PILOT_ALLOWED()),false);await page.waitForTimeout(200);assert.equal(fieldCalls,prior);await c.close();console.log('PASS member gate; photoCalls',photoCalls,'errors',errors);
 assert.equal(errors.length,0);
}finally{await browser.close();server.close();}
