/* VITRA — validação obrigatória antes de publicar. Node 20+.
   node scripts/vitra-auditoria.mjs [index.html]
   Verifica o cadastro e a geração de HTML; não substitui testes de navegador nem conferência dos PDFs. */
import {readFileSync} from "node:fs";
import {Script} from "node:vm";
const html=readFileSync(process.argv[2]||"index.html","utf8");
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]);
for(const s of scripts)if(s.trim())new Script(s);
const source=scripts.find(s=>s.includes("const stockData="));
if(!source)throw Error("Script principal ausente");
const panel={innerHTML:"",querySelector:()=>null,querySelectorAll:()=>[],classList:{toggle(){}}};
const doc={querySelector:()=>panel,querySelectorAll:()=>[],getElementById:()=>null};
const result=new Function("document","window","requestAnimationFrame",source+"\n"+audit.toString()+"\nreturn audit();")(doc,{},()=>{});
console.log(JSON.stringify(result,null,2));
function audit(){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 assert(campoPrazoCalendario("19/11/2026","07/12/2026")===21,"Calendário 21 dias");
 assert(campoPrazoCalendario("24/11/2026","07/12/2026")===14,"Calendário 14 dias");
 assert(campoPrazoCalendario("01/12/2026","07/12/2026")===7,"Calendário 07 dias");
 assert(campoPlano({c:[["21 dias"],["07 dias"]]}).slots[1].index===-14,"Lacuna de 14 dias");
 assert(campoPlano({c:[["21 dias"],["21 dias"]]}).extra.length===1,"Duplicidade visível de etapa");
 // Pré-limpeza: exige ocorrência positiva de defeito estrutural/removível, não mera estética.
 assert(vitraDanosLimpeza("Bagas duras, podridão, danos de mosca-da-fruta e toquinhos.").length===4,"Danos de limpeza confirmados");
 assert(vitraDanosLimpeza("Bagas miúdas, podres e rachadas.").length===2,"Enumeração de bagas com dano");
 assert(vitraDanosLimpeza("Sem podridão, mosca-da-fruta e bagas duras.").length===0,"Não sinalizar danos negados");
 assert(vitraDanosLimpeza("Suspeita de mosca-da-fruta. Bagas duras não observadas.").length===0,"Não sinalizar hipótese/ausência");
 assert(!vitraOrientacaoLimpeza("Desuniformidade de tamanho e cor em grande quantidade; cigarrinha, cicatrizes, cachos ralos e enganchados.").status,"Não sinalizar dano visual");
 assert(!vitraOrientacaoLimpeza("Cachos translúcidos em quantidade moderada.").status,"Translucidez isolada não é pré-limpeza");
 assert(vitraOrientacaoLimpeza("Cachos translúcidos em grande quantidade.").selection&&!vitraOrientacaoLimpeza("Cachos translúcidos em grande quantidade.").status,"Separar seleção por translucidez");
 assert(vitraOrientacaoLimpeza("Podridão em pequena quantidade.").status==="indicada","Remoção localizada de podridão");
 assert(vitraOrientacaoLimpeza("Podridão. Pré-limpeza dispensada.").conflict,"Preservar orientação registrada e divergência");
 assert(vitraOrientacaoLimpeza("Pré-limpeza necessária.").status==="necessária","Preservar orientação explícita");
 assert(campoFmt("Campesita 60% · Extra A 25% · Extra 15% · Potencial Geral de Exportação 70% (60% Campesita + 10% Extra A)").includes('class="vq-classification"'),"Campo visual unificado");
 assert(renderRecepcaoClassificacao("Extra A 50% · Extra 50%","").includes('class="vq-classification"'),"Recepção visual unificada");
 assert(renderQualityPercentages([{label:"Extra",value:"33,5%"}],"teste").includes("33,5%"),"Preservar percentual original");
 const allDamage="Podridão, cicatrizes, desuniformidade, danos de cigarrinha, cachos ralos, toquinhos.";
 const fieldDamage=renderDamagePanel(allDamage,null,null,"campo"),receptionDamage=renderDamagePanel(allDamage,null,null,"recepcao");
 assert(fieldDamage.includes('class="prob campodanos"')&&fieldDamage.includes(allDamage)&&fieldDamage.includes("Pré-limpeza recomendada"),"Danos integrais e alerta compacto de campo");
 assert(receptionDamage.includes(allDamage)&&!receptionDamage.includes("field-preclean-indication"),"Recepção descreve danos sem alerta de pré-colheita");
 assert(!fieldDamage.includes("vq-defect-tags")&&!fieldDamage.includes("Separar bagas afetadas"),"Não duplicar danos ou instruções");
 const total={areas:0,campo:0,titulacao:0,recepcao:0,estoque:0,externa:0,medicoesPorRua:0,pendencias:[]};
 const assigned=Object.values(groups).flat();
 assert(assigned.length===new Set(assigned).size,"Área duplicada nos blocos");
 assert(assigned.length===Object.keys(A).length&&assigned.every(k=>A[k]),"Área ausente ou sem bloco");
 assert(stockData.length===new Set(stockData.map(x=>x.id)).size,"ID de estoque duplicado");
 assert(stockData.length===new Set(stockData.map(x=>x.file)).size,"PDF de estoque duplicado");
 const renderOne=(code,status)=>{
  st=status;ar=code;
  const markup=renderAreaCard(code);
  assert(markup.includes('class="area-identity')&&markup.includes('class="area-information"'),code+" sem estrutura de cartão");
  assert(markup.indexOf('class="area-identity')<markup.indexOf('class="area-information"'),code+" ordem estrutural inválida");
  for(const cls of ["field-column","tit-column","reception-column"])assert(markup.includes(cls),code+" painel ausente: "+cls);
  const a=vitraCycleData(code),plan=campoPlano(a);
  assert(JSON.stringify(plan.slots.map(x=>x.stage))==="[21,14,7]",code+" etapas fora de ordem");
  const indices=[...plan.slots.filter(x=>x.index>=0),...plan.extra].map(x=>x.index);
  assert(indices.length===(a.c||[]).length&&new Set(indices).size===indices.length,code+" avaliação omitida ou duplicada");
  for(const slot of plan.slots){
   const count=markup.split('data-field-stage="'+slot.stage+'"').length-1;
   assert(count===(slot.index>=0?1:0),code+" etapa fictícia, omitida ou repetida: "+slot.stage);
   if(slot.index>=0)assert(markup.includes('data-field-stage="'+slot.stage+'" data-field-index="'+slot.index+'"'),code+" etapa vinculada ao índice incorreto");
  }
  assert(!/Aguardando substituição|Avaliação retirada para correção|Avaliação prevista para a semana correspondente/i.test(markup),code+" aviso de etapa ausente indevidamente exibido");

  assert(!/class="vitra-cycle-header"/.test(markup),code+" cabeçalho de ciclo não pode deslocar os painéis");
  return markup;
 };
 for(const [status,codes] of Object.entries(groups)){
  for(const code of codes){
   renderOne(code,status);total.areas++;
   const root=A[code],productions=[{data:root},...(root.cycleHistory||[])];
   for(const p of productions){
    const data=p.data;
    if(p.id){vitraCycleSelection[code]=p.id;renderOne(code,status)}
    const selection=areaSelection(code);
    for(const [kind,items] of [["c",data.c||[]],["t",titulacoesOrdenadas(data)],["r",recepcoesOrdenadas(data)]]){
     for(let i=0;i<items.length;i++){selection[kind]=i;renderOne(code,status);total[{c:"campo",t:"titulacao",r:"recepcao"}[kind]]++}
    }
    if(p.id)for(const [date,detail] of Object.entries(p.rows||{})){assert(data.t?.some(t=>t[0]===date),code+" titulação arquivada ausente: "+date);total.medicoesPorRua+=(detail.rows||[]).length}
    delete vitraCycleSelection[code];
   }
  }
 }
 for(const [key,detail] of Object.entries(titulacaoRuas)){
  const [id,date]=key.split("|"),area=A[id]||Object.values(A).find(a=>a.cycleId===id);
  assert(area?.t?.some(t=>t[0]===date),"Medição sem titulação: "+key);total.medicoesPorRua+=(detail.rows||[]).length;
 }
 for(const [g,rows] of stockGroups()){
  const x=rows[0];assert(/^\d{2}\/\d{2}\/\d{4}$/.test(x.date),"Data de estoque inválida: "+x.id);
  if(x.boxDetails)assert(x.boxDetails.length===x.boxes.length,"Caixas divergentes: "+x.id);
  else total.pendencias.push({id:x.id,file:x.file,date:x.date,tipo:"Detalhamento individual de caixas não cadastrado"});
  stockOpen=true;stockDetail=true;stockGroup=g;stockLot=x.lot;stockReport=x.id;stockSearch="";
  renderStock();assert(document.querySelector("#panel").innerHTML.includes("AVALIAÇÃO DE CAIXAS"),"Falha ao renderizar estoque "+x.id);total.estoque++;
 }
 assert(total.estoque===stockData.length,"Estoque não renderizado integralmente");
 // A busca deve respeitar o filtro e oferecer acesso a todos os resultados.
 const savedStock={filter:stockFilter,search:stockSearch,limit:stockVisibleLimit};
 try{
  for(const filter of ["all","own","external"]){
   stockFilter=filter;stockSearch="2026";stockVisibleLimit=12;
   const expected=stockFilteredGroups().flatMap(([,items])=>items);
   const result=stockSearchHtml();
   const matches=[...result.matchAll(/data-stock-id="([^"]+)"/g)].map(m=>m[1]);
   assert(JSON.stringify(matches)===JSON.stringify(expected.slice(0,12).map(x=>esc(x.id))),"Busca diverge do filtro "+filter);
   assert(result.includes("Ver mais avaliações") === (expected.length>12),"Paginação da busca "+filter);
   stockVisibleLimit=24;
   assert((stockSearchHtml().match(/data-stock-id=/g)||[]).length===Math.min(24,expected.length),"Busca não amplia resultados "+filter);
  }
 }finally{stockFilter=savedStock.filter;stockSearch=savedStock.search;stockVisibleLimit=savedStock.limit;}

 renderExternalReception();assert(document.querySelector("#panel").innerHTML.includes("RECEPÇÃO DE PRODUTORES EXTERNOS"),"Falha de recepção externa");total.externa=externalReceptionData.length;
 assert(renderRecepcaoClassificacao("Extra 100%","vermelho café | alo aberto 15,1 Brix").includes("Vermelho café (alo aberto)"),"Regressão de Brix histórico");
 assert(vitraRecepcaoData("4ª viagem · 13/10",{cycleId:"A-LEGADO-2026"})==="4ª viagem · 13/10/2026","Regressão de data histórica");
 return total;
}
