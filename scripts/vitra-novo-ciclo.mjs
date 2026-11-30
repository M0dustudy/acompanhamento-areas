// VITRA: abrir um novo ciclo somente com poda confirmada e ciclo anterior encerrado.
// Prévia (não grava): node scripts/vitra-novo-ciclo.mjs 208A 15/01/2027
// Gravar após conferência: acrescente --apply; opcional --previsao DD/MM/AAAA.
// Novas titulações individuais: chave cicloId|DD/MM/AAAA; não reutilizar chaves legadas.
import {readFileSync,writeFileSync,renameSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {Script} from "node:vm";

function collection(html,name){
 const prefix="const "+name+"=",start=html.indexOf(prefix)+prefix.length;
 if(start<prefix.length)throw Error("Coleção ausente: "+name);
 const end=html.indexOf(";\n",start);
 return {start,end,data:JSON.parse(html.slice(start,end))};
}
function dateISO(value){
 const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value||"");
 if(!m)throw Error("Data completa obrigatória (DD/MM/AAAA).");
 const d=new Date(Date.UTC(+m[3],+m[2]-1,+m[1]));
 if(d.getUTCFullYear()!==+m[3]||d.getUTCMonth()!==+m[2]-1||d.getUTCDate()!==+m[1])throw Error("Data inválida: "+value);
 return m[3]+"-"+m[2]+"-"+m[1];
}
export function planCycle(html,code,poda,previsao=""){
 const c=collection(html,"A"),g=collection(html,"groups"),t=collection(html,"titulacaoRuas");
 const old=c.data[code],iso=dateISO(poda);
 if(!old||!/^(\d{3}[AB])$/.test(code)||!old.cycleId||!Array.isArray(old.cycleHistory))throw Error("Área ou estrutura de ciclo inválida.");
 if(!g.data.fim.includes(code)||Object.entries(g.data).some(([k,v])=>k!=="fim"&&v.includes(code)))throw Error("Finalize o ciclo anterior antes de abrir outro.");
 if(old.cyclePoda&&dateISO(old.cyclePoda)>=iso)throw Error("A nova poda precisa ser posterior à anterior.");
 if(previsao&&dateISO(previsao)<iso)throw Error("Previsão anterior à poda.");
 const id=code+"-"+iso,history=old.cycleHistory;
 if([old.cycleId,...history.map(x=>x.id)].includes(id)||[old.cyclePoda,...history.map(x=>x.data.cyclePoda)].includes(poda))throw Error("Ciclo já existente.");
 const {cycleHistory,...snapshot}=old,rows={};
 const prefix=(old.cycleId.includes("-LEGADO-")?code:old.cycleId)+"|";
 for(const [key,value] of Object.entries(t.data)){
  if(!key.startsWith(prefix))continue;
  const label=key.slice(prefix.length);
  if(Object.hasOwn(rows,label))throw Error("Medição duplicada: "+key);
  rows[label]=value;delete t.data[key];
 }
 // Snapshot integral, inclusive PDFs e datas originais. Nenhum dado do ciclo anterior é reaproveitado.
 const archive={id:old.cycleId,status:"fim",data:snapshot,rows};
 const next={v:old.v,f:previsao,c:[],t:[],r:[],cycleId:id,cyclePoda:poda,cyclePodaSource:"Poda confirmada",cycleHistory:[...history,archive]};
 if(previsao)next.originalHarvestDate=previsao;
 c.data[code]=next;
 g.data.fim=g.data.fim.filter(x=>x!==code);g.data.acomp.push(code);g.data.acomp.sort((a,b)=>a.localeCompare(b,"pt-BR",{numeric:true}));
 let result=html;
 for(const section of [c,g,t].sort((a,b)=>b.start-a.start))result=result.slice(0,section.start)+JSON.stringify(section.data)+result.slice(section.end);
 const check=collection(result,"A").data[code];
 if(JSON.stringify(check.cycleHistory.at(-1).data)!==JSON.stringify(snapshot)||JSON.stringify(check.cycleHistory.at(-1).rows)!==JSON.stringify(rows))throw Error("Histórico não preservado.");
 if(collection(result,"stockData").data.length!==collection(html,"stockData").data.length)throw Error("Estoque alterado.");
 for(const m of result.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1]);
 return {html:result,area:code,id,archive:archive.id,campo:snapshot.c?.length||0,titulacoes:snapshot.t?.length||0,recepcao:snapshot.r?.length||0,detalhes:Object.keys(rows).length};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [code,poda,...flags]=process.argv.slice(2);
 if(!code||!poda)throw Error("Uso: node scripts/vitra-novo-ciclo.mjs ÁREA DD/MM/AAAA [--previsao DD/MM/AAAA] [--apply]");
 const pi=flags.indexOf("--previsao"),prev=pi>=0?flags[pi+1]:"";
 if(pi>=0&&!prev)throw Error("Informe a previsão completa.");
 const path=fileURLToPath(new URL("../index.html",import.meta.url)),html=readFileSync(path,"utf8"),plan=planCycle(html,code,poda,prev);
 const {html:updated,...report}=plan;console.log(report);
 if(flags.includes("--apply")){
  // Não abrir novo ciclo com movimentações operacionais pendentes de publicação.
  const marker=Number(html.match(/const vitraAreaLastAppliedEvent=(\d+);/)?.[1]);
  if(!Number.isSafeInteger(marker))throw Error("Marcador de movimentações inválido.");
  const response=await fetch("https://avzdnzzohryokzyrxnap.supabase.co/functions/v1/vitra-areas?scope=publish",{headers:{accept:"application/json"},signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error("Não foi possível verificar movimentações pendentes.");
  const payload=await response.json();
  if(payload?.ok!==true||!Array.isArray(payload.events)||payload.events.some(e=>!Number.isSafeInteger(e.id)||e.id>marker))throw Error("Sincronize as movimentações antes de abrir o ciclo.");
  if(readFileSync(path,"utf8")!==html)throw Error("Arquivo mudou durante a conferência.");
  writeFileSync(path+".cycle.tmp",updated,"utf8");renameSync(path+".cycle.tmp",path);console.log("Novo ciclo aberto no arquivo local. Revisar, validar e publicar no GitHub.");
 }else console.log("Prévia: nenhuma alteração gravada.");
}
