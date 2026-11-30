#!/usr/bin/env node
/* VITRA — nova produção. Preparação local; jamais publica automaticamente.
   Antes de executar, confirmar nova produção e consolidar eventos administrativos do servidor no HTML.
   Uso: node tools/nova-producao.cjs index.html AREA ID_ANTERIOR EVENTO_CONSOLIDADO arquivo-novo.html
   O arquivo de saída deve ser distinto e inexistente. Conferir diff antes de publicar.
   Cadastrar somente avaliações novas, com datas completas (DD/MM/AAAA), inclusive chaves de titulação por rua ID_NOVO|DATA.
   Datas de poda não são exigidas; nunca reutilizar previsões, danos, PDFs, viagens, titulações ou feedbacks anteriores.
*/
"use strict";
function prepareNewProduction(html,code,expectedCycle,confirmedEventId){
 const read=name=>{const m=html.match(new RegExp("^const "+name+"=(.*);$","m"));if(!m)throw Error("Declaração ausente: "+name);return {line:m[0],value:JSON.parse(m[1])}};
 const a=read("A"),g=read("groups"),r=read("titulacaoRuas"),event=read("vitraAreaLastAppliedEvent");
 if(!Number.isSafeInteger(confirmedEventId)||confirmedEventId!==event.value)throw Error("Consolidar e conferir eventos administrativos no servidor antes de reabrir.");
 if(!/^\d{3}[AB]$/.test(code)||!a.value[code])throw Error("Área inexistente");
 const old=a.value[code], memberships=Object.keys(g.value).filter(k=>g.value[k].includes(code));
 if(memberships.length!==1||memberships[0]!=="fim")throw Error("Somente uma área comprovadamente finalizada pode iniciar outra produção.");
 if(typeof expectedCycle!=="string"||!expectedCycle||old.cycleId!==expectedCycle)throw Error("Identificador anterior divergente; operação não aplicada.");
 if(typeof old.v!=="string"||!old.v.trim())throw Error("Variedade não identificada.");
 const {cycleHistory=[],...previous}=old;
 if(!Array.isArray(cycleHistory)||cycleHistory.some(h=>!h.id||!h.data)||new Set(cycleHistory.map(h=>h.id)).size!==cycleHistory.length||cycleHistory.some(h=>h.id===old.cycleId))throw Error("Histórico inconsistente.");
 const prefix=(old.cycleId.includes("-LEGADO-")?code:old.cycleId)+"|";
 const archivedRows={};
 for(const [key,value] of Object.entries(r.value))if(key.startsWith(prefix)){archivedRows[key.slice(prefix.length)]=value;delete r.value[key]}
 const id=code+"-PROD-"+String(cycleHistory.length+2).padStart(3,"0");
 if(id===old.cycleId||cycleHistory.some(h=>h.id===id)||Object.keys(r.value).some(k=>k.startsWith(id+"|")))throw Error("Identificador de produção já utilizado.");
 a.value[code]={v:old.v,c:[],t:[],r:[],cycleId:id,cycleHistory:[...cycleHistory,{id:old.cycleId,data:previous,rows:archivedRows}]};
 g.value.fim=g.value.fim.filter(x=>x!==code);g.value.acomp.push(code);g.value.acomp.sort((x,y)=>x.localeCompare(y,"pt-BR",{numeric:true}));
 let out=html;
 for(const [name,entry] of [["A",a],["groups",g],["titulacaoRuas",r]])out=out.replace(entry.line,()=>`const ${name}=${JSON.stringify(entry.value)};`);
 return {html:out,id,archivedId:old.cycleId,rowsArchived:Object.keys(archivedRows).length};
}
if(require.main===module){
 const fs=require("node:fs");
 const [input,area,expected,event,output]=process.argv.slice(2);
 if(!input||!area||!expected||!/^\d+$/.test(event||"")||!output)throw Error("Informe entrada, área, ID anterior, evento consolidado e saída nova.");
 const result=prepareNewProduction(fs.readFileSync(input,"utf8"),area,expected,Number(event));
 fs.writeFileSync(output,result.html,{encoding:"utf8",flag:"wx"});
 console.log(JSON.stringify({id:result.id,archivedId:result.archivedId,rowsArchived:result.rowsArchived}));
}
module.exports={prepareNewProduction};
