const decode=s=>s.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(s,e)=>{if(e[0]==='#'){const n=e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):Number(e.slice(1));return n>0&&n<=0x10ffff?String.fromCodePoint(n):s;}return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '})[e.toLowerCase()]??s;}).trim();
const norm=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const isDate=s=>{const m=String(s).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);if(!m)return false;const d=new Date(m[3]+'-'+m[2]+'-'+m[1]);return !isNaN(d)&&d.toISOString().slice(0,10)===m[3]+'-'+m[2]+'-'+m[1]};
const validTime=s=>isDate(s.slice(0,10))&&/^\d{2}\/\d{2}\/\d{4} ([01]\d|2[0-3]):[0-5]\d$/.test(s);
const dateKey=s=>s.slice(0,10).split('/').reverse().join('-')+s.slice(10);
const idKey=s=>/^\d+$|^\d{1,3}(?:\.\d{3})+$/.test(s)?s.replace(/\./g,''):null;
const questionNames=['1.1 VARIEDADE','1.2 PREVISÃO DE COLHEITA','1.3 NECESSIDADE DE PRÉ - LIMPEZA','2.1 PADRÃO CAMPESITA','2.2 PADRÃO EXPORTAÇÃO','2.3 PADRÃO EXTRA A','2.4 PADRÃO EXTRA','3.1 ÁCARO','3.2 MOSCA DA FRUTA','3.3 PRESENÇA OU DANO DE LAGARTA','3.4 CIGARRINHA','3.5 PODRIDÃO','3.6 COCHONILHA','3.7 LASIOTHYRIS','3.8 OÍDIO','3.9 GLOMERELLA','3.10 BAGAS RACHADAS','4.1 BAGA DURA','4.2 CICATRIZ','4.3 MURCHAS','4.4 BAGAS TRANSLÚCIDAS','4.5 POEIRA','4.6 CACHOS RALOS','5.1 PROBLEMAS QUE DIFICULTAM A COLHEITA'];
export const allowedImage=u=>typeof u==="string"&&/^https:\/\/download\.paripassu\.com\.br\/(?:public\/clicq\/(?:[A-Za-z0-9_-]+\/)+[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)|backup\/checklist2\/files\/aplicacao_questionario\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/\d{10,17}\.(?:jpg|jpeg|png|webp))$/i.test(u);
const numeric=s=>{const n=Number(s.replace(',','.'));return Number.isFinite(n)&&n>=0&&n<=100?n:null};
const show=n=>String(n).replace('.',',');
const kinds=[
 ['Ácaro',/\bacaros?\b/],['Mosca-da-fruta',/\bmoscas?[- ]+(?:da|das|de)[- ]+frutas?\b/],['Lagartas',/\blagartas?\b/],['Cigarrinha',/\bcigarrinhas?\b/],['Podridão',/\b(?:podridao|podres?)\b/],['Cochonilha',/\bcochonilhas?\b/],['Lasiothyris',/\blasiothyris\b/],['Oídio',/\boidio\b/],['Glomerela',/\bglomer(?:el|ell)a\b/],['Bagas rachadas',/\b(?:rachaduras?|rachadas?)\b/],['Bagas duras',/\bbagas? duras?\b/],['Cicatrizes',/\bcicatri(?:z|zes)\b/],['Bagas murchas',/\bmurchas?\b/],['Bagas translúcidas',/\btranslucid[ao]s?\b/],['Poeira',/\bpoeira\b/],['Cachos ralos',/\bcachos? ralos?\b/],['Cachos enganchados',/\benganchados?\b|\bengachados?\b/],['Cachos compactos',/\bcompactos?\b/],['Bagas miúdas',/\bbagas? miudas?\b|\bdesuniformidade de tamanho\b/],['Bagas mocadas',/\bbagas? mocadas?\b/],['Manchas de toque',/\bmanchas? (?:de|do) toque\b/],['Manchas da Arra',/\bmanchas? da arra\b/],['Manchas foliares',/\bmanchas? (?:da folha|foliares?)\b/],['Bactéria no engaço',/\bbacterias? no engaco\b/],['Desuniformidade de coloração',/\bdesuniformidade de coloracao\b/],['Toquinhos',/\btoquinhos?\b/],['Bagas com halo aberto',/\b(?:alo|halo) (?:de alguns cachos estao )?abertos?\b/],['Queima do sol',/\bqueima (?:do|de) sol\b/],['Manchas fortes',/\bmanchas? fortes?\b/],['Danos mecânicos',/\bdanos? mecanicos?\b/]];
