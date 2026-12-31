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
 // A cor do Brix não depende da data de colheita; sem predominância, só quando todas as condições concordam.
 const high="Negra: Brix 17,80 · Acidez 0,564|Vermelha: Brix 16,40 · Acidez 0,634";
 const checkBrix=(variedade,resumo,obs,expected,msg,campo)=>assert(vitraClassificarBrix(variedade,resumo,obs,campo).cls===expected,msg);
 checkBrix("BRS Vitória",high,"Quantidade mediana de cachos com desuniformidade na coloração.","brix-cor-alto","304B: ambas as colorações ≥16 sem predominância explícita");
 checkBrix("BRS Vitória","Negra: Brix 18|Vermelha: Brix 15,99","","brix-sem","Sem predominância e valores separados pelo limite: neutro");
 checkBrix("BRS Vitória","Negra: Brix 15,99|Vermelha: Brix 15,20","","brix-cor-baixo","Ambas abaixo de 16: rosa");
 checkBrix("BRS Vitória","Negra: Brix 16|Vermelha: Brix 16","","brix-cor-alto","Limite 16 inclusivo");
 checkBrix("BRS Vitória","Negra: Brix 18|Vermelha: Brix 15|Predominância: cachos vermelhos.","","brix-cor-baixo","Predominância explícita supera a outra coloração");
 checkBrix("BRS Vitória","Negra: Brix 16|Vermelha: Brix 15","Predominância de cachos negros.","brix-cor-alto","Predominância registrada na fonte");
 checkBrix("Arra 15","Madura: Brix 19|Verde: Brix 14,99|Predominância: cachos verdes.","","brix-branca-baixo","Branca: predominante abaixo de 15 sem usar a média madura");
 checkBrix("Arra 15","Madura: Brix 15|Verde: Brix 15","","brix-branca-alto","Branca: limite 15 inclusivo em todas as condições");
 checkBrix("Sugar Crisp","Âmbar: Brix 15,10|Verde: Brix 14|Predominância: âmbar.","","brix-branca-alto","Reconhecer âmbar, sem trocar pela condição verde");
 checkBrix("Arra 15","Madura: Brix 19|Predominância: verde.","","brix-sem","Não substituir medição predominante ausente");
 checkBrix("BRS Vitória","Negra: Brix 18","","brix-sem","Uma condição sem predominância não representa todas");
 checkBrix("BRS Vitória","Negra: Brix 18|Vermelha: Brix 17|Ruas em colheita: Brix 14","","brix-sem","Não ignorar Brix de grupo desconhecido para aprovar");
 checkBrix("BRS Vitória","Negra: Brix 17|Negra: Brix 15|Vermelha: Brix 18","","brix-sem","Não classificar medidas conflitantes");
 checkBrix("Variedade desconhecida",high,"","brix-sem","Não presumir referência de variedade");
 checkBrix("BRS Vitória","","","brix-cor-baixo","Cobertura de campo usa o limite da variedade",[[1,"", "16"],[2,"","15,99"]]);
 assert(atrasoParaStatus({originalHarvestDate:"21/12/2026"},"acomp",new Date(2026,11,22))?.dias===1,"Atraso de um dia independente da classe de Brix");
 assert(!atrasoParaStatus({originalHarvestDate:"21/12/2026"},"acomp",new Date(2026,11,21)),"Sem atraso no próprio dia previsto");
 for(const code of Object.keys(A)){
  const q=areaBrixPreview(code),ultima=titulacoesOrdenadas(A[code]).find(x=>dataTitulacao(x[0])>=0);
  assert(q.data===ultima?.[0],code+" indicador deve usar a última titulação do ciclo ativo");
  assert(["brix-sem","brix-branca-baixo","brix-branca-alto","brix-cor-baixo","brix-cor-alto"].includes(q.cls),code+" classe de Brix inválida");
  if(!ultima)assert(q.cls==="brix-sem",code+" sem titulação não pode receber cor");
 }

 assert(campoPrazoCalendario("19/11/2026","07/12/2026")===21,"Calendário 21 dias");
 assert(campoPrazoCalendario("24/11/2026","07/12/2026")===14,"Calendário 14 dias");
 assert(campoPrazoCalendario("01/12/2026","07/12/2026")===7,"Calendário 07 dias");
 assert(campoPlano({c:[["21 dias"],["07 dias"]]}).slots[1].index===-14,"Lacuna de 14 dias");
 assert(campoPlano({c:[["21 dias"],["21 dias"]]}).extra.length===1,"Duplicidade visível de etapa");
 const revisit={originalHarvestDate:"07/12/2026",f:"28/12/2026",c:[["07 dias · 04/12/2026"],["07 dias · 09/12/2026"],["14 dias · 16/12/2026"]]};
 const rp=campoPlano(revisit);
 assert(rp.slots[0].index===-21&&rp.slots[1].index===-14&&rp.slots[2].index===0,"Primeira avaliação real de 07 dias sem etapas fictícias");
 assert(rp.extra.length===2&&rp.extra.every(x=>x.reavaliacao),"Após 07 dias, reavaliação mesmo com nova previsão");
 assert(campoTabs("TESTE",revisit,2).includes("Reavaliação · 09/12/2026")&&campoTabs("TESTE",revisit,2).includes("Reavaliação · 16/12/2026"),"Rótulo e data da reavaliação");
 const reevalMarkup=campoTabs("TESTE",revisit,2);
 assert(reevalMarkup.indexOf('data-field-reevaluation="2"')<reevalMarkup.indexOf('data-field-reevaluation="1"'),"Reavaliação mais recente deve aparecer primeiro");
 assert(reevalMarkup.includes('field-reevaluation-tabs')&&reevalMarkup.includes('>16/12/26</button>'),"Data compacta e grupo responsivo de reavaliações");
 assert(campoPlano({originalHarvestDate:"07/12/2026",c:[["Reavaliação · 24/11/2026"]]}).extra[0].reavaliacao,"Reavaliação explícita preservada");
 assert(campoPlano({originalHarvestDate:"07/12/2026",c:[["07 dias · 09/12/2026"]]}).extra[0].reavaliacao,"Primeira avaliação após janela original de 07 dias");
 assert(campoPlano({originalHarvestDate:"07/12/2026",c:[["07 dias · 01/12/2026"],["07 dias · 04/12/2026"]]}).extra[0].reavaliacao,"Nova avaliação após etapa de 07 dias na mesma semana");

 // Pré-limpeza: quantidade de cachos afetados, não gravidade do defeito.
 for(const damage of ["Podridão","Bagas duras","Bagas rachadas","Mosca-da-fruta","Glomerela","Glomerella"]){
  for(const quantity of ["em grande quantidade","em quantidade elevada","em quantidade moderada"])assert(vitraOrientacaoLimpeza(damage+" "+quantity+".").status==="necessária",damage+" "+quantity);
  for(const quantity of ["em pequena quantidade","em quantidade mínima","em menor quantidade","", "em quantidade representativa"])assert(!vitraOrientacaoLimpeza(damage+" "+quantity+".").status,"Não ativar sem quantidade suficiente: "+damage+" "+quantity);
 }
 assert(vitraDanosLimpeza("Bagas duras, podridão, danos de mosca-da-fruta e toquinhos em grande quantidade.").length===3,"Somente danos elegíveis da enumeração");
 assert(vitraDanosLimpeza("Bagas miúdas, podres e rachadas em quantidade moderada.").length===2,"Enumeração de bagas com dano elegível");
 assert(vitraDanosLimpeza("Sem podridão, mosca-da-fruta e bagas duras em grande quantidade.").length===0,"Não sinalizar danos negados");
 assert(vitraDanosLimpeza("Suspeita de mosca-da-fruta em grande quantidade. Bagas duras não observadas.").length===0,"Não sinalizar hipótese/ausência");
 assert(!vitraOrientacaoLimpeza("Desuniformidade de tamanho e cor em grande quantidade; cigarrinha, cicatrizes, cachos ralos e enganchados.").status,"Não sinalizar dano visual ou cachos enganchados sem quantidade");
 for(const damage of ["Toquinhos","Bagas mocadas","Bagas rompidas","Bagas aguadas","Cigarrinha","Cicatrizes","Cachos ralos"]){assert(!vitraOrientacaoLimpeza(damage+" em grande quantidade.").status,"Não acionar por dano fora da regra: "+damage);}
 assert(vitraDanosColheita("Cachos ralos, compactos e enganchados em grande quantidade.").length===2&&!vitraDanosLimpeza("Cachos ralos, compactos e enganchados em grande quantidade.").length,"Reconhecer compactos e enganchados somente como dificuldade da colheita");
 assert(vitraDanosColheita("Cachos enganchados e compactos em quantidade moderada, podendo dificultar a colheita.").length===2&&!vitraDanosLimpeza("Cachos enganchados e compactos em quantidade moderada, podendo dificultar a colheita.").length,"Impacto registrado sem pré-limpeza");
 for(const damage of ["Cachos enganchados","Cachos compactos","Cachos enganchados e compactos"]){
   for(const qty of ["grande quantidade","quantidade moderada"]){
     const txt=damage+" em "+qty+". Pré-limpeza necessária.";
     const o=vitraOrientacaoLimpeza(txt);
     assert(o.status==="não necessária"&&o.defects.length&&!o.cleaningDefects.length,"Estrutura do cacho não exige pré-limpeza: "+txt);
     const out=renderDamagePanel(txt);
     assert(out.includes("Problemas que dificultam a colheita")&&out.includes("Pré-limpeza não necessária")&&!out.includes("Pré-limpeza necessária"),"Orientação atual sem aviso contraditório");
   }
 }
 assert(vitraOrientacaoLimpeza("Cachos enganchados e compactos em grande quantidade; podridão em quantidade moderada.").status==="necessária","Dano de pré-limpeza concomitante mantém indicação");
 assert(vitraOrientacaoLimpeza("Cachos compactos e enganchados em grande quantidade; bagas rachadas em quantidade moderada.").status==="necessária","Bagas rachadas elegíveis mesmo com dano estrutural");
 assert(vitraPruningFacts({cyclePoda:"24/08/2026"},new Date("2026-12-30T14:00:00Z")).age===128,"Idade da 104A em 30/12");
 assert(vitraPruningFacts({cyclePoda:"24/08/2026"},new Date("2026-12-31T01:59:59Z")).age===128,"Virada do dia considera horário da Bahia");
 assert(vitraPruningFacts({cyclePoda:"24/08/2026"},new Date("2026-12-31T03:00:00Z")).age===129,"Idade aumenta na meia-noite local");
 assert(vitraPruningFacts({cyclePoda:"31/02/2026"})===null,"Não exibir poda impossível");
 assert(vitraPruningFacts({formationStatus:true,formationSourcePruning:"28/09/2026"},new Date("2026-12-30T14:00:00Z")).age===93,"Poda de formação 205A");
 assert(vitraFormationCard("205A",A["205A"]).includes("28/09/2026")&&vitraFormationCard("205A",A["205A"]).includes("data:image/webp;base64,")&&vitraFormationCard("205A",A["205A"]).includes("Sem previsão"),"Formação com poda real, foto offline ilustrativa e sem previsão");
 assert(vitraIsTimpson("Timpson")&&vitraIsTimpson(" TIMPSON™ ")&&!vitraIsTimpson("Thompson"),"Foto reutilizada por variedade, não por válvula, sem confundir cultivares");
 assert(vitraVarietyPng("Scarlota")==="imagens/variedades/png/scarlotta.png"&&vitraVarietyPng("Scarlotta Seedless®")==="imagens/variedades/png/scarlotta.png"&&vitraVarietyInline("Scarlota").startsWith("data:image/webp;base64,"),"Scarlotta com imagem offline por variedade");
 assert(vitraVarietyPng("Arra 36")==="imagens/variedades/png/arra-cherry.png"&&vitraVarietyPng("Ísis")==="imagens/variedades/png/brs-isis.png","Aliases do calendário reutilizam imagens");
 assert(vitraVarietyPng("Timpson")==="imagens/variedades/png/timpson.png"&&vitraVarietyInline("Timpson").startsWith("data:image/webp;base64,"),"PNG Timpson com miniatura offline");
 assert(titulacaoRuas["105A-2026-09-21|30/12/2026"].rows.length===10&&A["105A"].t.filter(t=>t[0]==="30/12/2026").length===1&&!A["209B"].t.some(t=>t[0]==="30/12/2026")&&!A["309B"].t.some(t=>t[0]==="30/12/2026"),"Titulação externa por imagem sem duplicar publicações na nuvem");
 // Simular três áreas em formação apenas na auditoria; produção mantém apenas os dados reais.
 const oldFormation=groups.formacao.slice(),oldSt=st,oldAr=ar,oldTab=vitraAcompTab,oldSearch=areaSearch;
 try{
   A["990A"]={...A["205A"],v:"Scarlota",fieldPdf:""};A["990B"]={...A["205A"],fieldPdf:""};
   groups.formacao.push("990A","990B");st="acomp";ar="990A";vitraAcompTab="formation";areaSearch="";render();
   const result=document.querySelector("#panel").innerHTML;
   assert(result.includes("3 áreas")&&result.includes('data-preview-area="205A"')&&result.includes('data-preview-area="990A" aria-pressed="true"')&&result.includes('data-preview-area="990B"')&&result.includes('id="area-990A"')&&!result.includes('id="area-990B"'),"Formação múltipla: um seletor por válvula, apenas cartão selecionado; sem dados fictícios persistidos");
 }finally{groups.formacao.splice(0,groups.formacao.length,...oldFormation);delete A["990A"];delete A["990B"];st=oldSt;ar=oldAr;vitraAcompTab=oldTab;areaSearch=oldSearch;}
 const actual111=renderDamagePanel("Cachos enganchados e compactos em grande quantidade; cachos ralos em quantidade moderada; glomerela e desuniformidade de coloração em quantidade mínima. Pré-limpeza necessária.");
 assert(actual111.includes("Cachos enganchados e cachos compactos")&&actual111.includes("Pré-limpeza não necessária")&&!actual111.includes("Pré-limpeza necessária"),"Caso real 111B, 14 dias: impacto preservado e pré-limpeza dispensada");
 assert(!vitraDanosLimpeza("Cachos enganchados e compactos em quantidade mínima.").length,"Não acionar por quantidade mínima");
 assert(!vitraOrientacaoLimpeza("Cicatrizes em grande quantidade; mosca-da-fruta em quantidade mínima.").status,"Quantidade não transborda entre grupos");
 assert(!vitraOrientacaoLimpeza("Cicatrizes em grande quantidade e podridão em pequena quantidade.").status,"Separar quantidades por conjunção");
 assert(!vitraOrientacaoLimpeza("Cicatrizes em quantidade moderada, presença de bagas mocadas e podridão em pequena quantidade.").status,"Separar quantidades por vírgula");
 assert(vitraOrientacaoLimpeza("Foi observada uma quantidade moderada de cachos com danos por glomerela.").status==="necessária","Quantidade antes da ocorrência");
 assert(!vitraOrientacaoLimpeza("Os percentuais podem variar devido à podridão em grande quantidade.").status,"Observação de impacto não é contagem observada");
 assert(!vitraOrientacaoLimpeza("Cachos translúcidos em quantidade moderada.").status,"Translucidez isolada não é pré-limpeza");
 assert(vitraOrientacaoLimpeza("Cachos translúcidos em grande quantidade.").selection&&!vitraOrientacaoLimpeza("Cachos translúcidos em grande quantidade.").status,"Separar seleção por translucidez");
 assert(vitraOrientacaoLimpeza("Podridão em quantidade moderada. Pré-limpeza dispensada.").conflict,"Critério atual prevalece; preservar divergência do laudo");
 assert(!vitraOrientacaoLimpeza("Pré-limpeza necessária.").status&&vitraOrientacaoLimpeza("Pré-limpeza necessária.").conflict,"Orientação antiga não autoriza alerta automático");
 const pDamage=vitraClassificarOcorrencias("Cigarrinha, podridão e bagas duras em grande quantidade; cachos enganchados em quantidade moderada, podendo dificultar a colheita; mosca-da-fruta em quantidade mínima. Os percentuais podem variar. Pré-limpeza necessária.");
 assert(pDamage.groups.grande[0]==="Cigarrinha, podridão e bagas duras"&&pDamage.groups.moderada[0]==="cachos enganchados"&&pDamage.groups.minima[0]==="mosca-da-fruta"&&pDamage.impacts.length===2,"Agrupamento explícito sem perder observações");
 assert(campoFmt("Campesita 60% · Extra A 25% · Extra 15% · Potencial Geral de Exportação 70% (60% Campesita + 10% Extra A)").includes('class="vq-classification"'),"Campo visual unificado");
 assert(renderRecepcaoClassificacao("Extra A 50% · Extra 50%","").includes('class="vq-classification"'),"Recepção visual unificada");
 assert(renderQualityPercentages([{label:"Extra",value:"33,5%"}],"teste").includes("33,5%"),"Preservar percentual original");
 const allDamage="Podridão, cicatrizes, desuniformidade, danos de cigarrinha, cachos ralos, toquinhos em quantidade moderada.";
 const fieldDamage=renderDamagePanel(allDamage,null,null,"campo"),receptionDamage=renderDamagePanel(allDamage,null,null,"recepcao");
 assert(fieldDamage.includes('class="prob campodanos"')&&fieldDamage.includes("Quantidade de cachos afetados por cada problema")&&/danos por cigarrinha/i.test(fieldDamage)&&["podridão","cicatrizes","desuniformidade","cachos ralos","toquinhos"].every(x=>fieldDamage.toLowerCase().includes(x))&&fieldDamage.includes("Pré-limpeza necessária"),"Danos integrais, quantidade e alerta compacto de campo");
 assert(!fieldDamage.includes('data-occurrence="grande"')&&!fieldDamage.includes('data-occurrence="minima"'),"Ocultar grupos vazios");
 assert(receptionDamage.includes(allDamage)&&!receptionDamage.includes("field-preclean-indication"),"Recepção descreve danos sem alerta de pré-colheita");
 assert(!fieldDamage.includes("vq-defect-tags")&&!fieldDamage.includes("Separar bagas afetadas"),"Não duplicar danos ou instruções");
 const presented=renderDamagePanel("Bagas duras em grande quantidade; mosca-da-fruta, cigarrinha, podridão, cicatrizes, cachos ralos e enganchados em quantidade moderada; lagartas e oídio em pequena quantidade. Presença de bagas mocadas e toquinhos. Os percentuais podem variar devido às bagas duras, mocadas, cigarrinha e mosca-da-fruta. Pré-limpeza necessária.");
 assert(!presented.includes("Outras ocorrências")&&!presented.includes("Presença de bagas mocadas e toquinhos")&&!presented.includes('data-occurrence="outra"'),"Não exibir grupo sem quantidade explícita");
 const operational=presented.split('class="field-harvest-impact"')[1].split("</section>")[0];
 const reasons=operational.split('class="field-harvest-reasons"')[1].split("</span>")[0];
 assert(/bagas duras/i.test(reasons)&&/podridão/i.test(reasons)&&/mosca-da-fruta/i.test(reasons)&&/cachos enganchados/i.test(reasons)&&!/mocadas|toquinhos|cigarrinha|lagartas|oídio/i.test(reasons),"Motivos operacionais restritos aos danos previstos");
 assert(operational.includes("Problemas que dificultam a colheita")&&!presented.includes("Observação do laudo")&&!presented.includes("Ritmo da colheita")&&!presented.includes("antes do contentor"),"Usar título do formulário e eliminar texto redundante");
 assert(operational.includes("Até a data da colheita, os percentuais de classificação podem variar devido aos danos observados.")&&!/cigarrinha|bagas mocadas|primeiros problemas/i.test(operational),"Observação padrão sem nova enumeração das causas");
 assert((operational.match(/bagas duras/gi)||[]).length===1&&(operational.match(/mosca-da-fruta/gi)||[]).length===1,"Cada motivo compartilhado aparece uma vez na síntese");
 assert(!presented.includes('class="field-damage-impact"'),"Não duplicar seção de observações");
 const example=renderDamagePanel("Cigarrinha, podridão, bagas duras, lagartas, manchas da Arra e cicatrizes em grande quantidade; cachos ralos e enganchados em quantidade moderada; mosca-da-fruta em quantidade mínima. Os cachos enganchados podem dificultar a colheita. Os percentuais podem variar até a colheita devido à cigarrinha, à podridão, às bagas duras, às lagartas e às manchas da Arra. Pré-limpeza necessária.");
 const exampleOp=example.split('class="field-harvest-impact"')[1].split("</section>")[0];
 assert(exampleOp.replace(/<[^>]+>/g,"").includes("Bagas duras, podridão e cachos enganchados podem dificultar o processo. Até a data da colheita, os percentuais de classificação podem variar devido aos danos observados."),"Conferência do caso real 104A: efeitos distintos sem repetir danos");
 assert((exampleOp.match(/<p\b/g)||[]).length===1&&!exampleOp.includes("field-harvest-notes")&&!/[();]/.test(exampleOp.split('class="field-harvest-text"')[1].split("</p>")[0]),"Motivos e efeitos em texto único, sem separações artificiais");
 assert((exampleOp.match(/podridão/gi)||[]).length===1&&(exampleOp.match(/bagas duras/gi)||[]).length===1&&!exampleOp.includes("mosca-da-fruta"),"Não repetir causas compartilhadas nem sinalizar quantidade mínima");
 assert(example.includes("Cachos afetados por cigarrinha e lagartas")&&example.includes("Cachos afetados por mosca-da-fruta"),"Quantidades são de cachos afetados, não de insetos isolados");
 assert(vitraDescricaoDanosCampo("Presença de lagartas")==="cachos com presença de lagartas","Presença explícita não se converte em dano comprovado");
 assert(vitraDescricaoDanosCampo("Danos de lagartas")==="danos por lagartas","Dano confirmado deve ser explicado");
 assert(vitraDescricaoDanosCampo("Danos por lagartas nos cachos")==="danos por lagartas","Evitar duplicação da expressão");
 assert(vitraDescricaoDanosCampo("Bagas duras e mocadas")==="Bagas duras e mocadas","Não reescrever defeitos que já estão claros");
 const noteOnly=renderDamagePanel("Danos por lagartas e cigarrinha em grande quantidade. Os percentuais podem variar devido aos danos de lagartas e à cigarrinha.");
 assert(!noteOnly.includes("field-harvest-impact")&&noteOnly.includes("danos por lagartas e possíveis danos por cigarrinha nos cachos"),"Distinguir lesão comprovada e risco de dano; não acionar pré-limpeza");
 const explicitMosca=renderDamagePanel("Danos por mosca-da-fruta em quantidade moderada. Os percentuais podem variar devido aos danos por mosca-da-fruta.");
 const em=explicitMosca.split('class="field-harvest-impact"')[1].split("</section>")[0];
 assert((em.match(/mosca-da-fruta/gi)||[]).length===1&&/cachos afetados por mosca-da-fruta/i.test(em),"Danos de mosca não se repetem no resumo");

 const oi=renderDamagePanel("Bagas duras em grande quantidade; podridão em quantidade moderada. O potencial de exportação pode variar devido às bagas duras.");
 const oiOp=oi.split('class="field-harvest-impact"')[1].split("</section>")[0];
 assert(oiOp.replace(/<[^>]+>/g,"").includes("Bagas duras e podridão podem dificultar o processo. Até a data da colheita, os percentuais de classificação podem variar devido aos danos observados.")&&!oiOp.includes("field-harvest-notes"),"Variação documentada em observação genérica, sem repetir causa específica");

 const plain=renderDamagePanel("Bagas duras em grande quantidade; mosca-da-fruta em quantidade mínima.");
 assert(plain.includes("Bagas duras</span> podem dificultar o processo.")&&!plain.includes("Até a data da colheita"),"Sem variação no laudo, omitir a segunda frase");
 const one=renderDamagePanel("Podridão em quantidade moderada.");
 assert(one.includes("Podridão</span> pode dificultar o processo."),"Concordância para um motivo singular");
 const unspecified=renderDamagePanel("Bagas duras em grande quantidade. O potencial de exportação pode variar.");
 assert(unspecified.includes("Até a data da colheita, os percentuais de classificação podem variar.")&&!unspecified.includes("devido aos danos observados"),"Variação sem causa documentada não se converte em causalidade");
 const maturation=renderDamagePanel("Bagas duras em grande quantidade. O potencial de exportação pode mudar com a maturação.");
 assert(maturation.includes("O potencial de exportação pode mudar com a maturação.")&&!maturation.includes("devido aos danos observados"),"Preservar efeito de maturação sem atribuí-lo a danos");
 const packing=renderDamagePanel("Cachos enganchados em quantidade moderada. Cachos pequenos com possibilidade de mistura.");
 assert(packing.includes("Cachos enganchados</span> podem dificultar o processo.")&&packing.includes("Embalamento")&&packing.includes("Cachos pequenos com possibilidade de mistura."),"Preservar embalamento em observação distinta");
 const low=renderDamagePanel("Cicatrizes em grande quantidade. Os percentuais podem variar devido às cicatrizes.");
 assert(!low.includes("field-harvest-impact")&&low.includes("Variação dos percentuais"),"Sem problemas elegíveis, observação de variação não vira dificuldade na colheita");

 assert(renderDamagePanel("Toquinhos e bagas mocadas em quantidade moderada.").includes("Toquinhos e bagas mocadas")&&!renderDamagePanel("Toquinhos e bagas mocadas em quantidade moderada.").includes("field-harvest-impact"),"Danos quantificados permanecem visíveis, sem alerta indevido");
 assert(!renderDamagePanel("Cachos compactos em pequena quantidade.").includes("field-harvest-impact"),"Quantidade pequena não aciona card operacional");
 assert(renderDamagePanel("Cachos ralos e enganchados em quantidade moderada; cachos compactos em grande quantidade.").includes("cachos compactos"),"Motivos operacionais contemplam compactos e enganchados");

 const oldNote=renderDamagePanel("Podridão em quantidade mínima. Pré-limpeza necessária.");
 assert(!oldNote.includes("field-preclean-indication")&&oldNote.includes("Conferir orientação do laudo")&&oldNote.includes("Pré-limpeza necessária"),"Preservar orientação original sem acionamento");
 const total={areas:0,campo:0,titulacao:0,recepcao:0,estoque:0,externa:0,medicoesPorRua:0,pendencias:[]};
 const assigned=Object.values(groups).flat();
 assert(assigned.length===new Set(assigned).size,"Área duplicada nos blocos");
 assert(assigned.length===Object.keys(A).length&&assigned.every(k=>A[k]),"Área ausente ou sem bloco");
 assert(stockData.length===new Set(stockData.map(x=>x.id)).size,"ID de estoque duplicado");
 assert(stockData.length===new Set(stockData.map(x=>x.file)).size,"PDF de estoque duplicado");
 const renderOne=(code,status)=>{
  st=status;ar=code;
  const markup=renderAreaCard(code);
  const record=vitraCycleData(code);
  if(record.formationStatus){
   assert(markup.includes("vitra-formation-card")&&markup.includes("Sem previsão")&&markup.includes("Poda de formação"),code+" cartão de formação incompleto");
   assert(!markup.includes("area-information")&&!markup.includes("data-field-stage")&&!markup.includes("Potencial Geral")&&!markup.includes("overdue-forecast"),code+" formação não pode simular produção");
   assert((record.c||[]).every(c=>!c[1])&&!record.t?.length&&!record.r?.length&&!record.f,code+" dados produtivos indevidos na formação");
   const retired=Object.values(record.fieldRetiredPdfs||{}).flat();
   assert((record.fieldPdf&&markup.includes(encodeURIComponent(record.fieldPdf)))||(!record.fieldPdf&&retired.length>0&&retired.every(r=>r.file&&r.sourceId&&r.reportId&&/^[a-f0-9]{40}$/.test(r.blobSha))),code+" fonte de formação ausente");
   return markup;
  }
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
  for(const x of plan.extra.filter(x=>x.reavaliacao))assert(markup.includes('data-field-reevaluation="'+x.index+'"'),code+" reavaliação não está visível");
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

