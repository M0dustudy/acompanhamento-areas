import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright-core';

const root=process.cwd(),index=readFileSync('index.html','utf8');
const fieldFolder='relatorios/acompanhamento de área';
const known={file:'ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1791556756759-pt_BR.pdf'},unknown={file:'ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1792167494816-pt_BR.pdf'};
assert(existsSync(resolve(root,fieldFolder,known.file)),'PDF de campo de amostra ausente');
const stockRows=[
  {id:'a',inspectionId:'1000001',date:'2026-12-18',time:'09:00',startedAt:'2026-12-18T09:00',finishedAt:'2026-12-18T09:30',producer:'303 B',variety:'Arra 15',lot:'12345',pallet:'1234',klass:'EXTRA',market:'Interno',evaluator:'CQ 01',evaluated:2,boxes:[{n:1,kind:'approved',fields:[]},{n:2,kind:'rejected',fields:[]}],issues:[],raw:[],revision:1},
  {id:'b',inspectionId:'1000002',date:'2026-12-18',time:'10:00',startedAt:'2026-12-18T10:00',finishedAt:'2026-12-18T10:20',producer:'303 A',variety:'Arra 15',lot:'12346',pallet:'1235',klass:'EXTRA',market:'Interno',evaluator:'CQ 02',evaluated:1,boxes:[{n:1,kind:'approved',fields:[]}],issues:[],raw:[],revision:1}
];
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.pdf':'application/pdf'};
const server=createServer((req,res)=>{
 try {
  let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(p==='/')p='/index.html';
  const f=resolve(root,'.'+p);
  if(!f.startsWith(root+'/')||!existsSync(f)||!statSync(f).isFile()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});
  res.end(req.method==='HEAD'?undefined:readFileSync(f));
 }catch{res.writeHead(500);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));
