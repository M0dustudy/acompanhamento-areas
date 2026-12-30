// Abre uma produção CONFIRMADA, sem reutilizar histórico. Uso: node scripts/vitra-open-cycle.mjs confirmacao.json
import fs from "node:fs";
import vm from "node:vm";
const config=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
const shouldApply=process.argv.includes("--apply");
const {area,variety,pruning,forecast,source,confirmed}=config;
const iso=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
if(confirmed!==true||!/^\d{3}[AB]$/.test(area)||!variety?.trim()||!iso(pruning)||!iso(forecast)||forecast<=pruning||!source?.trim())throw Error("Informe a nova produção confirmada em campo; uma previsão isolada não basta.");
const original=fs.readFileSync("index.html","utf8");
const gm=original.match(/const groups=(\{.*?\});/),am=original.match(/const A=(\{.*?\});\n\/\/ Data original de colheita/s),rm=original.match(/const titulacaoRuas=(\{.*?\});/s),mm=original.match(/const vitraAreaLastAppliedEvent=(\d+);/);
if(!gm||!am||!rm||!mm)throw Error("Estrutura oficial não reconhecida.");
const groups=JSON.parse(gm[1]),areas=JSON.parse(am[1]),rows=JSON.parse(rm[1]),marker=Number(mm[1]),old=areas[area];
if(!old||!old.cycleId||!(groups.fim.includes(area)||groups.formacao?.includes(area)))throw Error("Somente produção encerrada ou formação pode retornar ao acompanhamento.");
const response=await fetch("https://avzdnzzohryokzyrxnap.supabase.co/functions/v1/vitra-areas?scope=publish",{signal:AbortSignal.timeout(20000)});
if(!response.ok)throw Error("Não foi possível conferir a sincronização.");
const payload=await response.json();
if(payload.ok!==true||payload.cycle_scoped!==true||!Array.isArray(payload.events)||Math.max(0,...payload.events.map(e=>e.id))!==marker)throw Error("Sincronize os eventos antes de abrir uma produção.");
const id=area+"-"+pruning,history=old.cycleHistory||[];
if([old.cycleId,...history.map(x=>x.id)].includes(id))throw Error("Ciclo existente: não duplicar.");
const ptToIso=value=>{const m=String(value||"").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?m[3]+"-"+m[2]+"-"+m[1]:""};
const anterior=ptToIso(old.cyclePoda);
if(iso(anterior)&&pruning<=anterior)throw Error("A nova poda confirmada precisa ser posterior à do ciclo anterior.");
const fimAnterior=ptToIso(old.finalizedDate||old.harvestClosureDate||old.areaFinalizationDate);
if(!old.formationStatus&&iso(fimAnterior)&&pruning<=fimAnterior)throw Error("Nova poda antecede o encerramento da produção anterior.");

const br=x=>x.slice(8)+"/"+x.slice(5,7)+"/"+x.slice(0,4);
const snapshot=structuredClone(old);delete snapshot.cycleHistory;
const prefix=(old.cycleId.includes("-LEGADO-")?area:old.cycleId)+"|";
const archivedRows=Object.fromEntries(Object.entries(rows).filter(([k])=>k.startsWith(prefix)).map(([k,v])=>[k.slice(prefix.length),v]));
for(const key of Object.keys(rows)){if(key.startsWith(prefix))delete rows[key]}
const allEvents=payload.events.filter(e=>e.area===area&&e.id>(old.cycleOpenedAfterEvent||0)&&e.id<=marker);
const newMovements=allEvents.map(e=>({id:e.id,action:e.action,date:br(e.effective_date),from_status:e.from_status,to_status:e.to_status,kind:e.action==="start"?"inicio":e.action==="finish"?"fim":e.action==="resume"?"retomada":e.from_status==="acomp"?"pausa_acomp":"pausa"}));
snapshot.vitraMovementEvents=[...(snapshot.vitraMovementEvents||[]),...newMovements.filter(e=>!(snapshot.vitraMovementEvents||[]).some(x=>x.id===e.id))];
areas[area]={v:variety.trim(),f:br(forecast),originalHarvestDate:br(forecast),cycleId:id,cyclePoda:br(pruning),cyclePodaSource:source,cycleOpenedAfterEvent:marker,cycleHistory:[...history,{id:old.cycleId,status:old.formationStatus?"formacao":"fim",data:snapshot,rows:archivedRows}],c:[],t:[],r:[]};
for(const key of Object.keys(groups))groups[key]=groups[key].filter(x=>x!==area);
groups.acomp.push(area);groups.acomp.sort((a,b)=>a.localeCompare(b,"pt-BR",{numeric:true}));
const out=original.replace(gm[1],JSON.stringify(groups)).replace(am[1],JSON.stringify(areas)).replace(rm[1],JSON.stringify(rows));
new vm.Script([...out.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]).find(x=>x.includes("const stockData=")));
if(shouldApply){
 if(fs.readFileSync("index.html","utf8")!==original)throw Error("Arquivo mudou durante a conferência.");
 const temp="index.html.cycle.tmp";fs.writeFileSync(temp,out);fs.renameSync(temp,"index.html");
}
console.log("Ciclo "+id+" validado; produção anterior e dados por rua preservados. "+(shouldApply?"Alteração gravada localmente. Revise e publique com verificação do GitHub.":"Prévia: nenhuma alteração gravada; use --apply somente após conferência."));
