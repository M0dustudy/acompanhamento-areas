import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright-core';
const root=process.cwd();
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer((req,res)=>{try{const p=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p));}catch{res.writeHead(500);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(p=>p&&existsSync(p));
const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const profile={id:'00000000-0000-4000-8000-000000000001',username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}};
const make=(n,type,name,payload)=>({id:'00000000-0000-4000-8000-00000000000'+n,type,payload,revision:1,created_at:'2026-12-31T12:00:00Z',updated_at:'2026-12-31T12:00:00Z',evaluator_name:name});
const rows=[
 make('1','titulacao','Érica',{date:'2026-12-31',area:'104A',variety:'Arra 15',producer:'EXPOFRUT',groups:[{condition:'Madura',rows:[{street:'01 a 08',brix:20,att:0.51,ratio:39.2}]}]}),
 make('2','caixas','Lídia',{id:'00000000-0000-4000-8000-000000000002',at:Date.parse('2026-12-31T10:00:00Z'),version:1,d:{date:'31/12/2026',area:'101A',variety:'Arra 15',lines:[{}]},report:{rows:[{}],contentor:false,mean:3,groups:[]}}),
 make('3','contentores','Wanderley',{id:'00000000-0000-4000-8000-000000000003',at:Date.parse('2026-12-31T09:00:00Z'),version:1,d:{date:'31/12/2026',area:'106A',variety:'BRS Vitória',lines:[{}]},report:{rows:[{}],contentor:true,mean:4,groups:[]}}),
 make('4','titulacao','Geise',{date:'2026-12-30',area:'105A',variety:'BRS Vitória',producer:'EXPOFRUT',groups:[{condition:'Negra',rows:[{street:'01 a 08',brix:20,att:0.51,ratio:39.2}]}]}),
 make('5','titulacao',null,{date:'2026-12-29',area:'109A',variety:'Sugar Crisp',producer:'EXPOFRUT',groups:[{condition:'Madura',rows:[{street:'01 a 08',brix:20,att:0.51,ratio:39.2}]}]}),
];
try{
 const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
 await c.route('https://**.supabase.co/**',async route=>{
  const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  let a;try{a=req.postDataJSON()?.action}catch{}
  let body;
  if(req.url().includes('/vitra-reports')){
   if(a==='list')body={ok:true,reports:rows,next_offset:null,retired_ids:[]};
   else if(a==='titulation_results')body={ok:true,reports:[],publication_enabled:true,publication_epoch:'00000000-0000-4000-8000-000000000006',next_offset:null};
   else if(a==='publication_status')body={ok:true,enabled:true,epoch:'00000000-0000-4000-8000-000000000006'};
   else body={ok:true};
  }else if(req.url().includes('/vitra-etiquetas'))body={ok:true,rows:[]};
  else if(a==='login')body={ok:true,profile,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}};
  else if(a==='me'||a==='reports_permission')body={ok:true,profile};
  else body={ok:true,events:[]};
  await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});
 });
 const page=await c.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin);
 await page.locator('#va-user').fill(profile.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();
 await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));
 await page.locator('.vf-report-kpi').click();const d=page.locator('.vf-dialog');await d.waitFor();
 await d.locator('[data-act=history]').click();
 await d.locator('.vf-history-entry').nth(4).waitFor();
 assert.equal(await d.locator('.vf-history-evaluator').count(),4);
 assert.deepEqual((await d.locator('.vf-history-evaluator').allTextContents()).map(x=>x.trim()),['Avaliador: Érica','Avaliador: Lídia','Avaliador: Wanderley','Avaliador: Geise']);
 assert(!((await d.innerText()).includes(profile.username)));
 for(const [type,name] of [['titulacao','Érica'],['caixas','Lídia'],['contentores','Wanderley']]){
  await d.locator('[data-act=history-type-toggle]').click();await d.locator('[data-history-type='+type+']').click();
  assert.match(await d.locator('.vf-history-entry').first().innerText(),new RegExp('Avaliador: '+name));
 }
 await d.locator('[data-act=history-type-toggle]').click();await d.locator('[data-history-type=all]').click();
 await d.locator('[data-history-filter=query]').fill('lidia');assert.equal(await d.locator('.vf-history-entry').count(),1);
 assert.match(await d.locator('.vf-history-entry').innerText(),/Avaliador: Lídia/);
 await d.locator('[data-act=history-clear]').click();
 for(const [width,height] of [[320,740],[390,844],[844,390],[1366,768]]){
  await page.setViewportSize({width,height});
  assert(await d.locator('.vf-history-entry').evaluateAll(items=>items.every(e=>e.scrollWidth<=e.clientWidth+2&&[...e.querySelectorAll('.vf-history-evaluator')].every(s=>s.scrollWidth<=s.clientWidth+2))),`Overflow at ${width}`);
  if(process.env.VF_EVALUATOR_SCREENSHOTS)await page.screenshot({path:'/tmp/vitra-evaluator-'+width+'.png'});
 }
 await c.setOffline(true);
 await page.waitForFunction(()=>document.documentElement.classList.contains('vitra-offline-mode'));
 // Cache should retain the displayed evaluator; history remains visible after offline transition.
 const dialog=page.locator('.vf-dialog');
 if(!(await dialog.isVisible())){await page.locator('.vf-report-kpi').click();await dialog.locator('[data-act=history]').click();}
 await dialog.locator('.vf-history-evaluator').first().waitFor();
 assert.equal(await dialog.locator('.vf-history-evaluator').count(),4);
 assert.equal(errors.length,0,errors.join('\n'));
 await c.close();
 console.log('PASS: cartões reais de Brix, caixas e contentores, busca por avaliador, 4 dimensões, offline, sem IDs, sem erros JS.');
}finally{await browser.close();server.close();}