const quantity=[['grande quantidade',/grande quantidade|quantidade (?:grande|elevada|alta)|elevada quantidade/],['quantidade moderada',/quantidade moderada|moderada quantidade/],['quantidade mínima',/quantidade minima|minima quantidade|pequena quantidade|quantidade pequena/]];
const classKeys=[['Campesita','campesita'],['Exportação','exportacao'],['Extra A','extra\\s*a'],['Extra','extra(?!\\s*a\\b)']];
function summarize(q,formation){
 const x=k=>q[k]?.comment||'',end=x('5.1'),pre=x('1.3'),n=norm(end),warnings=[],classes=[];
 if(formation)return {summary:'',damage:'Área sob formação de poda.',warnings:[],classes:[],formation};
 const boundary=n.search(/potencial\s+geral\s+de\s+exportacao/),prefix=boundary<0?n:n.slice(0,boundary);
 const prefixStart=prefix.search(/(?:campesita|exportacao|extra\s*a|extra)\s*[:,]?\s*\d+(?:[,.]\d+)?\s*%/);
 const intro=prefixStart<0?end:end.slice(0,prefixStart);
 for(let i=0;i<classKeys.length;i++){
   const [label,re]=classKeys[i],m=prefix.match(new RegExp('\\b'+re+'\\s*[:,]?\\s*(\\d+(?:[,.]\\d+)?)\\s*%','i'));
   const comment=x('2.'+(i+1)),v=[...comment.matchAll(/(\d+(?:[,.]\d+)?)\s*%/g)].map(m=>numeric(m[1]));
   const v2=v.length===1?v[0]:null,final=m?numeric(m[1]):null;
   if(final!==null&&v2!==null&&final!==v2)warnings.push(label+': fechamento '+show(final)+'%, descrição '+show(v2)+'%.');
   if(final!==null||v2!==null)classes.push({label,value:final??v2});
 }
 const total=classes.reduce((a,b)=>a+b.value,0);
 if(!classes.length)warnings.push('Percentuais de classificação não informados.');
 else if(Math.abs(total-100)>0.001)warnings.push('Total das classificações na origem: '+show(total)+'%. Conferir o fechamento.');
 const potential=boundary<0?null:n.slice(boundary).match(/^potencial\s+geral\s+de\s+exportacao\s*:\s*(\d+(?:[,.]\d+)?)(\s*%)?/);
 let p=potential?numeric(potential[1]):null;let detail='',tail='';
 if(potential&&potential[2]){
   let rest=end.slice(boundary+potential[0].length).trim();
   const expr=norm(rest).match(/^(\d+(?:[,.]\d+)?)\s*%?\s*(campesita|exportacao)\s*\+\s*(\d+(?:[,.]\d+)?)\s*%?\s*(extra a|exportacao)\s*(?:em\s*)?(?:=|:)?\s*(\d+(?:[,.]\d+)?)?\s*%?\s*[.]?/i);
   if(expr){const first=numeric(expr[1]),second=numeric(expr[3]),eq=expr[5]?numeric(expr[5]):null;const base=classes.find(c=>norm(c.label)===expr[2]);const extra=classes.find(c=>norm(c.label)===expr[4]);
     if(first===null||second===null||Math.abs(first+second-p)>0.001||(eq!==null&&eq!==p)||(base&&base.value!==first)||(extra&&second>extra.value))warnings.push('Composição do potencial de exportação divergente na origem.');
     else detail='('+show(first)+'% '+(expr[2]==='campesita'?'Campesita':'Exportação')+' + '+show(second)+'% '+(expr[4]==='extra a'?'Extra A':'Exportação')+')';
     rest=rest.slice(expr[0].length).trim();
   }
   tail=rest;
 }else{if(p!==null)warnings.push('Potencial de exportação sem percentual inequívoco.');p=null;tail=boundary<0?'':end.slice(boundary);}
 if(p===null)warnings.push('Potencial geral de exportação não confirmado.');
 const by=new Map();const observations=[];
 function add(label,level,src){let entry=by.get(label);if(!entry){by.set(label,{level,src});return;}if(entry.level&&level&&entry.level!==level){warnings.push(label+': quantidades divergentes na origem.');if(src==='individual')by.set(label,{level,src});}else if(!entry.level&&level)by.set(label,{level,src});}
 function fromText(text,src){
  for(const clause of text.split(/\n|;|\.(?=\s|$)/)){
   const t=norm(clause);
   if(!t||/^(obs\s*:|os percentuais|o percentual|a area apresenta|predomina)/.test(t)){if(clause.trim())observations.push(clause.trim());continue;}
   const levels=quantity.filter(([,rg])=>rg.test(t));if(levels.length>1){observations.push(clause.trim());warnings.push('Comentário com mais de uma quantidade: conferir a distribuição.');continue;}
   const level=levels[0]?.[0]||null;
   const labels=kinds.filter(([,rg])=>rg.test(t)).map(([k])=>k);
   for(const label of labels)add(label,level,src);
   if(!labels.length&&clause.trim())observations.push(clause.trim());
  }
 }
 fromText(pre,'pre');
 const indivKeys=['3.1','3.2','3.3','3.4','3.5','3.6','3.7','3.8','3.9','3.10','4.1','4.2','4.3','4.4','4.5','4.6'];
 for(let i=0;i<indivKeys.length;i++){
   const v=q[indivKeys[i]],label=kinds[i][0];if(!v)continue;
   if(norm(v.answer)==='sim'){
     const levels=quantity.filter(([,rg])=>rg.test(norm(v.comment)));
     add(label,levels.length===1?levels[0][0]:null,'individual');
     if(levels.length>1)warnings.push(label+': quantidade ambígua.');
   }else if(norm(v.answer)==='nao'&&by.has(label))warnings.push(label+': comentário de pré-limpeza diverge da resposta individual.');
 }
 fromText(intro,'impact');
 if(tail.trim())observations.push(tail.replace(/^obs\s*:\s*/i,'').trim());
 const counts=new Map();for(const [label,{level}] of by){if(level){if(!counts.has(level))counts.set(level,[]);counts.get(level).push(label);}}
 const damage=[...counts].map(([lev,labels])=>labels.join(', ')+' em '+lev).join('; ')+(observations.length?'. '+[...new Set(observations)].join('. '):'');
 const unquantified=[...by].filter(([,v])=>!v.level).map(([k])=>k);
 const summary=classes.map(c=>c.label+' '+show(c.value)+'%').join(' · ')+(classes.length?' · ':'')+(p===null?'Potencial Geral de Exportação não preenchido':'Potencial Geral de Exportação '+show(p)+'% '+detail);
 return {summary,damage,classes,total,potential:p,warnings:[...new Set(warnings)],unquantified,formation:false};
}
export function parseField(html){
 const t=html.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i);if(!t)throw Error('Tabela ausente');
 const all=[...t[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(c=>decode(c[2])));
 const h=all.shift(),base=['ID da inspeção','Data da inspeção','Data/Hora de início da aplicação','Data/Hora de término da aplicação','Avaliador','Avaliado'];
 const expected=[...base,...questionNames.flatMap(n=>[n,n+' - Comentários',n+' - Fotos'])];
 if(!h||expected.some(x=>!h.includes(x))||new Set(h).size!==h.length||h.some(x=>!expected.includes(x)))throw Error('Estrutura do pré-colheita alterada');
 const ix=k=>h.indexOf(k),ids=new Set(),rows=[];
 for(const r of all){
  if(r.length!==h.length)throw Error('Linha incompleta');
  const id=idKey(r[ix(base[0])]),date=r[ix(base[1])],started=r[ix(base[2])],finished=r[ix(base[3])],area=r[ix(base[5])].replace(/\s+/g,'').toUpperCase();
  if(!id||ids.has(id)||!validTime(date)||!validTime(started)||!validTime(finished)||dateKey(finished)<dateKey(started)||!/^[0-9]{2,4}[A-Z]?$/.test(area)||!r[ix(base[4])])throw Error('Identificação ou datas inválidas');
  ids.add(id);
  const q={};for(const name of questionNames){const key=name.split(' ')[0];q[key]={label:name.replace(/^\d+(?:\.\d+)+ /,''),answer:r[ix(name)],comment:r[ix(name+' - Comentários')],photos:[...new Set(r[ix(name+' - Fotos')].split(/[,\s]+/).filter(allowedImage))]};}
  if(!q['1.1'].answer||!isDate(q['1.2'].answer))throw Error('Variedade ou previsão ausente');
  const formation=/formacao de poda|poda de formacao|sem producao de uva/i.test(norm(q['1.3'].comment))&&!q['5.1'].comment.trim();
  const modeled=summarize(q,formation),photos=Object.entries(q).flatMap(([key,v])=>v.photos.map(url=>({section:key,label:v.label,url})));
  rows.push({id,inspectionId:r[ix(base[0])],date:date.slice(0,10),started,finished,area,variety:q['1.1'].answer,forecast:formation?null:q['1.2'].answer,evaluator:r[ix(base[4])],...modeled,photos:[...new Map(photos.map(p=>[p.url,p])).values()],answers:q});
 }
 if(!rows.length)throw Error('Origem vazia');return {columns:h.length,rows:rows.sort((a,b)=>a.id.localeCompare(b.id))};
}
