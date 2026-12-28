import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright-core';
const root=process.cwd();
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer((req,res)=>{try{const p=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+'/')||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p));}catch{res.writeHead(500);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(p=>p&&existsSync(p));const browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});
const profile={username:'carlos.chagas',display_name:'Carlos',role:'master',enabled:true,module_access:{},action_access:{}};
async function setup(p,width=390,touch=true,sw='block'){
 const c=await browser.newContext({viewport:{width,height:844},hasTouch:touch,acceptDownloads:true,serviceWorkers:sw,permissions:['clipboard-read','clipboard-write']});
 await c.route('https://**.supabase.co/**',async route=>{const req=route.request(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST,OPTIONS'};if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});let a;try{a=req.postDataJSON()?.action}catch{}if(req.url().includes('/vitra-etiquetas')){const rows=a==='history'?[{id:'12345678-1234-1234-1234-123456789abc',client:'caco',variety:'vitoria',label_kind:'caixa',created_at:'2026-12-28T12:00:00Z',review_status:'pendente'}]:[];return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({ok:true,rows})});}const body=a==='login'?{ok:true,profile:p,session:{access_token:'test-token',refresh_token:'test-refresh',expires_at:Math.floor(Date.now()/1000)+3600}}:(a==='me'||a==='reports_permission')?{ok:true,profile:p}:{ok:true,events:[]};await route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(body)});});
 const page=await c.newPage();await page.goto(origin);await page.locator('#va-user').fill(p.username);await page.locator('#va-password').fill('teste');await page.locator('#va-submit').click();await page.waitForFunction(()=>!document.documentElement.classList.contains('va-locked'));return {c,page};
}

try {
 const {c,page}=await setup(profile,1366,false);
 for(const [width,height] of [[1024,600],[1366,620],[1366,768],[1920,1080],[844,350],[800,320],[390,844]]){
  await page.setViewportSize({width,height});
  await page.waitForTimeout(150);
  const x=await page.evaluate(()=>{const shell=document.querySelector(".vitra-shell"),tiles=[...document.querySelectorAll("#vitraKpis>.vitra-kpi")].filter(e=>e.getClientRects().length);return {bg:getComputedStyle(shell).backgroundImage,scroll:document.documentElement.scrollWidth,fullHeight:document.documentElement.scrollHeight,metricRows:new Set(tiles.filter(e=>e.querySelector(".kpi-total")).map(e=>Math.round(e.getBoundingClientRect().top))).size, toolsBottom:Math.max(...tiles.filter(e=>!e.querySelector(".kpi-total")).map(e=>e.getBoundingClientRect().bottom)),tool:tiles.filter(e=>!e.querySelector(".kpi-total")).map(e=>({name:e.dataset.section,height:e.getBoundingClientRect().height,width:e.getBoundingClientRect().width,overflow:e.scrollWidth>e.clientWidth+2}))}});
  assert(x.bg.includes("radial-gradient")&&x.bg.includes("repeating-linear-gradient"));assert(x.scroll<=width+2);assert.equal(x.metricRows,width>=600?2:3);if(width>=600)assert(x.toolsBottom<=height,"Atalhos devem caber na altura útil testada");if(width<901&&width>=600)assert(x.fullHeight<=height+2,"Paisagem sem rolagem que corte o cabeçalho: "+JSON.stringify(x));assert.equal(x.tool.length,3);assert(x.tool.every(t=>!t.overflow&&Math.abs(t.height-x.tool[0].height)<2));
  console.log(width,x.tool);if(process.env.VF_SCREENSHOTS)await page.screenshot({path:"estacao-home-"+width+"-"+height+".png"}); await page.locator(".vf-report-kpi").click(); await page.locator(".vf-dialog").waitFor(); assert(await page.locator(".vf-dialog").evaluate(e=>{const r=e.getBoundingClientRect();return r.width===innerWidth&&Math.abs(r.height-innerHeight)<2&&r.top===0&&r.left===0})); if(process.env.VF_SCREENSHOTS)await page.screenshot({path:"estacao-reports-"+width+"-"+height+".png"}); await page.locator(".vf-dialog [data-act=back]").click(); await page.evaluate(()=>scrollTo(0,0));
 }
 await c.close();
}finally{await browser.close();server.close()}
