/* Resultados laboratoriais confirmados na nuvem são uma camada sobre dados oficiais.
 * Os documentos/medições históricas originais não são modificados no repositório. */
(() => {
 "use strict";
 const PUBLICACAO_AUTOMATICA_HABILITADA=false; // Somente após aprovação expressa do responsável.
 const layer=[], iso=s=>{const x=String(s||"").trim();const m=x.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?m[3]+"-"+m[2]+"-"+m[1]:/^\d{4}-\d\d-\d\d$/.test(x)?x:"";};
 const br=s=>iso(s)?iso(s).split("-").reverse().join("/"):"";
 const normalized=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
 const dateMatch=(a,b)=>{if(br(a)===br(b))return !!br(a);return /^\d\d\/\d\d$/.test(a)&&br(b).slice(0,5)===a&&iso(b).startsWith("2026-")};
 const fmt=(n,d)=>Number(n).toFixed(d).replace(".",",");
 const avg=values=>values.reduce((a,b)=>a+b,0)/values.length;
 function clear(){
  for(const p of layer.splice(0).reverse()){
   p.target.t=p.beforeT;
   if(p.had)p.dict[p.key]=p.beforeRow;else delete p.dict[p.key];
  }
 }
 function areas(){
  if(typeof A==="undefined")return [];
  const out=[];
  // Nomenclaturas do acompanhamento diário (não da classificação na recepção).
  const conditions=v=>{
   const n=normalized(v);
   if(["brs vitoria","vitoria"].includes(n))return ["Negra","Vermelha"];
   if(["arra cherry","itum 9","brs isis"].includes(n))return ["Vermelha","Rosado"];
   if(n==="sweet globe")return ["Âmbar","Verde"];
   if(["arra 15","sugar crisp","autumn crisp"].includes(n))return ["Madura","Verde"];
   return ["Amostra geral"];
  };
  const dateKey=(s,cycleId)=>{const v=iso(s);return v||(/^\d{2}\/\d{2}$/.test(s)?(String(cycleId).match(/-LEGADO-(\d{4})$/)?.[1]||"2026")+"-"+s.split("/").reverse().join("-"):"");};
  const raw=typeof titulacaoRuas==="undefined"?{}:titulacaoRuas;
  for(const [area,root] of Object.entries(A)){
   const d=root,cycleId=d?.cycleId;
   if(!d?.v||!cycleId||!iso(d.cyclePoda))continue;
   const key=String(cycleId).includes("-LEGADO-")?area:cycleId;
   const snapshots=Object.entries(raw).filter(([k,v])=>k.startsWith(key+"|")&&v?.produtor).map(([k,v])=>({value:String(v.produtor).trim(),date:dateKey(k.slice(key.length+1),cycleId)})).filter(x=>x.value).sort((a,b)=>b.date.localeCompare(a.date));
   const known=[...new Set(snapshots.map(x=>x.value))];
   const producer=String(d.producer||d.produtor||snapshots[0]?.value||"").trim();
   // Do not infer the owner of a new area from similar variety or neighbouring area.
   // Known producer is automatic; ambiguous or unregistered producer can be chosen.
   const producerOptions=known.length>1?[...new Set([producer,...known,"EXPOFRUT","NOVO RUMO"])].filter(Boolean):producer?[]:["EXPOFRUT","NOVO RUMO"];
   out.push({area,cycleId,poda:iso(d.cyclePoda),variety:d.v,producer,producerOptions,conditions:conditions(d.v),harvestDate:iso(d.originalHarvestDate)||iso(d.f),harvestStartDate:iso(d.harvestStartDate)});
  }
  return out.sort((a,b)=>a.area.localeCompare(b.area,"pt-BR",{numeric:true}));
 }
 function apply(input){
  if(typeof A==="undefined"||typeof titulacaoRuas==="undefined")return false;
  clear();
  if(!PUBLICACAO_AUTOMATICA_HABILITADA)return true;
  const seen=new Set();
  for(const wrapper of [...input].sort((a,b)=>String(b.updated_at||"").localeCompare(String(a.updated_at||"")))){
   const r=wrapper.results||wrapper.payload||wrapper;
   if(!r||!iso(r.date)||!iso(r.poda)||!r.area||!r.cycleId||!Array.isArray(r.groups)||!r.groups.length)continue;
   const root=A[r.area];if(!root)continue;
   const arc=root.cycleId===r.cycleId?null:(root.cycleHistory||[]).find(x=>x.id===r.cycleId);
   const target=arc?.data||root;if(target===root&&root.cycleId!==r.cycleId)continue;
   if(iso(target.cyclePoda)!==iso(r.poda)||normalized(target.v)!==normalized(r.variety))continue;
   const unique=r.cycleId+"|"+iso(r.date);if(seen.has(unique))continue;
   const rows=[],summary=[];let bad=false;
   for(const g of r.groups){
    if(!g.condition||!Array.isArray(g.rows)||!g.rows.length){bad=true;break;}
    const b=[],ac=[],rat=[];
    for(const v of g.rows){
     if(!v.street||![v.brix,v.att,v.ratio].every(x=>typeof x==="number"&&Number.isFinite(x))||v.att<=0||v.ratio<0){bad=true;break;}
     b.push(v.brix);ac.push(v.att);rat.push(v.ratio);
     // Keep full arithmetic precision in row values; Vitra's renderer rounds only visible cells.
     rows.push([String(v.street),String(g.condition),String(v.brix).replace(".",","),String(v.att).replace(".",","),String(v.ratio).replace(".",",")]);
    }
    if(bad)break;
    summary.push(g.condition+": Brix "+fmt(avg(b),2)+" · Acidez "+fmt(avg(ac),3)+" · Ratio "+fmt(avg(rat),2));
   }
   if(bad||!rows.length)continue;
   seen.add(unique);
   const original=(target.t||[]).find(t=>dateMatch(t[0],r.date)),label=original?.[0]||br(r.date);
   const dict=arc?.rows||titulacaoRuas,key=arc?label:(String(r.cycleId).includes("-LEGADO-")?r.area:r.cycleId)+"|"+label;
   if(arc&&!arc.rows)continue;
   layer.push({target,beforeT:target.t,dict,key,had:Object.prototype.hasOwnProperty.call(dict,key),beforeRow:dict[key]});
   const prior=dict[key]||{};
   const detail={...(prior.brixCampo?{brixCampo:prior.brixCampo}:{}),produtor:r.producer||prior.produtor||"",variedade:r.variety,poda:br(r.poda),idade:r.age,observacao:String(r.observation||""),rows,viaRelatorioVitra:true,relatorioId:wrapper.id||r.id||"",revisao:wrapper.revision||null};
   dict[key]=detail;
   target.t=[...(target.t||[]).filter(t=>!dateMatch(t[0],r.date)),[label,summary.join("|")+(r.observation?"|"+r.observation:"")]];
  }
  if(typeof render==="function"&&typeof st!=="undefined"&&st&&!document.querySelector("#panel .vag-module,#panel .vip-card,#panel .vl-module"))try{render()}catch(e){console.warn("Vitra: atualização de titulação",e)}
  return true;
 }
 window.VitraTitulationProjection={areas,apply,clear};
})();