const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext({viewport:{width:412,height:850},hasTouch:true});
 const profile={username:'teste.offline',display_name:'Teste Offline',role:'master',enabled:true,module_access:{},action_access:{area_status:true}};
 // A cópia da programação precisa sobreviver ao fechamento sem visita prévia à tela.
 const addDays=(iso,n)=>new Date(Date.parse(iso+"T00:00:00Z")+86400000*n).toISOString().slice(0,10);
 const localDate=new Date(Date.now()-10800000),monday=addDays(localDate.toISOString().slice(0,10),-((localDate.getUTCDay()+6)%7));
 const harvest=addDays(monday,21);
 const agenda={ok:true,current_week:monday,calendar:{id:"sample",first_week:monday,last_harvest:harvest,area_count:1},
  cycles:[{id:"sample-a",calendar_id:"sample",area:"900A",variety:"Teste",pruning_date:addDays(harvest,-112),harvest_date:harvest,cycle_days:112}],
  checks:[{cycle_id:"sample-a",stage:21,completed:true}],can_edit:true,can_copy:true,can_manage_copy:true};
 let pdfRequests=0,serverFailure=false,areaFailure=false,areaCalls=0,remoteEvents=[];
 await context.route('https://**.supabase.co/**',async route=>{
  const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  let action;try{action=req.postDataJSON()?.action}catch{}
  if(req.url().includes('/vitra-panorama-test'))return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({ok:true,rows:stockRows,status:{source_rows:stockRows.length,last_success:'2026-12-18T13:00:00Z'}})});
  if(req.url().includes('/vitra-agenda'))return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(agenda)});
  const isArea=req.url().includes('/vitra-areas');
  if(isArea&&action==='list')areaCalls++;
  if((serverFailure&&action==='me')||(areaFailure&&isArea))return route.fulfill({status:503,headers,contentType:'application/json',body:JSON.stringify({ok:false,message:'Servidor temporariamente indisponível'})});
  const body=action==='login'?{ok:true,profile,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}}:action==='me'?{ok:true,profile}:{ok:true,events:remoteEvents,can_change:profile.role==='master'||profile.action_access?.area_status===true};
  await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});
 });
 await context.route('https://raw.githubusercontent.com/M0dustudy/acompanhamento-areas/**',async route=>{
  const name=decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop());
  const file=resolve(root,fieldFolder,name);
  if(!name.endsWith('.pdf')||!existsSync(file))return route.fulfill({status:404});
  pdfRequests++;
  await route.fulfill({status:200,contentType:'application/pdf',headers:{'Access-Control-Allow-Origin':'*'},body:readFileSync(file)});
 });
 let page=await context.newPage();
 await page.goto(origin);
 await page.locator('#va-user').fill('teste.offline');
 await page.locator('#va-password').fill('senha-de-teste');
 await page.locator('#va-submit').click();
 await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:60000});
 assert.equal(await page.evaluate(async()=>{const c=await caches.open('vitra-pdfs-v1');return(await c.keys()).length}),0);
 assert.equal(pdfRequests,0,'Nenhum PDF deve ser pré-baixado');

 // Valida a geometria do painel inicial em todas as larguras antes da auditoria mais demorada.
 const homeIconFailures=[];
 for(const width of [320,360,390,412,768,1024,1280,1366,1920]){
  await page.setViewportSize({width,height:900});
  const failures=await page.evaluate(()=>{
   // Módulos: ícone central sobre o rótulo em ambas as seções.
   const failures=[];
   const tiles=[...document.querySelectorAll('#vitraKpis > .vitra-kpi:not([hidden])')].filter(el=>el.getClientRects().length);
   const symbolBoxes=tiles.map(tile=>{const metric=!!tile.querySelector('.kpi-total'),icon=tile.querySelector('.kpi-icon'),label=tile.querySelector('.kpi-heading small,.vag-kpi-copy,.vip-kpi-label,.vf-report-label'),box=tile.getBoundingClientRect(),glyph=icon?.getBoundingClientRect(),title=label?.getBoundingClientRect();return {metric,key:tile.dataset.section,offset:glyph?glyph.left-box.left:NaN,width:glyph?.width,height:glyph?.height,center:glyph?Math.abs((glyph.left+glyph.right-box.left-box.right)/2):Infinity,overlap:!glyph||!title||title.top<glyph.bottom-1,clipped:!label||label.scrollWidth>label.clientWidth+2||title.right>box.right+1||title.left<box.left-1};});
   if(symbolBoxes.length!==8)failures.push('Início: oito botões esperados para conta mestre genérica');
   const ref=symbolBoxes.find(x=>x.metric), toolRef=symbolBoxes.find(x=>!x.metric);
   for(const b of symbolBoxes){const r=b.metric?ref:toolRef;if(!r||!Number.isFinite(b.offset)||Math.abs(b.width-r.width)>1||Math.abs(b.height-r.height)>1||Math.abs(b.width-b.height)>1||b.overlap||b.clipped||b.center>1)failures.push('Início: ícone/rótulo desalinhado '+b.key+' '+JSON.stringify(b));}
   const metrics=tiles.filter(x=>x.querySelector('.kpi-total')),tools=tiles.filter(x=>!x.querySelector('.kpi-total'));
   if(metrics.length&&tools.length&&Math.max(...metrics.map(x=>x.getBoundingClientRect().bottom))>=Math.min(...tools.map(x=>x.getBoundingClientRect().top)))failures.push('Início: ferramentas misturadas com dados operacionais');
   return failures;
  });
  homeIconFailures.push(...failures.map(x=>`${width}px: ${x}`));
 }
 assert.deepEqual(homeIconFailures,[],'Ícones do início: alinhamento e legibilidade em nove larguras');
 console.log('PASSOU: hierarquia, alinhamento e legibilidade dos módulos em nove larguras.');
 await page.setViewportSize({width:412,height:850});


 // Auditoria responsiva da titulação premium, usando os registros reais e sem mutar dados.
 const premiumSource=readFileSync('vitra-areas.js','utf8').includes('VITRA_TITULACAO_PREMIUM_BEGIN');
 if(premiumSource){
  const originalRows=await page.evaluate(()=>JSON.stringify(titulacaoRuas));
  const fixtures=await page.evaluate(()=>{
   const samples=Object.entries(titulacaoRuas),pick=(predicate)=>samples.find(([key,d])=>predicate(d,key));
   return [pick((d,k)=>k==="208A|26/11"),pick((d,k)=>k==="206A|01/12/2026"),pick((d,k)=>k==="303B|14/12/2026"),pick((d,k)=>k==="104A|11/12/2026"),pick(d=>!d.brixCampo&&d.rows.some(x=>x[1]==="Madura")&&d.rows.some(x=>x[1]==="Verde")),pick(d=>d.rows.some(x=>x[1]==="Negra")&&d.rows.some(x=>x[1]==="Vermelha")),pick(d=>d.rows.some(x=>x[1]==="Rosado"))].filter(Boolean).map(([key,d])=>({key,rows:d.rows.length,field:!!d.brixCampo}));
  });
  assert(fixtures.length>=3,'Amostras reais insuficientes');
  for(const fixture of fixtures){
   const [area,date]=fixture.key.split('|');
   await page.evaluate(({area,date})=>{
    // A função em produção usa a área e a data selecionadas no cartão.
    const dates=titulacoesOrdenadas(vitraCycleData(area)),selected=dates.findIndex(x=>x[0]===date);
    if(selected<0)throw Error('Data não encontrada: '+area+' '+date);
    const status=Object.keys(groups).find(k=>groups[k].includes(area));
    if(!status)throw Error('Área não encontrada: '+area);
    ps(status);ar=area;areaSelection(area).t=selected;render();
   },{area,date});
   const panel=page.locator('#area-'+area+' .vtp');
   await panel.waitFor({state:'visible'});
   assert.equal(await panel.locator('[data-vtp-lab-row]').count(),fixture.rows,'Leituras laboratoriais divergentes: '+fixture.key);
   assert.equal(await panel.getByText('Comparação por cobertura',{exact:true}).count(),fixture.field?1:0,'Cobertura indevida: '+fixture.key);

   const widths=[320,360,412,768,1366,1920];
   const check=async(width,view)=>{
    const layout=await panel.evaluate(el=>{
     const bounds=el.getBoundingClientRect(),bad=[];
     for(const node of el.querySelectorAll('.vtp-hero,.vtp-surface,.vtp-group,.vtp-table,.vtp-streets,.vtp-street,.vtp-extrema,.vtp-navigation,.vtp-navigation button,.vtp-datebar,.vtp-fruit-card,.vtp-fruit-metric,.vtp-spark')){
      if(!node.getClientRects().length)continue;const b=node.getBoundingClientRect();
      if(b.left<bounds.left-2||b.right>bounds.right+2||node.scrollWidth>node.clientWidth+2)bad.push(node.className?.baseVal||node.className||node.tagName);
     }
     return {bad,viewport:document.documentElement.scrollWidth<=innerWidth+2};
    });
    assert.equal(layout.viewport,true,'Rolagem horizontal: '+fixture.key+' '+width+' '+view);
    assert.deepEqual(layout.bad,[],'Extrapolação: '+fixture.key+' '+width+' '+view);
   };
   assert.equal(await panel.locator('header').count(),0,'Evitar conflito de cabeçalhos');
   assert.equal(await panel.locator('[data-vtp-view-panel]:visible').count(),1);
   for(const width of widths){
    await page.setViewportSize({width,height:900});
    for(const tab of await panel.locator('[data-vtp-view]').all()){
     await tab.click();
     const view=await tab.getAttribute('data-vtp-view');
     assert.equal(await panel.locator('[data-vtp-view-panel]:visible').count(),1);
     await check(width,view);
    }
   }
   await panel.locator('[data-vtp-view="overview"]').click();
   assert(await panel.locator('.vtp-overview-row:visible').count()>0,'Resumo por coloração ausente');
   assert.equal(await panel.locator('.vtp-overview-value:visible').count(),3*await panel.locator('.vtp-overview-row:visible').count());
   assert.equal(await panel.locator('select').count(),0,'Usar botões de datas');
   assert.equal(await panel.locator('[data-vtp-date][aria-pressed=true]').count(),1);
   assert(await panel.evaluate(el=>{const tit=el.closest('.tit-column'),rec=tit?.parentElement?.querySelector('.reception-column');return !!tit&&!!rec&&(tit.compareDocumentPosition(rec)&Node.DOCUMENT_POSITION_FOLLOWING)!==0}),'Titulação deve estar no próprio módulo antes da recepção');
   assert.equal(await page.locator('#area-'+area+' .vtp-link').count(),0,'Sem link de painel redundante');
   assert.equal(await panel.locator('details:visible').count(),0,'Sem expansões na visão geral');

   // Regressão: toque real em emulação móvel, mouse, teclado e valores originais.
   await page.setViewportSize({width:412,height:850});
   const cdp=await context.newCDPSession(page);
   const checkChart=async(graph)=>{
    await graph.scrollIntoViewIfNeeded();
    const data=await graph.evaluate(svg=>{
     const first=svg.querySelector('[data-vtp-point]');
     const cx=first.getAttribute('cx'),cy=first.getAttribute('cy');
     const p=svg.createSVGPoint();p.x=Number(cx);p.y=Number(cy);
     const pos=p.matrixTransform(svg.getScreenCTM());
     return {x:pos.x,y:pos.y,labels:[...svg.querySelectorAll('[data-vtp-point]')].filter(q=>q.getAttribute('cx')===cx).map(q=>q.dataset.vtpPoint)};
    });
    await page.touchscreen.tap(data.x,data.y);
    const detail=graph.locator('xpath=following-sibling::*[1]');
    assert(await detail.isVisible(),'Toque não exibiu os valores');
    assert.deepEqual(await detail.locator('[data-vtp-selection-label]').evaluateAll(rows=>rows.map(r=>r.dataset.vtpSelectionLabel)),data.labels);
    assert.equal(await graph.locator('[aria-pressed=true]').count(),data.labels.length);
    await graph.locator('[data-vtp-point]').first().focus();
    await page.keyboard.press('Escape');
    assert(!(await detail.isVisible()),'Escape não fechou a seleção');
    await page.keyboard.press('Enter');
    assert(await detail.isVisible(),'Teclado não ativou a seleção');
    const last=graph.locator('[data-vtp-point]').last();
    await last.hover();
    const lastData=await last.getAttribute('data-vtp-point');
    assert((await detail.locator('[data-vtp-selection-label]').evaluateAll(rows=>rows.map(r=>r.dataset.vtpSelectionLabel))).includes(lastData),'Mouse não mostrou o último valor');
    await graph.evaluate(async svg=>{svg.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
    const positions=await graph.evaluate(svg=>{
     const all=[...svg.querySelectorAll('[data-vtp-point]')];
     const xs=[...new Set(all.map(p=>Number(p.getAttribute('cx'))))].sort((a,b)=>a-b);
     return xs.map(cx=>{const first=all.find(p=>Number(p.getAttribute('cx'))===cx),p=svg.createSVGPoint();p.x=cx;p.y=Number(first.getAttribute('cy'));const pos=p.matrixTransform(svg.getScreenCTM());return {x:Math.round(pos.x),y:Math.round(pos.y),cx:String(cx),labels:all.filter(p=>Number(p.getAttribute('cx'))===cx).map(p=>p.dataset.vtpPoint)};});
    });
    if(positions.length>1){
     const first=positions[0],last=positions.at(-1),mid=positions[Math.floor((positions.length-1)/2)];
     const touch=async(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{x:p.x,y:first.y,id:1}]:[]});
     await page.touchscreen.tap(first.x,first.y);
     await page.waitForFunction(({label})=>[...document.querySelectorAll('.vtp-point-selection:not([hidden]) [data-vtp-selection-label]')].some(el=>el.dataset.vtpSelectionLabel===label),{label:first.labels[0]},{timeout:5000});
     assert.deepEqual(await detail.locator('[data-vtp-selection-label]').evaluateAll(rows=>rows.map(r=>r.dataset.vtpSelectionLabel)),first.labels,'Posição inicial antes do deslize');
     await graph.evaluate(async svg=>{svg.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
     const actual=await graph.evaluate(svg=>{
      const matrix=svg.getScreenCTM(),xs=[...new Set([...svg.querySelectorAll('[data-vtp-point]')].map(p=>Number(p.getAttribute('cx'))))].sort((a,b)=>a-b);
      return xs.map(cx=>{const p=svg.createSVGPoint();p.x=cx;p.y=svg.classList.contains('vtp-chart')?100:90;const pos=p.matrixTransform(matrix);return {x:Math.round(pos.x),y:Math.round(pos.y)}});
     });
     positions.forEach((p,i)=>Object.assign(p,actual[i]));
     await touch('touchStart',first);
     let previous=first;
     for(const p of [mid,last]){if(p===first)continue;for(let step=1;step<=6;step++)await touch('touchMove',{x:Math.round(previous.x+(p.x-previous.x)*step/6)});await page.waitForFunction(({label})=>[...document.querySelectorAll('.vtp-point-selection:not([hidden]) [data-vtp-selection-label]')].some(el=>el.dataset.vtpSelectionLabel===label),{label:p.labels[0]},{timeout:5000}).catch(async err=>{console.log('Falha de gesto',fixture.key,await graph.getAttribute('aria-label'),p,await detail.innerText());throw err});assert.deepEqual(await detail.locator('[data-vtp-selection-label]').evaluateAll(rows=>rows.map(r=>r.dataset.vtpSelectionLabel)),p.labels,'Deslize não acompanhou a posição '+fixture.key+' '+p.cx);previous=p;}
     await touch('touchEnd');
     assert.deepEqual(await detail.locator('[data-vtp-selection-label]').evaluateAll(rows=>rows.map(r=>r.dataset.vtpSelectionLabel)),last.labels);
     assert.equal(await graph.locator('.vtp-crosshair').getAttribute('x1'),last.cx);
     await graph.evaluate(async svg=>{svg.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
     const mouse=await graph.evaluate(svg=>{
      const m=svg.getScreenCTM(),all=[...svg.querySelectorAll('[data-vtp-point]')],xs=all.map(p=>Number(p.getAttribute('cx'))),y=svg.classList.contains('vtp-chart')?100:90;
      return [Math.min(...xs),Math.max(...xs)].map(x=>{const p=svg.createSVGPoint();p.x=x;p.y=y;const pos=p.matrixTransform(m);return {x:pos.x,y:pos.y};});
     });
     await page.mouse.move(mouse[1].x,mouse[1].y);
     await page.mouse.down();
     await page.mouse.move(mouse[0].x,mouse[0].y,{steps:12});
     await page.waitForFunction(({label})=>[...document.querySelectorAll('.vtp-point-selection:not([hidden]) [data-vtp-selection-label]')].some(el=>el.dataset.vtpSelectionLabel===label),{label:first.labels[0]},{timeout:5000});
     assert.deepEqual(await detail.locator('[data-vtp-selection-label]').evaluateAll(rows=>rows.map(r=>r.dataset.vtpSelectionLabel)),first.labels,'Arraste por mouse durante o movimento '+fixture.key);
     await page.mouse.up();
     assert.deepEqual(await detail.locator('[data-vtp-selection-label]').evaluateAll(rows=>rows.map(r=>r.dataset.vtpSelectionLabel)),first.labels,'Arraste por mouse após soltar '+fixture.key);
    }
   };
   await checkChart(panel.locator('[data-vtp-view-panel="overview"] svg.vtp-real-chart').first());
   await panel.locator('[data-vtp-view="evolution"]').click();
   for(const graph of await panel.locator('[data-vtp-view-panel="evolution"] svg.vtp-real-chart:visible').all())await checkChart(graph);
   if(fixture.field){
    await panel.locator('[data-vtp-view="field"]').click();
    await checkChart(panel.locator('[data-vtp-view-panel="field"] svg.vtp-chart').first());
   }
   if(fixture.key==='303B|14/12/2026'){
    const history=panel.locator('[data-vtp-view-panel="evolution"] svg.vtp-real-chart').first();
    await panel.locator('[data-vtp-view="evolution"]').click();
    const dates=await history.locator('[data-vtp-point]').evaluateAll(ps=>[...new Set(ps.map(p=>p.dataset.vtpPoint.split(' · ')[1]))]);
    assert.equal(dates.length,5,'Histórico 303B incompleto');
    assert(dates.includes('14/12/2026')&&dates.includes('24/11/2026'));
   }
   if(fixture.key==='104A|11/12/2026'){
    await panel.locator('[data-vtp-view="overview"]').click();
    const graph=panel.locator('[data-vtp-view-panel="overview"] svg.vtp-real-chart').first();
    for(const width of [320,360,390,412]){
     await page.setViewportSize({width,height:850});
     const sizes=[];
     for(const value of ['17,2','18']){
      await graph.evaluate((svg,v)=>[...svg.querySelectorAll('[data-vtp-point]')].find(p=>p.dataset.vtpPoint.startsWith('Madura')&&p.dataset.vtpPoint.endsWith('Brix: '+v+' °Bx')).focus(),value);
      const detail=graph.locator('xpath=following-sibling::*[1]');
      const layout=await detail.evaluate(el=>({h:el.getBoundingClientRect().height,overflow:el.scrollWidth>el.clientWidth+1,values:[...el.querySelectorAll('.vtp-point-value')].map(v=>({text:v.textContent,nowrap:getComputedStyle(v).whiteSpace,rects:(()=>{const r=document.createRange();r.selectNodeContents(v);return r.getClientRects().length})(),overflow:v.scrollWidth>v.clientWidth+1}))}));
      assert(!layout.overflow);assert(layout.values.every(v=>v.nowrap==='nowrap'&&v.rects===1&&!v.overflow),'Valor/unidade quebrados '+width);
      sizes.push(layout.h);
     }
     assert(Math.abs(sizes[0]-sizes[1])<=1,'Caixa de valores muda de altura '+width);
    }
    await page.setViewportSize({width:412,height:850});
   }
   await cdp.detach();
   console.log('PASSOU toque, deslize contínuo, mouse, teclado e histórico: '+fixture.key);

   await panel.locator('[data-vtp-view="readings"]').click();
   for(const tab of await panel.locator('[data-vtp-color]').all()){
    await tab.click();assert.equal(await panel.locator('[data-vtp-color-panel]:visible').count(),1);
    assert(await panel.locator('[data-vtp-color-panel]:visible table').isVisible());
   }

   await panel.locator('[data-vtp-view="overview"]').click();
   assert.equal(await panel.locator('[data-vtp-view="evolution"]').count(),1,'Aba de evolução independente ausente');
   if(fixture.key==='206A|01/12/2026'){
    const oldIndex=await page.evaluate(()=>titulacoesOrdenadas(vitraCycleData('206A')).findIndex(t=>t[0]==='25/11'));
    const currentIndex=await page.evaluate(()=>titulacoesOrdenadas(vitraCycleData('206A')).findIndex(t=>t[0]==='01/12/2026'));
    const means=async()=>await panel.locator('.vtp-overview-value').allTextContents();
    assert.deepEqual(await means(),['17,88','0,6','30,2','15,48','0,67','23,4']);
    await panel.locator('[data-vtp-view="evolution"]').click();
    assert.equal(await panel.locator('.vtp-evolution-metric:visible').count(),3);
    assert.deepEqual(await panel.locator('.vtp-period strong').allTextContents(),['25/11/2026','01/12/2026']);
    await panel.locator('[data-vtp-view="overview"]').click();
    await panel.locator('[data-vtp-index="'+oldIndex+'"]').click();
    await panel.locator('[data-vtp-view-panel="overview"]').waitFor({state:'visible'});
    assert.deepEqual(await means(),['16,04','0,71','22,8','14,04','0,84','17']);
    await panel.locator('[data-vtp-index="'+currentIndex+'"]').click();
    await panel.locator('[data-vtp-view-panel="overview"]').waitFor({state:'visible'});
    assert.deepEqual(await means(),['17,88','0,6','30,2','15,48','0,67','23,4']);
   }
   if(fixture.field){
    await panel.locator('[data-vtp-view="field"]').click();
    assert.equal(await panel.locator('[data-vtp-street]').count(),30);
    await panel.locator('[data-vtp-street]').last().click();
    assert(await panel.locator('.vtp-street-detail').isVisible());
    assert.match(await panel.locator('.vtp-street-detail').innerText(),/Rua 40.*14,14/);
    await panel.getByText('Acidez de referência e ratio estimado por rua',{exact:true}).click();
    assert.equal(await panel.locator('[data-vtp-ref]').count(),30);
   }
   await panel.locator('[data-vtp-view="overview"]').click();
  }
  assert.equal(await page.evaluate(()=>JSON.stringify(titulacaoRuas)),originalRows,'Dados de titulação modificados pelo renderer');
  await page.setViewportSize({width:412,height:850});
  await page.evaluate(()=>showHome());
  console.log('PASSOU: titulação premium, amostras reais, seis larguras, módulos em ordem, evolução independente, datas sincronizadas e dados intactos.');
 }

 // Regressão completa de layout: todos os cartões, todas as abas, todos os registros de estoque.
 for(const width of [320,360,390,412,768,1024,1280,1366,1920]){
  await page.setViewportSize({width,height:900});
  await page.waitForFunction(()=>!!document.querySelector(innerWidth>=901?".vitra-desktop-header .sidebar-logo":".vitra-sidebar .sidebar-logo"));
  const result=await page.evaluate(()=>{
   const failures=[];let total=0,stockCount=0,views=0;
   const panel=document.querySelector("#panel");
   function check(tag,root,selectors){
    if(!root)return;
    for(const node of root.querySelectorAll(selectors)){
     if(!node.getClientRects().length||node.clientWidth===0)continue;
     if(node.scrollWidth>node.clientWidth+3)failures.push(tag+" "+(node.className?.baseVal||node.className||node.tagName));
    }
    if(document.documentElement.scrollWidth>innerWidth+2)failures.push(tag+" página");
   }
   showHome();check("Início",document.body,".vitra-main,.vitra-kpi,.home-module-grid,.va-account");
   const brand=document.querySelector(".sidebar-logo"),symbol=brand?.querySelector(".sidebar-monogram"),word=brand?.querySelector("strong"),subtitle=brand?.querySelector("small"),signature=document.querySelector("#vitraHome .home-welcome"),signatureText=signature?.querySelector("h2");
   if(![brand,symbol,word,subtitle,signature,signatureText].every(Boolean))failures.push("Identidade incompleta");
   else {
    const icon=symbol.getBoundingClientRect(),name=word.getBoundingClientRect(),sub=subtitle.getBoundingClientRect(),stack=word.parentElement.getBoundingClientRect();
    if(Math.abs(icon.width-icon.height)>1||Math.abs((icon.top+icon.height/2)-(stack.top+stack.height/2))>2||Math.abs(name.left-sub.left)>1)failures.push("Marca desalinhada");
    if([symbol,word,subtitle].some(el=>el.scrollWidth>el.clientWidth+3))failures.push("Marca com texto cortado");
    if(innerWidth>=901&&!brand.closest(".vitra-desktop-header"))failures.push("Marca desktop fora do cabeçalho");
    if(innerWidth<=900&&!brand.closest(".vitra-sidebar"))failures.push("Marca móvel fora do cabeçalho");
    const surface=getComputedStyle(signature);
    if(signatureText.textContent.trim()!=="Qualidade em sua essência."||surface.backgroundImage!=="none"||surface.backgroundColor!=="rgba(0, 0, 0, 0)")failures.push("Assinatura incorreta ou destacada");
   }
   // Verifica as classes e o marcador de atraso em todos os botões do acompanhamento.
   ps("acomp");
   const palette={"brix-sem":"rgb(243, 246, 244)","brix-branca-baixo":"rgb(199, 234, 210)","brix-branca-alto":"rgb(244, 213, 138)","brix-cor-baixo":"rgb(244, 214, 220)","brix-cor-alto":"rgb(217, 208, 238)"};
   // Ambas as cores de uva tinta são suaves, diferentes e compartilham a paleta da legenda.
   const luminance=rgb=>{const vals=rgb.match(/\d+(?:\.\d+)?/g).slice(0,3).map(n=>{const k=Number(n)/255;return k<=0.04045?k/12.92:Math.pow((k+0.055)/1.055,2.4)});return .2126*vals[0]+.7152*vals[1]+.0722*vals[2]};
   for(const cls of ["brix-cor-baixo","brix-cor-alto"]){
    const swatch=document.querySelector(".brix-legend .brix-dot."+cls);
    const sample=document.createElement("button");sample.className="vitra-area-mini "+cls;sample.innerHTML="<strong>304B</strong>";
    document.querySelector(".vitra-area-overview").appendChild(sample);
    const bg=getComputedStyle(sample).backgroundColor,ink=getComputedStyle(sample.firstElementChild).getPropertyValue("-webkit-text-fill-color")||getComputedStyle(sample.firstElementChild).color;
    if(!swatch||getComputedStyle(swatch).backgroundColor!==palette[cls]||bg!==palette[cls]||ink!=="rgb(32, 40, 32)"||(luminance(bg)+.05)/(luminance(ink)+.05)<4.5)failures.push("Paleta ou contraste de "+cls);
    sample.remove();
   }
   for(const code of groups.acomp){
    const button=document.querySelector('[data-preview-area="'+code+'"]'),brix=areaBrixPreview(code),late=Boolean(atrasoParaStatus(A[code],"acomp"));
    if(!button||!button.classList.contains(brix.cls)||button.classList.contains("overdue-forecast")!==late||getComputedStyle(button).backgroundColor!==palette[brix.cls])failures.push(code+" indicador de cor ou atraso incorreto");
    if(button&&late&&getComputedStyle(button,"::after").backgroundColor!=="rgb(182, 109, 21)")failures.push(code+" marcador laranja incorreto");
    if(code==="304B"&&brix.data==="21/12/2026"&&A[code].t.some(t=>t[0]==="21/12/2026"&&t[1].includes("Negra: Brix 17,80")&&t[1].includes("Vermelha: Brix 16,40"))&&brix.cls!=="brix-cor-alto")failures.push("304B: as duas condições acima de 16 exigem cor lilás");
   }
   for(const [status,codes] of Object.entries(groups)){
    if(status==="formacao"){ps("acomp");document.querySelector('[data-acomp-tab="formation"]').click();}else ps(status);
    for(const code of codes){
     pa(code);total++;
     const card=document.querySelector("#area-"+code),info=card?.querySelector(".area-information");
     if(status==="formacao"){
      if(!card?.classList.contains("vitra-formation-card")||info||!card.textContent.includes("Sem previsão")||!card.textContent.includes("Poda de formação"))failures.push(code+" formação indevida");
      if(card&&(card.scrollWidth>card.clientWidth+3||card.querySelector("[data-field-stage],.vq-classification,.area-overdue-notice")))failures.push(code+" formação com largura ou dados produtivos indevidos");
      check(code,card,".vitra-formation-top,.vitra-formation-meta,.area-doc-links,.pdfbtn,.vitra-production-switch");
      continue;
     }
     if(!info||info.clientWidth<card.clientWidth-4)failures.push(code+" largura");
     if(innerWidth>=901&&info){const nodes=[...info.querySelectorAll(':scope > .field-column,:scope > .tit-column,:scope > .reception-column')].filter(x=>x.getClientRects().length);const boxes=nodes.map(x=>x.getBoundingClientRect());if(boxes.some((b,i)=>i>0&&(boxes[i-1].bottom>b.top+2||Math.abs(boxes[i-1].left-b.left)>2)))failures.push(code+" seções desktop");}
     const selectors=".area-column,.vtp-overview-row,.vtp-overview-head,.vtp-navigation,.vq-classification,.prob.campodanos,[data-field-damage-panel] .field-damage-row,[data-field-damage-panel] .field-damage-impact,[data-field-damage-panel] .field-harvest-impact,.vtp-period,.vtp-fruit-metrics";
     for(const damage of card.querySelectorAll("[data-field-damage-panel]")){
      if(!damage.textContent.includes("Quantidade de cachos afetados por cada problema"))failures.push(code+" unidade de ocorrência ausente");
      if(damage.closest(".reception-column"))failures.push(code+" agrupamento de campo na recepção");
      if(damage.querySelector('[data-occurrence="outra"]'))failures.push(code+" ocorrência sem quantidade exibida");
      for(const group of damage.querySelectorAll(".field-damage-row"))if(!group.querySelector("p")?.textContent.trim())failures.push(code+" grupo de danos vazio");
     }
     check(code,info,selectors);
     for(const view of [...card.querySelectorAll(".vtp [data-vtp-view]")]){
      view.click();views++;check(code+" "+view.dataset.vtpView,info,selectors);
     }
    }
   }
   openExternalReception();check("Recepção externa",panel,".premium-external-card,.external-reception-columns,.area-column,.vq-classification,.prob.campodanos,.recep-brix-row");
   return {total,expected:Object.keys(A).length,stockCount,expectedStock:stockData.length,views,failures:failures.slice(0,30)};
  });
  assert.equal(result.total,result.expected);
  assert.deepEqual(result.failures,[],"Layout: "+width);
  console.log("PASSOU layout "+width+"px: "+result.total+" áreas, "+result.views+" abas, "+result.stockCount+" detalhes de estoque, início, filtros e recepção externa.");
 }
 await page.setViewportSize({width:412,height:850});
 await page.evaluate(()=>showHome());
 const moveCode=await page.evaluate(()=>groups.acomp.find(code=>!A[code].harvestStartDate));
 assert(moveCode,"Área disponível para simular movimento");
 remoteEvents=[{id:999999,area:moveCode,from_status:"acomp",to_status:"colh",action:"start",effective_date:"2026-12-03"}];
 await page.evaluate(()=>window.VitraAreas.refresh());
 await page.waitForFunction(code=>groups.colh.includes(code),moveCode);
 areaFailure=true;
 assert.equal(await page.evaluate(()=>window.VitraAreas.refresh()),false);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("vitra_area_events_v1")).length),1);
 areaFailure=false;
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem("vitra_area_events_v1")).length===1);
 serverFailure=true;
 await page.evaluate(()=>window.dispatchEvent(new Event("online")));
 await page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode'));
 assert.equal(await page.evaluate(()=>!!sessionStorage.getItem("vitra_access_session_v1")),true);
 assert.equal(await page.evaluate(()=>!!localStorage.getItem("vitra_offline_access_v1")),true);
 serverFailure=false;
 await page.evaluate(()=>window.dispatchEvent(new Event("online")));
 await page.waitForFunction(()=>!document.documentElement.classList.contains('vitra-offline-mode')&&!document.documentElement.classList.contains('va-locked'));
 console.log("PASSOU: falha de rede/servidor preserva sessão e histórico; recuperação automática.");

 const [p]=await Promise.all([context.waitForEvent('page'),page.evaluate(file=>window.open('visualizador.html?campo='+encodeURIComponent(file),'_blank'),known.file)]);

 await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('Disponível offline')&&!!document.querySelector('canvas.page'),{},{timeout:120000});
 assert.equal(await page.evaluate(async()=>{const c=await caches.open('vitra-pdfs-v1');return(await c.keys()).length}),1);
 assert.equal(pdfRequests,1);
 await page.evaluate(events=>localStorage.setItem("vitra_area_events_v1",JSON.stringify(events)),remoteEvents);
 await p.close();await page.close();
 await context.setOffline(true);
 page=await context.newPage();
 await page.goto(origin);
 await page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode')&&!document.documentElement.classList.contains('va-locked'));
 assert.equal(await page.locator('.va-admin-nav').count(),0);
 assert.equal(await page.evaluate(()=>!!localStorage.getItem("vitra_access_device_session_v1")),true,"Sessão persistente ausente após fechar o aplicativo");
 assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('va-locked')),false);
 assert.equal(await page.evaluate(code=>groups.colh.includes(code)&&!groups.acomp.includes(code),moveCode),true,"Movimentação sincronizada deve ser restaurada offline");
 await page.locator('.vip-kpi').tap();await page.locator('.vip-card').waitFor();
 await page.locator('[data-perf-period=day]').click();await page.locator('.vip-card input[type=date]').fill('2026-12-18');
 assert.equal(await page.locator('[data-vip-total]').innerText(),'3');assert((await page.locator('.vip-heading p').innerText()).includes('offline'));
 await page.locator('.vip-details>summary').click();assert.equal(await page.locator('.vip-approved strong').innerText(),'2');
 await page.locator('.vip-back').tap();assert.equal(pdfRequests,1,"Índices não devem baixar PDFs");
 await page.locator('.vag-kpi').tap();await page.locator('.vag-snapshot').waitFor({timeout:7000});
 assert.equal(await page.locator('.vag-stage-21 .vag-task:disabled[aria-checked=true]').count(),1);
 assert.equal(await page.locator('.vag-perm-toggle,.vag-task:enabled').count(),0);
 assert.equal(await page.locator('#vag-week').inputValue(),monday);
 await page.locator('.vag-back').tap();
 console.log('PASSOU: site reaberto offline com calendário e conclusão, sem visita prévia ao módulo.');
 for(const section of ['acomp','colh','pausa','fim','external-reception']){
  await page.locator('#vitraKpis [data-section="'+section+'"]').click();
  await page.waitForFunction(()=>!!document.querySelector('#panel')?.innerText.trim());
  assert.equal(await page.locator('#vitraKpis').isVisible(),false,'A grade inicial não deve ocupar o módulo');
  await page.locator('.vitra-module-return').click();
  assert.equal(await page.locator('#vitraKpis').isVisible(),true,'Retorno deve restaurar a grade inicial');
 }
 for(const width of [360,412,768,1024,1366,1920]){
  await page.setViewportSize({width,height:900});
  await page.evaluate(()=>showHome());
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Rolagem horizontal: '+width);
 }
 await page.evaluate(()=>showHome());await page.locator('[data-section="stock"]').click();await page.locator('.vp-row').first().waitFor();
 assert.equal(await page.locator('[data-vp-count]').innerText(),'2');await page.locator('[data-vp="home"]').click();
 const [offline]=await Promise.all([context.waitForEvent('page'),page.evaluate(file=>window.open('visualizador.html?campo='+encodeURIComponent(file),'_blank'),known.file)]);

 await offline.waitForFunction(()=>document.querySelector('#status').textContent.includes('Relatório aberto offline')&&!!document.querySelector('canvas.page'),{},{timeout:120000});
 assert.equal(pdfRequests,1,'PDF salvo não deve usar rede');
 await offline.goto(origin+'/visualizador.html?campo='+encodeURIComponent(unknown.file));
 await offline.waitForFunction(()=>document.querySelector('#status').textContent.includes('PDF ainda não armazenado'));
 assert.equal(await page.evaluate(async()=>{const c=await caches.open('vitra-pdfs-v1');return(await c.keys()).length}),1);
 console.log('PASSOU: login online, nenhum PDF pré-carregado, PDF salvo, fechamento e reabertura offline, módulos, seis larguras e PDF não visitado.');
 await context.setOffline(false);
 await page.waitForFunction(()=>!document.documentElement.classList.contains('vitra-offline-mode')&&!document.documentElement.classList.contains('va-locked'),{},{timeout:45000});
 assert.equal(await page.locator('.va-admin-nav').count(),1,"Permissões online não restauradas");
 await page.close();
 page=await context.newPage();
 await page.goto(origin);
 await page.waitForFunction(()=>!document.documentElement.classList.contains('vitra-offline-mode')&&!document.documentElement.classList.contains('va-locked'),{},{timeout:45000});
 assert.equal(await page.locator('.va-admin-nav').count(),1,"Sessão perdida na reabertura online");
 await page.evaluate(()=>document.querySelector("#va-signout").click());
 await page.waitForSelector("#va-login-form");
 assert.equal(await page.evaluate(()=>localStorage.getItem("vitra_access_device_session_v1")),null,"Sair deve remover a sessão persistente");
 console.log("PASSOU: retorno de conexão, sincronização sem novo login, reabertura online e saída explícita.");
 // Teste de delegação sem gravar movimentos reais, com o cliente de acesso em produção.
 profile.role="member";profile.action_access={area_status:true};
 await page.locator("#va-user").fill("teste.offline");await page.locator("#va-password").fill("senha-de-teste");await page.locator("#va-submit").click();
 await page.waitForFunction(()=>!document.documentElement.classList.contains("va-locked"));
 await page.evaluate(code=>{ps("colh");pa(code)},moveCode);
 await page.locator(".va-area-manage").waitFor({state:"visible"});
 assert.equal(await page.locator(".va-area-manage").count(),1);
 assert.equal(await page.locator(".va-admin-nav").count(),0);
 await page.locator(".va-area-manage").click();await page.locator("#va-area-modal").waitFor({state:"visible"});await page.locator(".va-area-close").click();
 profile.action_access={area_status:false};await page.evaluate(()=>dispatchEvent(new Event("focus")));await page.locator(".va-area-manage").waitFor({state:"detached"});
 profile.action_access={area_status:true};await page.evaluate(()=>dispatchEvent(new Event("focus")));await page.locator(".va-area-manage").waitFor({state:"visible"});
 console.log("PASSOU: concessão e revogação de edição por colaborador, sem papel mestre.");
 await context.close();
}finally{await browser.close();server.close()}
