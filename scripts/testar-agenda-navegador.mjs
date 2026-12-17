import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFileSync,existsSync,statSync} from "node:fs";
import {resolve,extname} from "node:path";
import {chromium} from "playwright-core";
const root=process.cwd(),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".webmanifest":"application/manifest+json"};
const server=createServer((req,res)=>{
 try{const p=decodeURIComponent(new URL(req.url,"http://localhost").pathname),f=resolve(root,"."+(p==="/"?"/index.html":p));if(!f.startsWith(root+"/")||!existsSync(f)||!statSync(f).isFile()){res.writeHead(404);return res.end();}res.writeHead(200,{"Content-Type":types[extname(f)]||"application/octet-stream","Cache-Control":"no-store"});res.end(readFileSync(f));}catch{res.writeHead(500);res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port;
const chrome=[process.env.CHROME_BIN,"/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium"].find(p=>p&&existsSync(p));
const browser=await chromium.launch({headless:true,executablePath:chrome,args:["--no-sandbox","--disable-dev-shm-usage"]});
const plus=(s,n)=>{const d=new Date(s+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
// Exclusivamente dados fictícios: nunca publicar as previsões privadas em testes ou logs.
const base="2026-12-14",id="fixture";
const cycles=[[7,3],[14,1],[21,4],[28,2]].flatMap(([n,num],g)=>Array.from({length:num},(_,i)=>{
 const h=plus(base,n),area=String(900+g*10+i)+"A",pruning_date=plus(h,-112);
 return {id:id+":"+area+":"+pruning_date,calendar_id:id,area,variety:i%2?"Vitória":"Arra 15",source_label:"TESTE",pruning_date,harvest_date:h,cycle_days:112,source_page:1,source_row:g+1};
}));
const calendar={id,source_file:"CALENDARIO FICTICIO.pdf",published_on:base,first_week:base,last_harvest:plus(base,28),row_count:4,area_count:cycles.length};
const session={access_token:"fixture-token",refresh_token:"fixture-refresh",expires_at:9999999999};
async function setup(role,view,edit){
 const ctx=await browser.newContext({viewport:{width:412,height:900},serviceWorkers:"block",permissions:["clipboard-read","clipboard-write"]});
 const profile={id:"fixture",username:"teste",display_name:"Teste",role,enabled:true,module_access:{agenda:view,field:true,harvest:true,paused:true,finished:true,reception:true,stock:true,titulation:true,labels:false},action_access:{agenda_complete:edit}};
 let week=base,checks=new Map(),requests=0;
 const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"POST,OPTIONS"};
 await ctx.route("https://**.supabase.co/**",async route=>{
  const req=route.request(),send=(body,status=200)=>route.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(body)});
  if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
  const b=req.postDataJSON()||{},url=req.url(),action=b.action;
  if(url.includes("/vitra-access"))return send(action==="me"?{ok:true,profile}:action==="login"?{ok:true,profile,session}:{ok:true,users:[],logs:[],action_catalog:[]});
  if(url.includes("/vitra-areas"))return send({ok:true,events:[],can_change:false});
  if(url.includes("/vitra-agenda")){
   requests++;
   if(profile.role!=="master"&&profile.module_access.agenda!==true)return send({ok:false,message:"Acesso negado"},403);
   const canEdit=profile.role==="master"||profile.action_access.agenda_complete===true;
   if(action==="list")return send({ok:true,calendar,cycles,checks:[...checks.values()],current_week:week,can_edit:canEdit});
   if(action==="set"&&canEdit){const check={cycle_id:b.cycle_id,stage:b.stage,completed:b.completed,actor_name:"Teste",changed_at:"2026-12-17T09:00:00Z"};checks.set(b.cycle_id+":"+b.stage,check);return send({ok:true,check});}
   return send({ok:false,message:"Sem permissão"},403);
  }
  return send({ok:true});
 });
 const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(origin);await page.locator("#va-user").fill("teste");await page.locator("#va-password").fill("senha-de-teste");await page.locator("#va-submit").click();
 await page.waitForFunction(()=>window.VITRA_MODULE_ALLOWED&&!document.documentElement.classList.contains("va-locked"));
 return {ctx,page,profile,errors,setWeek:w=>week=w,requests:()=>requests};
}
try{
 const m=await setup("master",false,false),page=m.page;
 await page.locator(".vag-kpi").click();await page.locator(".vag-row").first().waitFor();
 assert.equal(await page.locator(".vag-row").count(),8);
 for(const [stage,n] of [[21,4],[14,1],[7,3]])assert.equal(await page.locator(".vag-stage-"+stage+" .vag-row").count(),n);
 for(const width of [320,360,412,768,1024,1366,1920]){
  await page.setViewportSize({width,height:1000});
  const layout=await page.locator(".vag-module").evaluate(root=>{const box=root.getBoundingClientRect(),bad=[];for(const x of root.querySelectorAll(".vag-row,.vag-stage,.vag-week,.vag-summary,.vag-identity,.vag-date,button,select")){if(!x.getClientRects().length)continue;const b=x.getBoundingClientRect();if(b.left<box.left-2||b.right>box.right+2||x.scrollWidth>x.clientWidth+3)bad.push(x.className||x.tagName);}return {bad,viewport:document.documentElement.scrollWidth<=innerWidth+2}});
  assert.deepEqual(layout.bad,[],"Overflow agenda "+width);assert(layout.viewport,"Overflow viewport "+width);
  if(width===360||width===1366){const jpg=await page.locator(".vag-module").screenshot({type:"jpeg",quality:35});console.log("AGENDA_VISUAL_"+width+" "+jpg.toString("base64"));}
 }
 await page.setViewportSize({width:412,height:900});
 await page.locator(".vag-stage-21 input").first().check();await page.locator(".vag-state-done").waitFor();
 await page.locator(".vag-next").click();assert.equal(await page.locator(".vag-row").count(),7);assert.equal(await page.locator(".vag-module input:disabled").count(),7);
 for(const [stage,n] of [[21,2],[14,4],[7,1]])assert.equal(await page.locator(".vag-stage-"+stage+" .vag-row").count(),n);
 await page.locator(".vag-prev").click();assert(await page.locator(".vag-stage-21 input").first().isChecked());
 await page.locator(".vag-copy").click();await page.getByText("Programação copiada.",{exact:true}).waitFor();const copied=await page.evaluate(()=>navigator.clipboard.readText());assert(copied.includes("920A  |  Arra 15\n921A  |  Vitória"));
 await page.locator(".vag-stage-21 input").first().uncheck();await page.waitForFunction(()=>document.querySelectorAll(".vag-state-done").length===0);
 m.setWeek("2026-12-21");await page.locator(".vag-refresh").click();await page.waitForFunction(()=>document.querySelector("#vag-week").value==="2026-12-21");assert.equal(await page.locator(".vag-row").count(),7);
 await page.locator(".vag-back").click();assert.equal(await page.locator(".vag-module").count(),0);
 assert.deepEqual(m.errors,[]);await m.ctx.close();
 for(const [view,edit] of [[false,false],[true,false],[true,true]]){
  const m=await setup("member",view,edit),p=m.page;assert.equal(await p.locator(".vag-kpi").count(),view?1:0);
  if(view){
   await p.locator(".vag-kpi").click();await p.locator(".vag-row").first().waitFor();
   assert.equal(await p.locator(".vag-module input:enabled").count(),edit?8:0);
   if(edit){await p.locator(".vag-stage-21 input").first().check();await p.locator(".vag-state-done").waitFor();}
   m.profile.module_access.agenda=false;await p.locator(".vag-refresh").click();await p.locator(".vag-errorbox").waitFor();assert.equal(await p.locator(".vag-row").count(),0);
   await p.evaluate(()=>window.dispatchEvent(new Event("focus")));await p.waitForFunction(()=>!document.querySelector(".vag-kpi"));
  }else assert.equal(m.requests(),0);
  assert.deepEqual(m.errors,[]);await m.ctx.close();
 }
 console.log("PASSOU: agenda responsiva em 7 larguras, acesso negado por padrão, leitura delegada, conclusão e reabertura, permissão revogada, semana seguinte e cópia vertical.");
}finally{await browser.close();server.close();}
