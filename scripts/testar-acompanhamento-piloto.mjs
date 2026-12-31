import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium,webkit} from 'playwright-core';
import {allowedImage} from '../supabase/functions/vitra-field-pilot/core.mjs';
import {allowedModules,scopeKey,fullScope,parseOfficial,permittedRows,rowModule,resolveSource,contentFlags} from '../supabase/functions/vitra-field-pilot/scope.mjs';
const root=process.cwd(),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.mjs':'application/javascript'};
const server=createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const p=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const engine=process.env.VITRA_TEST_BROWSER||'chromium';
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));if(engine==='chromium')assert(chrome,'Chrome não encontrado');const browser=engine==='webkit'?await webkit.launch({headless:true}):await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
const pic="https://download.paripassu.com.br/public/clicq/0000/test/fictional.jpg";
const pic2="https://download.paripassu.com.br/backup/checklist2/files/aplicacao_questionario/12345678-1234-1234-1234-123456789abc/1798660000000.jpg";
for(const u of [pic,pic2])assert(allowedImage(u));for(const u of ["https://evil.example/public/clicq/a/b.jpg","https://download.paripassu.com.br:123/public/clicq/a/b.jpg","https://download.paripassu.com.br/public/clicq/a/../b.jpg","https://download.paripassu.com.br/public/clicq/a/%2e%2e/b.jpg",pic2+"?token=x",pic2+"#x",pic2.replace("/12345678-","/bad-"),pic2.replace("https://","http://")])assert(!allowedImage(u),u);
const row=(id,area,variety,date,forecast,summary,damage,warnings=[])=>({id,inspectionId:id.replace(/(\d)(?=(\d{3})+$)/g,"$1."),area,variety,date,forecast,started:date+" 07:00",finished:date+" 08:00",evaluator:"CQ TESTE",summary,damage,warnings,unquantified:[],photos:[{label:"NECESSIDADE DE PRÉ - LIMPEZA",url:pic},{label:"PADRÃO EXTRA A",url:pic2}],revision:1});
const fixture={ok:true,status:{last_success:"2026-12-31T10:07:00Z",source_rows:11,fingerprint:"test-first"},rows:[row("5507758","111A","VITÓRIA","28/12/2026","04/01/2027","Campesita 50% · Extra A 25% · Extra 25% · Potencial Geral de Exportação 60%","Cachos enganchados, Cachos compactos em grande quantidade"),row("4240473","209A","SUGAR CRISP","18/12/2026","04/01/2027","Campesita 30% · Extra A 45% · Extra 35% · Potencial Geral de Exportação 40%","Bagas duras em grande quantidade",["Total das classificações na origem: 110%."]),row("7777777","999Z","VITÓRIA","28/12/2026","04/01/2027","Campesita 100% · Potencial Geral de Exportação 100%",""),row("3238700","302B","CHERRY CRUSH","03/11/2026","09/11/2026","Campesita 20% · Extra A 30% · Extra 50% · Potencial Geral de Exportação 30%","Cicatrizes em grande quantidade"),row("7777788","302A","ARRA 15","27/10/2026","26/10/2026","Campesita 100% · Potencial Geral de Exportação 100%",""),{...row("5507763","205A","TIMPSON","28/12/2026","18/01/2027","",""),formation:true,photos:[1,2,3,4].map(i=>({label:"INFORMAÇÕES DA ÁREA",url:pic.replace("fictional","formation"+i)}))},row("5097611","301A","ARRA 15","23/12/2026","07/12/2026","Campesita 45% · Extra A 30% · Extra 25% · Potencial Geral de Exportação 55% (45% Campesita + 10% Extra A)","Mosca-da-fruta em quantidade moderada",["Mosca-da-fruta: quantidades divergentes na origem."]),row("3232357","207A","SUGAR CRISP","17/11/2026","23/11/2026","Campesita 50% · Extra A 25% · Extra 20% · Potencial Geral de Exportação 60% (50% Campesita + 10% Extra A)","Mosca-da-fruta em quantidade mínima",["Total das classificações na origem: 95%. Conferir o fechamento."]),row("2954833","206A","VITÓRIA","04/12/2026","07/12/2026","Campesita 50% · Extra A 30% · Extra 20% · Potencial Geral de Exportação 70%","Cicatrizes em quantidade moderada",["Composição do potencial de exportação divergente na origem."]),{...row("3237580","304A","VITÓRIA","05/11/2026","23/11/2026","Campesita 30% · Extra A 40% · Extra 30% · Potencial Geral de Exportação 30%","Cachos ralos em quantidade mínima"),revision:2},{...row("3231342","306B","ARRA 15","19/11/2026","07/12/2026","Campesita 60% · Extra A 30% · Extra 10% · Potencial Geral de Exportação 75% (60% Campesita + 15% Extra A)","Bagas duras em grande quantidade"),revision:2}]};
const profiles=[{id:'test-owner',username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}},{id:'test-member',username:'colaborador.teste',display_name:'Colaborador',role:'member',enabled:true,module_access:{field:true,harvest:true,paused:true,finished:true,stock:false,reports:true},action_access:{}},{id:'test-partial',username:'parcial.teste',display_name:'Parcial',role:'member',enabled:true,module_access:{field:true,harvest:false,paused:false,finished:false,stock:false},action_access:{}},{id:'test-denied',username:'negado.teste',display_name:'Negado',role:'member',enabled:true,module_access:{field:false,harvest:false,paused:false,finished:false,stock:false},action_access:{}}];
const catalogue=parseOfficial(readFileSync('index.html','utf8'));const activeFiles=new Set(Object.values(catalogue.A).flatMap(a=>[a.fieldPdf,a.fieldPdfSource,...Object.values(a.fieldPdfHistory||{})]).filter(Boolean)),retiredFiles=Object.values(catalogue.A).flatMap(a=>Object.values(a.fieldRetiredPdfs||{}).flat().map(r=>r.file));assert.equal(activeFiles.size,41);assert.equal(new Set(retiredFiles).size,67);assert(!retiredFiles.some(f=>activeFiles.has(f)));assert.equal(fixture.rows.length,11);assert.equal(resolveSource(fixture.rows[3],catalogue.A)?.match,'date');assert.equal(rowModule(fixture.rows[6],catalogue,[]),'harvest');assert.equal(rowModule(fixture.rows[7],catalogue,[]),'finished');assert.equal(rowModule(fixture.rows[8],catalogue,[]),'paused');assert.equal(permittedRows(fixture.rows,[],catalogue,[]).length,0);assert.equal(permittedRows(fixture.rows,['field'],catalogue,[]).some(r=>r.area==='999Z'||r.area==='301A'||r.area==='207A'),false);assert.equal(rowModule(fixture.rows[6],catalogue,[{id:999999,area:'301A',from_status:'colh',to_status:'pausa'}]),'paused');
const baseCase=fixture.rows[0];assert.deepEqual(contentFlags({...baseCase,revision:2,photos:[]},baseCase),{summary:false,damage:false,comments:false});assert.equal(contentFlags({...baseCase,summary:baseCase.summary.replace("60%","61%")},baseCase).summary,true);assert.equal(contentFlags({...baseCase,damage:"revisão de danos"},baseCase).damage,true);
let photoCalls=0,proxyCalls=0,fieldCalls=0,errors=[];
async function setup(p,width,height,sw=false){
 let current=structuredClone(fixture);
 const c=await browser.newContext({viewport:{width,height},hasTouch:width<900,serviceWorkers:sw?'allow':'block'});
 await c.route('**/*',async route=>{const req=route.request(),u=req.url();if(u.startsWith(origin))return route.continue();
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};
 if(u.includes('supabase.co/')){if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   let a;try{a=req.postDataJSON()?.action}catch{}
   if(u.includes('/vitra-field-pilot')){
     fieldCalls++;const keys=allowedModules(p),scope=scopeKey(keys),complete=fullScope(keys),visible=permittedRows(current.rows,keys,catalogue,[]).map(r=>({...r,contentChanged:contentFlags(r,fixture.rows.find(x=>x.id===r.id)||r)}));
     const args=req.postDataJSON(),status={...current.status,source_rows:visible.length,fingerprint:complete?current.status.fingerprint:current.status.fingerprint+'|'+scope};
     if(!keys.length)return route.fulfill({status:403,headers,contentType:'application/json',body:'{"ok":false}'});
     if(a==='photo'){
       if(!visible.some(r=>r.id===args.recordId&&Number(r.revision)===Number(args.revision)&&r.photos?.some(ph=>ph.url===args.url)))return route.fulfill({status:404,headers,body:'{"ok":false}'});
       photoCalls++;proxyCalls++;return route.fulfill({status:200,headers,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAADAAAAAkCAIAAABAJy5dAAAAO0lEQVR4nO3OMQ0AIBAAsXeJByxgHg1Mx9CkAjrr7K9MPhASEhKqB0JCQkL1QEhISKgeCAkJCdUDoUcXKJ1Ved4MV7QAAAAASUVORK5CYII=','base64')});
     }
     return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(args.known===status.fingerprint?{ok:true,unchanged:true,status,scope,complete}:{ok:true,rows:visible,status,scope,complete})});
   }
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
async function openModule(page,code){
 const home=page.locator('.vitra-module-return');if(await home.isVisible())await home.click();const kpi=page.locator('[data-section="'+code+'"]');if(await kpi.isVisible())await kpi.click();else await page.locator('#cards [data-main="'+code+'"]').click();
}
async function photoNext(page,touch){
 const b=page.locator('[data-photo-next]');if(!touch){await b.click();return;}
 await b.tap();try{await page.waitForFunction(()=>document.querySelector('[data-photo-counter]')?.textContent==='2 de 2',{},{timeout:1500});}catch{if(await page.locator('[data-photo-counter]').innerText()==='1 de 2')await b.tap();}
}
async function checkPhotoTitleContrast(page){
 const result=await page.locator('[data-photo-group]').evaluate(el=>{
  const color=getComputedStyle(el).color,dialog=el.closest('dialog'),background=getComputedStyle(dialog).backgroundColor;
  const rgb=value=>value.match(/[\d.]+/g).slice(0,3).map(n=>Number(n)/255);
  const lum=value=>rgb(value).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,b,i)=>a+b*[.2126,.7152,.0722][i],0);
  const contrast=(Math.max(lum(color),lum(background))+.05)/(Math.min(lum(color),lum(background))+.05);
  let opacity=1;for(let p=el;p;p=p.parentElement)opacity*=Number(getComputedStyle(p).opacity);
  const rect=el.getBoundingClientRect(),body=dialog.querySelector('.vf-pilot-view-body').getBoundingClientRect(),close=dialog.querySelector('[data-photo-close]').getBoundingClientRect(),header=dialog.querySelector('header').getBoundingClientRect(),style=getComputedStyle(el),range=document.createRange();range.selectNodeContents(el);
  const lines=Array.from(range.getClientRects()).filter(r=>r.width>0&&r.height>0);
  return {color,background,contrast,opacity,visible:rect.width>0&&rect.height>0&&style.visibility==='visible',alignment:style.textAlign,centerError:Math.abs((rect.left+rect.right-body.left-body.right)/2),leftReserve:rect.left-header.left,rightReserve:header.right-rect.right,closeGap:close.left-rect.right,lines:lines.length,textFits:lines.every(r=>r.left>=rect.left-1&&r.right<=rect.right+1&&r.top>=header.top-1&&r.bottom<=header.bottom+1)};
 });
 assert(result.visible&&result.opacity===1&&result.contrast>=7,'photo title must be readable: '+JSON.stringify(result));
 assert(result.alignment==='center'&&result.centerError<=1&&Math.abs(result.leftReserve-result.rightReserve)<=1&&result.closeGap>=8&&result.lines<=2&&result.textFits,'photo title is geometrically centered and fits without close overlap: '+JSON.stringify(result));
 return result;
}
try{
 for(const [w,h] of [[320,680],[390,844],[844,390],[1440,900]]){
  const {c,page,setSource}=await setup(profiles[0],w,h);
  const original=await page.evaluate(()=>JSON.stringify(A));
  await openModule(page,'acomp');await page.locator('.vf-pilot-banner').waitFor({state:'attached'});await page.locator('.vf-pilot-unlinked').waitFor();assert((await page.locator('.vf-pilot-unlinked summary').innerText()).includes('2 avaliações'));await page.locator('.vf-pilot-unlinked summary').click();const unresolved=await page.locator('.vf-pilot-unlinked').innerText();assert(unresolved.includes('999Z'));assert(unresolved.includes('302A'));assert(!unresolved.includes('302B'),'Cherry Crush belongs to the documented ARRA Cherry cultivar in 302B; other contradictions remain unresolved');
  await page.locator('[data-preview-area="111A"]').click();await page.locator('.vf-pilot-meta').waitFor();
  assert((await page.locator('.vf-pilot-meta').innerText()).includes('5.507.758'));
  assert((await page.locator('.field-column').innerText()).includes('60%'));
  const initialTabs=await page.locator('.field-column [data-vf-pilot-index]').count();const revision={...fixture,status:{...fixture.status,fingerprint:"test-revised"},rows:fixture.rows.map(r=>r.id==="5507758"?{...r,summary:r.summary.replace("60%","61%"),revision:2}:r)};setSource(revision);
  await page.evaluate(()=>window.dispatchEvent(new Event("online")));await page.waitForFunction(()=>document.querySelector('.field-column')?.innerText.includes('61%'));assert.equal(await page.locator('.field-column [data-vf-pilot-index]').count(),initialTabs);
  assert(/cachos ralos/i.test(await page.locator('.field-column').innerText()),'legacy verified damage must remain');
  assert.equal(await page.locator('.tit-column').count(),1);assert.equal(await page.locator('.reception-column').count(),1);assert.equal(await page.locator('.va-area-manage').count(),1);
  // Teste do gráfico real: sem hover, tap ou rolagem acidental; arraste intencional e teclado.
  assert.equal(await page.locator('.vf-pilot-section-nav,.vf-pilot-section-link').count(),0,'no duplicated shortcuts');
  assert(await page.evaluate(()=>{const sels=['.area-identity','.field-column','.tit-column','.reception-column','.vf-pilot-meta'];return sels.every(s=>{const el=document.querySelector(s),b=el?.getBoundingClientRect();return b&&b.width>0&&b.left>=-1&&b.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+2})}),'area sections fit the viewport');
  const evolution=page.locator('.vtp [data-vtp-view="evolution"]');
  await evolution.click();
  const graph=page.locator('.vtp [data-vtp-view-panel="evolution"] svg[data-pilot-chart]').first();
  await graph.scrollIntoViewIfNeeded();await graph.waitFor();
  await graph.evaluate(svg=>svg.classList.add('vtp-pilot-draw'));
  assert.equal(await graph.locator('.vtp-pilot-curve').first().evaluate(el=>getComputedStyle(el).animationDuration),'1.55s');
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await graph.locator('.vtp-pilot-curve').first().evaluate(el=>getComputedStyle(el).animationName),'none');await page.emulateMedia({reducedMotion:'no-preference'});
  assert(await graph.locator('.vtp-pilot-curve').count()>0,'curves are rendered');
  assert(await graph.locator('[data-vtp-point]').count()>0,'actual values remain visible');
  assert.equal(await graph.locator('polyline').count(),0,'no angular old graph');
  const readout=graph.locator('xpath=following-sibling::*[1]');
  assert(!(await readout.isVisible()),'nothing visible before deliberate selection');
  assert.equal(await readout.evaluate(e=>e.offsetHeight),0,'no blank consultation card occupies space');
  assert.equal(await readout.innerText(),'');
  assert.equal(await page.locator('.vtp-pilot-gesture-copy').count(),0,'no repetitive instructions');
  const box=await graph.boundingBox();
  const x=box.x+box.width*.35,y=box.y+box.height*.45,xx=box.x+box.width*.68;
  await page.mouse.move(x,y);await page.mouse.move(xx,y,{steps:5});assert.equal(await graph.locator('[data-vtp-point][aria-pressed=true]').count(),0,'hover cannot select');
  await page.mouse.click(x,y);assert.equal(await graph.locator('[data-vtp-point][aria-pressed=true]').count(),0,'accidental click cannot select');
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+24,{steps:4});await page.mouse.up();assert.equal(await graph.locator('[data-vtp-point][aria-pressed=true]').count(),0,'vertical gesture cannot select');
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(xx,y,{steps:6});await page.mouse.up();assert(await graph.locator('[data-vtp-point][aria-pressed=true]').count()>0,'drag selects nearest real observation');
  const selectedBox=await graph.boundingBox();
  assert.equal(Math.round(selectedBox.height),Math.round(box.height),'no graph height/layout jump after showing values');
  assert(await readout.isVisible(),'actual values are visible after explicit drag');
  // Source refresh during a chart gesture must not recreate the titulation DOM,
  // alter the open chart tab, or move the readout while the finger/mouse is held.
  await graph.evaluate(el=>{window.__fieldGraph=el;});await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(xx,y,{steps:6});
  const nextRevision={...fixture,status:{...fixture.status,fingerprint:"test-revised-again"},rows:fixture.rows.map(r=>r.id==="5507758"?{...r,summary:r.summary.replace("60%","62%"),revision:3}:r)};setSource(nextRevision);await page.evaluate(()=>window.dispatchEvent(new Event("online")));await page.waitForTimeout(200);
  assert(await graph.evaluate(el=>el===window.__fieldGraph),'source refresh replaced graph during gesture');
  await page.mouse.up();await page.waitForFunction(()=>document.querySelector('.field-column')?.innerText.includes('62%'));assert(await graph.evaluate(el=>el===window.__fieldGraph),'field refresh recreated unrelated titulation chart');assert(await readout.isVisible());
  assert(await readout.evaluate(el=>{const rr=el.getBoundingClientRect(),gr=el.previousElementSibling.getBoundingClientRect();return rr.x>=gr.x-1&&rr.right<=gr.right+1&&rr.y>=gr.y-1&&rr.bottom<=gr.bottom+1}),'values stay inside the graph');
  const exact=await graph.locator('[data-vtp-point][aria-pressed=true]').evaluateAll(ps=>ps.map(p=>p.dataset.vtpPoint));
  assert.deepEqual(await readout.locator('[data-vtp-selection-label]').evaluateAll(ps=>ps.map(p=>p.dataset.vtpSelectionLabel)),exact,'selection preserves source values');
  await page.mouse.move(x,y);assert.deepEqual(await graph.locator('[data-vtp-point][aria-pressed=true]').evaluateAll(ps=>ps.map(p=>p.dataset.vtpPoint)),exact,'hover does not change selection');
  const point=graph.locator('[data-vtp-point]').first();await point.focus();await page.keyboard.press('Escape');assert.equal(await graph.locator('[data-vtp-point][aria-pressed=true]').count(),0);
  await page.keyboard.press('Enter');assert(await graph.locator('[data-vtp-point][aria-pressed=true]').count()>0,'keyboard works');
  await page.keyboard.press('Escape');assert(!(await readout.isVisible()),'Escape hides tooltip again with no occupied space');
  // Touch: pointer stream matching phone gesture; native CDP on Chromium for actual scrolling.
  if(w<900){
   if(engine==='chromium'){
    const cdp=await c.newCDPSession(page);await graph.scrollIntoViewIfNeeded();const bb=await graph.boundingBox();const tx=bb.x+bb.width*.35,ty=bb.y+bb.height*.4;
    const t=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
    await t('touchStart',tx,ty);await t('touchMove',tx,ty-25);await t('touchMove',tx,ty-50);await t('touchEnd',tx,ty-50);assert.equal(await graph.locator('[data-vtp-point][aria-pressed=true]').count(),0,'touch vertical scroll cannot select');
    await graph.scrollIntoViewIfNeeded();const b=await graph.boundingBox(),sx=b.x+b.width*.3,sy=b.y+b.height*.4;
    await t('touchStart',sx,sy);await t('touchMove',sx+18,sy);await t('touchMove',b.x+b.width*.72,sy);await t('touchEnd',sx,sy);assert(await graph.locator('[data-vtp-point][aria-pressed=true]').count()>0,'native horizontal touch selects');
    await cdp.detach();
   }else{
    await graph.evaluate(svg=>{const b=svg.getBoundingClientRect(),x=b.x+b.width*.3,y=b.y+b.height*.4;for(const [type,dx,dy] of [['pointerdown',0,0],['pointermove',0,30],['pointerup',0,30]])svg.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:7,isPrimary:true,button:0,buttons:1,clientX:x+dx,clientY:y+dy}));});
    assert.equal(await graph.locator('[data-vtp-point][aria-pressed=true]').count(),0,'WebKit vertical pointer stream');
    await graph.evaluate(svg=>{const b=svg.getBoundingClientRect(),x=b.x+b.width*.3,y=b.y+b.height*.4;for(const [type,dx,dy] of [['pointerdown',0,0],['pointermove',20,0],['pointermove',55,0],['pointerup',55,0]])svg.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch',pointerId:8,isPrimary:true,button:0,buttons:1,clientX:x+dx,clientY:y+dy}));});
    assert(await graph.locator('[data-vtp-point][aria-pressed=true]').count()>0,'WebKit horizontal pointer stream');
   }
  }
  await page.locator('.vtp [data-vtp-view="overview"]').click();
  await page.locator('.field-column').scrollIntoViewIfNeeded();
  const before=photoCalls;await page.waitForTimeout(200);assert.equal(before,photoCalls);
  await page.locator('.vf-pilot-photos summary').click();await page.locator('.vf-pilot-photos .vf-pilot-group-head').first().waitFor();assert.equal(await page.locator('.vf-pilot-photos .vf-pilot-group-head').count(),2);assert.deepEqual(await page.locator('.vf-pilot-group-head h5').allTextContents(),['Necessidade de pré-limpeza','Padrão Extra A']);const galleryHint=page.locator('.vf-pilot-photo-hint');assert.equal(await galleryHint.innerText(),'Amplie · cópia offline');const hintStyle=await galleryHint.evaluate(el=>[getComputedStyle(el).fontSize,getComputedStyle(el).lineHeight]);await page.locator('.vf-pilot-photo').first().scrollIntoViewIfNeeded();await page.waitForFunction(()=>{const im=document.querySelector('.vf-pilot-photo[data-ready=true] img');return !!im&&im.naturalWidth>0},{},{timeout:20000}).catch(async e=>{console.log('thumbnail debug',engine,w,photoCalls,proxyCalls,await page.locator('.vf-pilot-photo').evaluateAll(bs=>bs.map(b=>({text:b.textContent,ready:b.dataset.ready,queued:b.dataset.queued,state:b.dataset.photoState,loaded:b.querySelector('img')?.naturalWidth,rect:{w:b.clientWidth,h:b.clientHeight}}))));throw e});if(w===844)assert(proxyCalls>0,'proxy fallback');await page.locator('.vf-pilot-photo').first().click();await page.waitForFunction(()=>{const im=document.querySelector('.vf-pilot-zoom img');return !!im&&im.naturalWidth>0});assert.equal(await page.locator('[data-photo-counter]').textContent(),'1 de 2');assert.equal(await page.locator('[data-photo-group]').innerText(),'Necessidade de pré-limpeza');await checkPhotoTitleContrast(page);if(w===320||w===390||w===1440){await page.emulateMedia({colorScheme:'dark'});const result=await checkPhotoTitleContrast(page);await page.emulateMedia({colorScheme:'light'});console.log('photo title contrast',engine,w,result);if(engine==='chromium')console.log('MODAL_HEADER_'+w+' '+(await page.locator('.vf-pilot-zoom>header').screenshot()).toString('base64'));}assert(!(await page.locator('.vf-pilot-zoom header').innerText()).includes('Fotos da avaliação'));assert(await page.locator('[data-photo-prev]').isDisabled());await photoNext(page,w<900);await page.waitForFunction(()=>document.querySelector('[data-photo-counter]')?.textContent==='2 de 2'&&document.querySelector('.vf-pilot-zoom img')?.naturalWidth>0);assert(await page.locator('[data-photo-next]').isDisabled());assert.equal(await page.locator('[data-photo-group]').innerText(),'Padrão Extra A','title follows navigation across field groups');await checkPhotoTitleContrast(page);assert(await page.evaluate(()=>{const d=document.querySelector('.vf-pilot-zoom').getBoundingClientRect();return d.left>=0&&d.right<=innerWidth+1&&d.top>=0&&d.bottom<=innerHeight+1}),'viewer must fit viewport');await page.locator('[data-photo-close]').focus();await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('[data-photo-group]').innerText(),'Necessidade de pré-limpeza');assert.equal(await page.locator('[data-photo-counter]').innerText(),'1 de 2');await page.keyboard.press('ArrowRight');assert.equal(await page.locator('[data-photo-group]').innerText(),'Padrão Extra A');await page.locator('[data-photo-close]').click();
  // A retired original remains accessible solely when its exact PDF was saved locally.
  const retired=page.locator('.field-column [data-retired-pdf]').first();assert.equal(await retired.count(),1);assert(!(await retired.isVisible()));
  if(engine==='chromium'&&w===390){
    const filename=await retired.getAttribute('data-retired-pdf');
    await page.evaluate(async name=>{const cache=await caches.open('vitra-pdfs-v1');await cache.put('https://raw.githubusercontent.com/M0dustudy/acompanhamento-areas/main/relatorios/acompanhamento%20de%20%C3%A1rea/'+encodeURIComponent(name),new Response(new Uint8Array([37,80,68,70,45]),{headers:{'content-type':'application/pdf'}}));},filename);
    await page.locator('[data-vf-pilot-index="2"]').click();await retired.waitFor({state:'visible'});assert((await retired.locator('a').getAttribute('href')).includes('visualizador.html'));
    await page.evaluate(async name=>{const cache=await caches.open('vitra-pdfs-v1');await cache.delete('https://raw.githubusercontent.com/M0dustudy/acompanhamento-areas/main/relatorios/acompanhamento%20de%20%C3%A1rea/'+encodeURIComponent(name));},filename);
    await page.locator('[data-vf-pilot-index="2"]').click();await retired.waitFor({state:'hidden'});
  }
  await page.locator('[data-preview-area="209A"]').click();await page.locator('[data-vf-pilot-index="0"]').evaluate(e=>{const d=e.closest('details');if(d)d.open=true;e.click()});await page.locator('.vf-pilot-meta').waitFor();
  const visible209=await page.locator('.field-column .body').innerText();assert(visible209.includes('25%')&&!visible209.includes('35%'),'confirmed 209A 100% correction retained');assert(visible209.includes('Conferir avaliação'));const warning209=await page.locator('.vf-pilot-warning').textContent();assert(warning209.includes('110%')&&warning209.includes('35%'));
  const fallback=await page.evaluate(()=>Object.keys(A['209A'].fieldPdfHistory||{}).map(Number).find(i=>A['209A'].fieldReportHistory?.[i]?.date!=='18/12/2026'));if(Number.isInteger(fallback)){const b=page.locator('[data-vf-pilot-index="'+fallback+'"]');if(await b.count()){await b.evaluate(e=>{const d=e.closest('details');if(d)d.open=true;e.click()});assert.equal(await page.locator('.field-column .area-doc-links a').count(),2);}}
  await page.locator('[data-acomp-tab="formation"]').click();await page.locator('[data-preview-area="205A"]').click();const formation=page.locator('.vitra-formation-body');await formation.locator('.vf-pilot-photos summary').click();const formationHint=formation.locator('.vf-pilot-photo-hint');await formationHint.waitFor();assert.equal(await formationHint.innerText(),'Amplie · cópia offline');assert.deepEqual(await formationHint.evaluate(el=>[getComputedStyle(el).fontSize,getComputedStyle(el).lineHeight]),hintStyle,'same compact gallery typography for both field and formation');assert.equal(await formation.locator('.vf-pilot-photo').count(),4);await formation.locator('.vf-pilot-photo').last().click();await page.waitForFunction(()=>document.querySelector('.vf-pilot-zoom img')?.naturalWidth>0);assert.equal(await page.locator('[data-photo-group]').innerText(),'Informações da área');assert.equal(await page.locator('[data-photo-counter]').innerText(),'4 de 4');await page.locator('[data-photo-prev]').click();assert.equal(await page.locator('[data-photo-group]').innerText(),'Informações da área');assert.equal(await page.locator('[data-photo-counter]').innerText(),'3 de 4');await page.locator('[data-photo-close]').click();
  assert.equal(await page.evaluate(()=>JSON.stringify(A)),original,'official catalogue changed in pilot');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal page overflow '+w);
  await openModule(page,'colh');await page.locator('[data-preview-area="301A"]').click();await page.locator('.vf-pilot-meta').waitFor();assert(/mosca/i.test(await page.locator('[data-occurrence="grande"]').innerText()));assert(!/mosca/i.test(await page.locator('[data-occurrence="moderada"]').innerText()));
  await openModule(page,'pausa');await page.locator('[data-preview-area="206A"]').click();const ptab=page.locator('[data-vf-pilot-index]').filter({hasText:/07 dias|04\/12/});if(await ptab.count())await ptab.first().click();assert.equal(await page.locator('.tit-column').count(),1);
  await openModule(page,'fim');await page.locator('[data-preview-area="207A"]').click();await page.locator('[data-vf-pilot-index="2"]').evaluate(e=>{const d=e.closest('details');if(d)d.open=true;e.click()});await page.locator('.vf-pilot-meta').waitFor();assert((await page.locator('.vf-pilot-warning').textContent()).includes('95%'));
  await page.locator('[data-preview-area="304A"]').click();await page.locator('[data-vf-pilot-index="0"]').evaluate(e=>{const d=e.closest('details');if(d)d.open=true;e.click()});await page.locator('.vf-pilot-meta').waitFor();assert(/não preenchido/i.test(await page.locator('.field-column .body').innerText()));assert((await page.locator('.vf-pilot-warning').textContent()).includes('Potencial Geral de Exportação 30%'));
  await page.locator('[data-preview-area="306B"]').click();await page.locator('[data-vf-pilot-index="0"]').evaluate(e=>{const d=e.closest('details');if(d)d.open=true;e.click()});await page.locator('.vf-pilot-meta').waitFor();assert(/não informado/i.test(await page.locator('.field-column .body').innerText()));assert((await page.locator('.vf-pilot-warning').textContent()).includes('Extra A 30%'));
  await openModule(page,'acomp');await page.locator('[data-preview-area="111A"]').click();assert.equal(await page.locator('.vf-pilot-meta').count(),1);assert.equal(await page.locator('.va-area-manage').count(),1);assert.equal(await page.locator('#va-field-pilot').count(),0,'no private pilot shortcut');
  await c.close();console.log('PASS',w,h);
 }
 // Cold offline boot after online sync, without downloading unvisited originals.
 if(engine==='chromium'){
  const {c,page}=await setup(profiles[0],390,844,true);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:60000});
  await openModule(page,'acomp');
  await page.locator('[data-preview-area="111A"]').click();await page.locator('.vf-pilot-meta').waitFor();
  await page.locator('.vf-pilot-photos summary').click();await page.locator('.vf-pilot-photo').first().scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.vf-pilot-photo[data-ready=true] img')?.naturalWidth>0);
  await page.locator('.vf-pilot-photo').first().click();await page.waitForFunction(()=>document.querySelector('.vf-pilot-zoom img')?.naturalWidth>0);
  await page.waitForFunction(async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open("vitra-panorama-private-v2",1);r.onsuccess=()=>ok(r.result);r.onerror=no;});try{const read=key=>new Promise((ok,no)=>{const q=db.transaction("owner","readonly").objectStore("owner").get(key);q.onsuccess=()=>ok(q.result);q.onerror=no});const vals=await Promise.all([read("vitra_field_pilot_owner_v1:official:test-owner"),read("vitra_field_pilot_photos_v1:official:test-owner")]);return vals.every(x=>{if(!x)return false;const obj=JSON.parse(x);return typeof obj.iv==="string"&&typeof obj.data==="string"&&!x.includes("fictional")&&!x.includes("CQ TESTE")});}finally{db.close()}},{},{timeout:20000});
  await page.locator('[data-photo-close]').click();const requests=photoCalls;await page.close();await c.setOffline(true);
  const reopened=await c.newPage();reopened.on("pageerror",e=>errors.push(e.message));await reopened.goto(origin);await reopened.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));
  await openModule(reopened,'acomp');await reopened.locator('[data-preview-area="111A"]').click();await reopened.locator('.vf-pilot-meta').waitFor();
  assert((await reopened.locator('.vf-pilot-connection').innerText()).includes('offline'));assert((await reopened.locator('.field-column').innerText()).includes('60%'));await reopened.locator('.vtp [data-vtp-view="evolution"]').click();assert(await reopened.locator('.vtp [data-vtp-view-panel="evolution"] .vtp-pilot-curve').count()>0,'curves offline');
  await reopened.locator('.vf-pilot-photos summary').click();assert.equal(await reopened.locator('.vf-pilot-photo-hint').innerText(),'Cópias offline das fotos abertas');await reopened.locator('.vf-pilot-photo').first().scrollIntoViewIfNeeded();await reopened.waitForFunction(()=>document.querySelector('.vf-pilot-photo[data-ready=true] img')?.naturalWidth>0);
  await reopened.locator('.vf-pilot-photo').first().click();await reopened.waitForFunction(()=>document.querySelector('.vf-pilot-zoom img')?.naturalWidth>0);assert.equal(await reopened.locator('[data-photo-group]').innerText(),'Necessidade de pré-limpeza');await reopened.locator('[data-photo-next]').click();await reopened.waitForFunction(()=>document.querySelector('.vf-pilot-view-body')?.innerText.includes('ainda não aberta'));assert.equal(await reopened.locator('[data-photo-group]').innerText(),'Padrão Extra A');await checkPhotoTitleContrast(reopened);assert.equal(photoCalls,requests,'offline attempted photo requests');await reopened.locator('[data-photo-close]').click();
  await c.close();console.log('PASS cold offline boot, encrypted snapshot, cached photo, unavailable unvisited original');
 }
 for(const p of [profiles[1],profiles[2]]){
  const {c,page}=await setup(p,390,844);await openModule(page,'acomp');await page.locator('[data-preview-area="111A"]').click();await page.locator('.vf-pilot-meta').waitFor();
  assert(await page.evaluate(()=>window.VITRA_FIELD_PILOT_ALLOWED()));assert.equal(await page.locator('.vf-pilot-unlinked').count(),0);assert.equal(await page.locator('.va-area-manage').count(),0);
  if(p===profiles[2]){
    assert.equal(await page.evaluate(()=>window.VITRA_MODULE_ALLOWED('harvest')),false);assert.equal(await page.locator('[data-section="colh"]:visible').count(),0);
    const restricted=await page.evaluate(async({url,recordId,revision})=>{const api=window.VITRA_ACCESS_CONFIG.url+'/functions/v1/vitra-field-pilot',response=await fetch(api,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer test-token'},body:JSON.stringify({action:'photo',url,recordId,revision})});return response.status},{url:pic,recordId:"5097611",revision:1});assert.equal(restricted,404,'partial token must not access other module photo even with its URL');
  }
  assert(await page.evaluate(()=>{const g=JSON.parse(localStorage.getItem("vitra_offline_access_v1")||"null");return !!g?.fieldKey&&!g.stockKey;}),'independent encrypted field cache for profile without stock');
  if(engine==='chromium'){await c.setOffline(true);await page.waitForFunction(()=>document.querySelector('.vf-pilot-connection')?.textContent.includes('offline'));assert(await page.locator('.vf-pilot-meta').count());await c.setOffline(false);}
  await c.close();
 }
 const {c,page}=await setup(profiles[3],390,844);const prior=fieldCalls;assert.equal(await page.evaluate(()=>window.VITRA_FIELD_PILOT_ALLOWED()),false);await page.waitForTimeout(200);assert.equal(fieldCalls,prior);assert.equal(await page.locator('#va-field-pilot').count(),0);const denied=await page.evaluate(async()=>{const r=await fetch(window.VITRA_ACCESS_CONFIG.url+'/functions/v1/vitra-field-pilot',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer test-token'},body:JSON.stringify({action:'list'})});return r.status});assert.equal(denied,403);await c.close();console.log('PASS full member, partial member, denied profile; photoCalls',photoCalls,'errors',errors);
 assert.equal(errors.length,0);
}finally{await browser.close();server.close();}
