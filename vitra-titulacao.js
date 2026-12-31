/* VITRA · Análise de Brix e Acidez. Framework-free, offline, injectable persistence. */
(() => {
'use strict';
const api={}, esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy=x=>JSON.parse(JSON.stringify(x)), fmt=(v,n=1)=>Number.isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:n,maximumFractionDigits:n}):'—';
const fmtBrix=v=>Number.isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:12,useGrouping:false}):'—';
const fmtAcidez=v=>v>0&&v<0.1?v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:5,useGrouping:false}):fmt(v,2);
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('/'):String(v||'');
const iso=v=>/^\d{2}\/\d{2}\/\d{4}$/.test(v||'')?v.split('/').reverse().join('-'):v||'';
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Recife',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const uid=()=>globalThis.crypto?.randomUUID?.()||'tit-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const num=v=>typeof v==='number'?v:/^\d+(?:[.,]\d+)?$/.test(String(v??'').trim())?Number(String(v).replace(',','.')):NaN;
const ownProducer=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toUpperCase()==='EXPOFRUT';
const external=d=>d?.origin==='external'||(!!d?.producer&&String(d.producer).trim().toUpperCase()!=='EXPOFRUT');
const clearAssociation=d=>{d.origin='external';d.cycleId=null;d.poda=null;d.age=null;delete d.harvestDate;delete d.harvestStartDate;};
const age=(d,p)=>{const a=Date.parse(iso(d)+'T00:00:00Z'),b=Date.parse(iso(p)+'T00:00:00Z');return Number.isFinite(a-b)?Math.round((a-b)/86400000):null;};
function calculate(row,factor){
 const brix=num(row.brix),vi=num(row.vi),vf=num(row.vf),f=num(factor);
 if(![brix,vi,vf,f].every(Number.isFinite)||brix<0||brix>40||vi<0||vf<=vi||vf>1000||f!==0.15)throw Error('Informe Brix de 0 a 40 e leituras válidas; VF deve ser maior que VI.');
 if([brix,vi,vf].some(n=>Math.abs(n*1000-Math.round(n*1000))>1e-7))throw Error('Use até três casas decimais nas leituras.');
 const vg=(Math.round(vf*1000)-Math.round(vi*1000))/1000,att=Math.round(vg*1000)*15/100000,ratio=brix/att;
 if(!Number.isFinite(ratio)||att<=0)throw Error('Volume gasto e acidez devem ser positivos.');
 return {...row,street:String(row.street??'').trim(),brix,vi,vf,vg,att,ratio};
}
function validate(d){
 const isExternal=external(d),valve=String(d.area||'').trim(),producer=String(d.producer||'').trim(),variety=String(d.variety||'').trim();
 if(!d.id||!valve||valve.length>40||/[\u0000-\u001f\u007f]/.test(valve)||!producer||!variety||!/^\d{4}-\d{2}-\d{2}$/.test(d.date))throw Error('Informe válvula, produtor, variedade e data válidos.');
 if(isExternal&&ownProducer(producer))throw Error('EXPOFRUT é produtor próprio. Selecione a válvula completa na lista da fazenda.');
 if(!isExternal&&(!/^\d{2,4}[A-Z]$/.test(valve)||!d.cycleId||!d.poda||age(d.date,d.poda)===null||age(d.date,d.poda)<0||age(d.date,d.poda)>1500))throw Error('Selecione uma área própria com ciclo e poda válidos.');
 if(!d.groups?.length||d.groups.length>50)throw Error('Adicione pelo menos uma condição (máximo 50).');
 const seen=new Set();let priorVf=0;
 const groups=d.groups.map(g=>{
  const condition=String(g.condition??'').trim();if(!condition||condition.length>70)throw Error('Informe a condição de cada grupo.');
  if(seen.has(condition.toLowerCase()))throw Error('Não repita a mesma condição; adicione ruas ao grupo existente.');seen.add(condition.toLowerCase());
  if(!g.rows?.length||g.rows.length>500)throw Error('Cada condição deve ter de 1 a 500 amostras.');
  const streets=new Set();
  return {condition,rows:g.rows.map((row,i)=>{const r=calculate(row,d.factor);if(row._suggested&&!row._manualVi&&r.vi!==priorVf)throw Error('Leitura inicial automática difere da final anterior. Corrija ou escolha leitura manual.');priorVf=r.vf;if(row._manualVi)r.viMode='manual';else if(row._suggested)r.viMode='auto';if(!r.street||r.street.length>70)throw Error(condition+' · amostra '+(i+1)+': informe a rua.');if(streets.has(r.street.toLowerCase()))throw Error(condition+': rua repetida '+r.street+'.');streets.add(r.street.toLowerCase());return r;})};
 });
 const out={...d,area:valve,producer,variety,version:1,type:'titulacao',factor:num(d.factor),age:isExternal?null:age(d.date,d.poda),observation:String(d.observation||'').trim().slice(0,2000),groups};if(isExternal)clearAssociation(out);return out;
}
function rowBlank(street='',vi=''){return {street,brix:'',vi,vf:''};}
function baseline(){return Array.from({length:5},(_,i)=>rowBlank(String(1+i*8).padStart(2,'0')+' a '+String(8+i*8).padStart(2,'0'),i===0?'0,0':''));}
const C={ink:'#141414',green:'#141414',muted:'#262626',gold:'#B18D55',paper:'#F8F8F4',line:'#DDE4DC',white:'#FFFFFF',alt:'#F0F3EF',tint:'#CADFCF',warm:'#E3D1AF'};
const norm=s=>String(s??'').replace(/[\r\n\t]/g,' ').replace(/[\u2013\u2014]/g,'-').replace(/[^\x20-\x7e\xa0-\xff]/g,'?');
// Standard PDF Type1 Helvetica / Helvetica-Bold WinAnsi advance widths, in 1/1000 em.
// Use the PDF font's own metrics, rather than canvas fallback metrics, for exact centering.
const PDF_WIDTHS=[ [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500], [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556] ];
const pdfWidth=(s,size,bold=false)=>Array.from(s,c=>PDF_WIDTHS[bold?1:0][c.charCodeAt(0)-32]??556).reduce((a,b)=>a+b,0)*size/1000;
function wrapText(value,limit,size,bold,ctx){
 ctx.font=(bold?'bold ':'')+size+'px Arial, sans-serif';
 const fits=s=>Math.max(ctx.measureText(norm(s)).width,pdfWidth(norm(s),size,bold))<=limit;
 return String(value??'').split(/\r?\n/).flatMap(line=>{
  const words=line.trim().split(/\s+/),out=[];let current='';
  for(const word of words){if(!word)continue;const combined=current?current+' '+word:word;if(fits(combined)){current=combined;continue;}
   if(current){out.push(current);current='';}
   let remainder=word;
   while(!fits(remainder)){let n=1;while(n<remainder.length&&fits(remainder.slice(0,n+1)))n++;out.push(remainder.slice(0,n));remainder=remainder.slice(n);}
   current=remainder;
  }
  if(current||!out.length)out.push(current);return out;
 });
}
function reportMetadata(d,ctx){
 const own=!external(d),M=38,inner=519,top=97;
 // Keep every label centered exactly above its value, with wider columns for names.
 const columns=own?[['ÁREA',d.area,80],['VARIEDADE',d.variety,122],['PODA',date(d.poda),104],['IDADE',d.age+' dias',87],['PRODUTOR',d.producer,126]]:[['VÁLVULA',d.area,106],['VARIEDADE',d.variety,177],['PRODUTOR',d.producer,236]];
 let left=M;const fields=columns.map(([label,value,width])=>{const field={label,x:left+width/2,limit:width-20,lines:wrapText(value,width-22,11.5,true,ctx)};left+=width;return field;});
 const n=Math.max(...fields.map(f=>f.lines.length)),cardHeight=43+13*(n-1);
 return {fields,top,cardHeight,sectionY:top+cardHeight+13};
}
const SHOW_BRIX_CHART=true;
const CHART_STYLES=[{color:'#8A5117',dash:[],mark:'circle'},{color:'#165F50',dash:[4,3],mark:'square'},{color:'#455A72',dash:[2,3],mark:'diamond'}];
function brixCharts(d){
 const all=d.groups.flatMap(g=>g.rows.map(r=>r.brix)).filter(Number.isFinite);if(!all.length)return [];
 const low=Math.min(...all),high=Math.max(...all),span=Math.max(3,high-low+1),target=span/5;
 const step=[0.5,1,2,5,10,20,50].find(n=>n>=target)||50,min=Math.max(0,Math.floor((low-.5)/step)*step),max=Math.max(min+3*step,Math.ceil((high+.5)/step)*step);
 const items=[];
 // Compare at most three conditions per panel, and never connect absent measurements.
 for(let gi=0;gi<d.groups.length;gi+=3){
  const groups=d.groups.slice(gi,gi+3),bins=new Map();
  for(const g of groups)for(const r of g.rows){const key=streetKey(r.street);if(!bins.has(key))bins.set(key,{key,label:r.street,parts:streetParts(r.street)});}
  let ordered=[...bins.values()];if(ordered.every(b=>b.parts))ordered.sort((a,b)=>a.parts.start-b.parts.start||a.parts.end-b.parts.end||(a.parts.point??0)-(b.parts.point??0));if(ordered.length<2)continue;
  const series=groups.map((g,i)=>({label:g.condition,...CHART_STYLES[i],values:new Map(g.rows.map(r=>[streetKey(r.street),r.brix]))}));
  const batches=Math.ceil(ordered.length/7);
  for(let j=0;j<batches;j++){let keys=ordered.slice(j*7,(j+1)*7);items.push({kind:'chart',keys,series,min,max,step,h:142,part:batches>1?j+1:null,total:batches});}
 }return items;
}
function chartLabel(b){if(!b.parts)return b.label;const p=b.parts,z=n=>String(n).padStart(2,'0');return z(p.start)+(p.start===p.end?'':'-'+z(p.end))+(p.point?' P'+p.point:'');}
function page(d,sections,pageNum,nPages,raw=true,height=842,meta){
 const W=595,H=height,M=38,X=W-M,inner=W-2*M;let stream='';
 const canvas=document.createElement('canvas');canvas.width=W*2;canvas.height=H*2;const ctx=canvas.getContext('2d');ctx.scale(2,2);
 const f=n=>Number(n).toFixed(3),rgb=c=>[1,3,5].map(i=>f(parseInt(c.slice(i,i+2),16)/255)).join(' ');
 function rect(x,y,w,h,col,r=0){ctx.fillStyle=col;ctx.beginPath();if(r&&ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();stream+=rgb(col)+' rg '+f(x)+' '+f(H-y-h)+' '+f(w)+' '+f(h)+' re f\n';}
 function txt(v,x,y,size=10,col=C.ink,bold=false,align='left',limit=inner){
  const s=norm(v),medium=bold==='medium',heavy=bold===true;ctx.font=(heavy?'bold ':'')+size+'px Arial, sans-serif';ctx.textBaseline='alphabetic';ctx.textAlign=align;ctx.fillStyle=col;const ww=ctx.measureText(s).width;const tw=Math.min(ww,limit);ctx.fillText(s,x,y,limit);if(medium){ctx.save();ctx.strokeStyle=col;ctx.lineWidth=.2;ctx.strokeText(s,x,y,limit);ctx.restore();}const pw=pdfWidth(s,size,heavy),ptw=Math.min(pw,limit);const xx=x-(align==='center'?ptw/2:align==='right'?ptw:0);stream+=(medium?'q '+rgb(col)+' RG .2 w ':'')+rgb(col)+' rg BT /'+(heavy?'F2':'F1')+' '+f(size)+' Tf '+(medium?'2 Tr ':'0 Tr ')+f(pw?Math.min(100,100*ptw/pw):100)+' Tz '+f(xx)+' '+f(H-y)+' Td ('+s.replace(/[\\()]/g,'\\$&')+') Tj ET\n'+(medium?'Q\n':'');
 }
 function path(points,col,width=1,dash=[]){
  if(points.length<2)return;ctx.beginPath();ctx.lineWidth=width;ctx.strokeStyle=col;ctx.setLineDash(dash);ctx.moveTo(...points[0]);points.slice(1).forEach(p=>ctx.lineTo(...p));ctx.stroke();ctx.setLineDash([]);stream+=rgb(col)+' RG '+f(width)+' w ['+dash.map(f).join(' ')+'] 0 d '+f(points[0][0])+' '+f(H-points[0][1])+' m '+points.slice(1).map(p=>f(p[0])+' '+f(H-p[1])+' l').join(' ')+' S [] 0 d\n';
 }
 function mark(x,y,style){const r=2.8;if(style.mark==='circle'){
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=C.white;ctx.fill();ctx.strokeStyle=style.color;ctx.lineWidth=1.15;ctx.stroke();
   const py=H-y,k=r*.55228475;stream+=rgb(C.white)+' rg '+rgb(style.color)+' RG 1.15 w '+f(x+r)+' '+f(py)+' m '+f(x+r)+' '+f(py+k)+' '+f(x+k)+' '+f(py+r)+' '+f(x)+' '+f(py+r)+' c '+f(x-k)+' '+f(py+r)+' '+f(x-r)+' '+f(py+k)+' '+f(x-r)+' '+f(py)+' c '+f(x-r)+' '+f(py-k)+' '+f(x-k)+' '+f(py-r)+' '+f(x)+' '+f(py-r)+' c '+f(x+k)+' '+f(py-r)+' '+f(x+r)+' '+f(py-k)+' '+f(x+r)+' '+f(py)+' c B\n';
  }else{
   const points=style.mark==='square'?[[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r],[x-r,y-r]]:[[x,y-r],[x+r,y],[x,y+r],[x-r,y],[x,y-r]];
   ctx.beginPath();ctx.moveTo(...points[0]);points.slice(1).forEach(p=>ctx.lineTo(...p));ctx.closePath();ctx.fillStyle=C.white;ctx.fill();ctx.strokeStyle=style.color;ctx.lineWidth=1.15;ctx.stroke();stream+=rgb(C.white)+' rg '+rgb(style.color)+' RG 1.15 w '+f(points[0][0])+' '+f(H-points[0][1])+' m '+points.slice(1).map(p=>f(p[0])+' '+f(H-p[1])+' l').join(' ')+' h B\n';
   // The colored outline remains distinct from the circle in monochrome printing.
  }
 }
 function drawChart(item,y){
  rect(M,y,inner,item.h,'#E8F0E9',7);
  txt('Brix por intervalo (°Bx)',M+12,y+17,10.5,C.green,true);
  if(item.part)txt(item.part+'/'+item.total,X-12,y+16,8,C.muted,false,'right');
  const legendWidth=Math.min(100,(inner-24)/item.series.length),legendX=X-12-item.series.length*legendWidth-(item.part?33:0);
  item.series.forEach((ser,i)=>{let sx=legendX+i*legendWidth;path([[sx,y+13],[sx+20,y+13]],ser.color,1.5,ser.dash);mark(sx+10,y+13,ser);txt(ser.label,sx+25,y+16,8.5,C.ink,false,'left',legendWidth-27);});
  const left=M+55,right=X-47,top=y+34,bottom=y+108,axisW=right-left,axisH=bottom-top;
  const xpos=i=>left+12+(item.keys.length===1?.5:i/(item.keys.length-1))*(axisW-24);
  const ypos=v=>bottom-(v-item.min)/(item.max-item.min)*axisH;
  for(let v=item.min;v<=item.max+.00001;v+=item.step){const py=ypos(v);path([[left,py],[right,py]],'#B8CABA',.7);txt(fmtBrix(v),left-8,py+3,8.5,C.muted,false,'right',29);}
  item.keys.forEach((key,i)=>{const px=xpos(i),label=chartLabel(key),usable=axisW/Math.max(1,item.keys.length-1)-5;txt(label,px,bottom+19,8.5,C.ink,false,'center',Math.min(78,usable));});
  for(const ser of item.series){let points=[];const flush=()=>{path(points,ser.color,1.65,ser.dash);points.forEach(([px,py])=>mark(px,py,ser));points=[];};
   item.keys.forEach((key,i)=>{const value=ser.values.get(key.key);if(Number.isFinite(value))points.push([xpos(i),ypos(value)]);else flush();});flush();}
  if(item.keys.length<=6&&item.series.length<=2){item.keys.forEach((key,i)=>{const points=item.series.map(ser=>({ser,value:ser.values.get(key.key)})).filter(p=>Number.isFinite(p.value)).sort((a,b)=>b.value-a.value);points.forEach((p,j)=>{const py=ypos(p.value),above=points.length===2?j===0:py>top+10;const labelY=above?py-6:Math.min(bottom+10,py+12);txt(fmtBrix(p.value),xpos(i),labelY,8.5,C.ink,true,'center',44);});});}
 }
 rect(0,0,W,H,raw?C.white:C.paper);rect(0,0,W,5,C.gold);txt('VITRA',M,28,15,C.green,true);txt('EXPOFRUT BRASIL',X,27,8.5,C.muted,true,'right');txt('CONTROLE DE QUALIDADE · LABORATÓRIO',M,46,8.5,C.ink,true);txt('Análise de Brix e Acidez',M,68,18,C.green,true);
 const count=d.groups.reduce((n,g)=>n+g.rows.length,0);txt(date(d.date)+'  ·  '+count+' amostras',M,84,9.5,C.muted);rect(M,meta.top,inner,meta.cardHeight,'#DDE9DB',7);
 meta.fields.forEach(field=>{txt(field.label,field.x,meta.top+14,8,C.muted,true,'center');field.lines.forEach((line,i)=>txt(line,field.x,meta.top+31+i*13,11.5,C.green,true,'center',field.limit));});
 let y=meta.sectionY;for(const item of sections){
  if(item.kind==='chart'){drawChart(item,y);y+=item.h+10;continue;}
  if(item.kind==='obs'){rect(M,y,inner,item.h,'#F3EFEB',7);rect(M+7,y+10,2,item.h-20,'#8E1C27',1);txt('OBSERVAÇÃO DE CAMPO',M+16,y+17,9,'#8E1C27',true);item.lines.forEach((l,i)=>txt(l,M+16,y+33+i*14,10.5,'#141414',true,'left',inner-32));y+=item.h+10;continue;}
  rect(M,y,inner,27,item.condition.toLowerCase().includes('verde')?C.tint:C.warm,6);rect(M+6,y+6,2.2,15,item.condition.toLowerCase().includes('verde')?'#165F50':'#8A5117',1);txt(item.condition.toUpperCase()+(item.cont?' (continuação)':''),M+12,y+18,10,C.green,true,'left',inner-105);txt(item.total+' amostras',X-12,y+18,9,C.green,false,'right');y+=29;
  const hs=raw?['RUA','BRIX (°Bx)','VI (mL)','VF (mL)','VG (mL)','ACIDEZ','RATIO']:['RUA','BRIX (°Bx)','ACIDEZ','RATIO'];
  const xs=raw?[M+60,M+146,M+212,M+278,M+344,M+410,M+476]:[M+75,M+220,M+355,M+465];
  hs.forEach((h,i)=>txt(h,xs[i],y+13,8,C.muted,true,'center'));y+=19;
  item.rows.forEach((r,i)=>{rect(M,y,inner,24,i%2?C.alt:C.white);const vals=raw?[r.street,fmtBrix(r.brix),fmtBrix(r.vi),fmtBrix(r.vf),fmtBrix(r.vg),fmtAcidez(r.att),fmt(r.ratio,0)]:[r.street,fmtBrix(r.brix),fmtAcidez(r.att),fmt(r.ratio,0)];vals.forEach((v,j)=>txt(v,xs[j],y+16,10.5,C.ink,j!==0,'center',j===0?105:62));y+=24;});y+=12;
 }
 if(raw){txt('Rastreabilidade: VG = VF - VI; ATT = VG × '+fmt(d.factor,2)+'; Ratio = Brix ÷ ATT.',M,H-55,8.5,C.muted);txt('Os cálculos preservam a precisão antes do arredondamento de exibição.',M,H-41,8.5,C.muted);}
 rect(M,H-30,inner,.7,C.line);txt(pageNum+' / '+nPages,X,H-15,8,C.muted,false,'right');
 return {canvas,stream};
}
function pages(d,raw){
 const measure=document.createElement('canvas').getContext('2d'),meta=reportMetadata(d,measure),sections=[],max=(raw?842-72:900-45)-meta.sectionY;let items=[],used=0;if(max<84)throw Error('Identificação extensa demais para imprimir.');
 const flush=()=>{if(items.length)sections.push(items);items=[];used=0;};const add=(i,h)=>{items.push(i);used+=h;};
 for(const g of d.groups){let pos=0;while(pos<g.rows.length){let fit=Math.floor((max-used-60)/24);if(fit<1){flush();fit=Math.floor((max-60)/24);}let rows=g.rows.slice(pos,pos+fit);add({condition:g.condition,rows,total:g.rows.length,cont:pos>0},60+rows.length*24);pos+=rows.length;if(pos<g.rows.length)flush();}}
 if(SHOW_BRIX_CHART)for(const chart of brixCharts(d)){if(used+chart.h+10>max)flush();if(chart.h+10<=max)add(chart,chart.h+10);}
 if(d.observation){const lines=wrapText(d.observation,479,10.5,true,measure),full=Math.floor((max-40)/14);while(lines.length){let fit=Math.floor((max-used-40)/14);if(fit<1||(fit<lines.length&&lines.length<=full)){flush();fit=full;}if(lines.length-fit===1&&fit>2)fit--;const ls=lines.splice(0,fit),h=30+ls.length*14;add({kind:'obs',lines:ls,h},h+10);}}
 flush();return sections.map((s,i)=>page(d,s,i+1,sections.length,raw,raw?842:Math.max(320,meta.sectionY+s.reduce((n,x)=>n+(x.kind==='obs'||x.kind==='chart'?x.h+10:60+x.rows.length*24),0)+42),meta));
}
function pdf(record){const d=validate(record),ps=pages(d,true),objects=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'],ids=[];for(const p of ps){const id=objects.length+1;ids.push(id);objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+p.stream.length+' >>\nstream\n'+p.stream+'endstream');}objects[1]='<< /Type /Pages /Kids ['+ids.map(i=>i+' 0 R').join(' ')+'] /Count '+ids.length+' >>';let out='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n',offs=[];objects.forEach((o,i)=>{offs.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});const xref=out.length;out+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offs.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return new Blob([Uint8Array.from(out,c=>c.charCodeAt(0)&255)],{type:'application/pdf'});}
async function png(record){return Promise.all(pages(validate(record),false).map(p=>new Promise((res,rej)=>p.canvas.toBlob(b=>b?res(b):rej(Error('Não foi possível gerar a imagem.')),'image/png'))));}
function nativeExport(){
 let host=null,parentCap=null;try{host=window.parent?.VitraNative||window.VitraNative;parentCap=window.parent?.Capacitor;}catch{}
 const cap=window.Capacitor?.Plugins?.VitraPdfExport||window.Capacitor?.PluginHeaders?.some?.(p=>p.name==='VitraPdfExport')?window.Capacitor:parentCap;
 const android=!!host||!!cap?.isNativePlatform?.();
 return {host,cap,android};
}
async function download(blob,name,copyImage=false){
 const isPdf=blob.type==='application/pdf',isPng=blob.type==='image/png';
 if(!isPdf&&!isPng||!blob.size)throw Error('Arquivo vazio ou formato inválido.');
 const {host,cap,android}=nativeExport(),bridge=cap?.Plugins?.VitraPdfExport;
 const channel=host?.hasFileChannel?.()&&typeof host.saveFile==='function'?((a,pick)=>host.saveFile(a,pick)):null;
 const legacy=host?.hasPdfChannel?.()&&typeof host.savePdf==='function'?((a,pick)=>host.savePdf(a,pick)):null;
 const plugin=(a,pick)=>{const method=pick?'savePdfAs':'savePdf';if(typeof bridge?.[method]==='function')return bridge[method](a);if(cap?.PluginHeaders?.some(h=>h.name==='VitraPdfExport'&&h.methods?.some(m=>m.name===method))&&typeof cap.nativePromise==='function')return cap.nativePromise('VitraPdfExport',method,a);throw Error('Canal nativo indisponível.');};
 if(channel||android){
  if(!channel)throw Error('Atualize o Vitra para a versão 10 para baixar PDF e imagem. Nenhum dado será apagado ao instalar por cima.');
  const bytes=new Uint8Array(await blob.arrayBuffer());let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));const args={filename:name,base64:btoa(bin)};
  let result=await channel(args,false),picked=false;
  if(!result?.saved&&!result?.cancelled&&/Salvar em/i.test(result?.message||'')){picked=true;result=await channel(args,true);}
  if(result?.saved===true)return (isPdf?'PDF':'Imagem')+' '+(isPdf?'salvo':'salva')+(picked?' na pasta escolhida: ':' em Downloads/VITRA: ')+(result.filename||name);
  if(result?.cancelled===true)return 'Salvamento cancelado. A avaliação permanece no histórico.';
  throw Error(result?.message||'O Android não confirmou o salvamento.');
 }
 // Capacitor plugin mocks and supported standalone PDF plugin.
 if(isPdf&&(legacy||bridge?.savePdf||cap?.PluginHeaders?.some(h=>h.name==='VitraPdfExport'))){
  const bytes=new Uint8Array(await blob.arrayBuffer());let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));const r=await (legacy||plugin)({filename:name,base64:btoa(bin)},false);
  if(r?.saved===true)return 'PDF salvo em Downloads/VITRA: '+(r.filename||name);if(r?.cancelled)return 'Salvamento cancelado.';throw Error(r?.message||'O Android não confirmou o salvamento.');
 }
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return (isPdf?'PDF':'Imagem')+' enviado'+(isPdf?'':'a')+' para download. Confira a pasta Downloads.';
}
// Keep range/point identity in the existing street field for old records and cloud compatibility.
const standardRanges=()=>Array.from({length:5},(_,i)=>({start:1+i*8,end:8+i*8,points:0}));
const streetLabel=(start,end,point,points)=>String(start).padStart(2,'0')+(start===end?'':' a '+String(end).padStart(2,'0'))+(points>0?' · Ponto '+point:'');
function streetParts(v){const m=String(v??'').trim().match(/^(?:Rua\s+)?(\d+)(?:\s*(?:a|[-–])\s*(\d+))?(?:\s*[·/–-]\s*(?:P(?:onto)?\s*)?(\d+))?$/i);return m?{start:+m[1],end:m[2]?+m[2]:+m[1],point:m[3]?+m[3]:null}:null;}
function streetKey(v){const p=streetParts(v);return p?[p.start,p.end,p.point??0].join(':'):String(v).trim().toLowerCase();}
function normalizeRanges(rs){if(!Array.isArray(rs)||!rs.length)throw Error('Inclua pelo menos uma rua ou intervalo.');const out=rs.map(r=>({start:Number(r.start),end:Number(r.kind==='street'||String(r.end??'').trim()===''?r.start:r.end),points:Number(r.points??0)}));if(out.some(r=>!Number.isInteger(r.start)||!Number.isInteger(r.end)||r.start<1||r.end<r.start||r.end>9999||!Number.isInteger(r.points)||r.points<0||r.points>5))throw Error('Informe a rua inicial, a rua final (opcional) e os pontos de 0 a 5.');const keys=out.map(r=>r.start+':'+r.end);if(new Set(keys).size!==keys.length)throw Error('Rua ou intervalo repetido. Use pontos para medir o mesmo local mais de uma vez.');return out;}
function labelsFor(rs){return normalizeRanges(rs).flatMap(r=>Array.from({length:Math.max(r.points,1)},(_,i)=>streetLabel(r.start,r.end,i+1,r.points)));}
function rangesFromRows(rows){const m=new Map();for(const r of rows){const p=streetParts(r.street);if(!p)return [];const key=p.start+':'+p.end,existing=m.get(key)||{start:p.start,end:p.start===p.end?'':p.end,points:0,originalStart:p.start,originalEnd:p.end};existing.points=Math.max(existing.points,p.point||0);m.set(key,existing);}return [...m.values()];}
function mount(root,o={}){
 if(typeof root==='string')root=document.querySelector(root);if(!root)throw Error('Contêiner não encontrado.');
 const areas=Array.isArray(o.areas)?o.areas:[],factor=o.factor??0.15;
 const fresh=()=>({id:uid(),version:1,type:'titulacao',date:today(),area:'',variety:'',poda:'',cycleId:'',producer:'',factor,factorConfirmed:!!o.factorConfirmed,age:null,observation:'',groups:[]});let d=o.record?copy(o.record):fresh();
 if(o.record&&external(d))clearAssociation(d);
 if(o.factorConfirmed===true||o.record?.factorConfirmed===true)d.factorConfirmed=true;function restoreViModes(){d.groups.forEach(g=>g.rows.forEach(r=>{delete r._suggested;delete r._manualVi;if(r.viMode==='auto')r._suggested=true;else r._manualVi=true;}));}if(o.record)restoreViModes();
 let rangeDraft=null,identityLocked=!!o.record&&!(external(d)&&ownProducer(d.producer)),notice='',busy=false,dirty=!o.record,closed=false,areaOpen=!d.area,query='',editVi=new Set();
 // O DOM de entrada é reconstruído ao editar áreas/intervalos. O atualizador
 // consulta o estado real deste formulário, não referências a inputs antigos.
 root.setAttribute('data-vitra-report-draft','');
 root.vitraReportHasUnsavedChanges=()=>!closed&&(busy||dirty||!!rangeDraft);
 function releaseUpdateGuard(){root.removeAttribute('data-vitra-report-draft');delete root.vitraReportHasUnsavedChanges;}
 const canWrite=()=>typeof o.canWrite==='function'?o.canWrite():o.canWrite!==false;const canCreate=()=>typeof o.canCreate==='function'?o.canCreate():canWrite();const canExport=()=>typeof o.canExport==='function'?o.canExport():o.canExport!==false;
 const selected=()=>!external(d)?areas.find(a=>String(a.area)===String(d.area)&&(!d.cycleId||String(a.cycleId)===String(d.cycleId))&&(!d.poda||iso(a.poda)===iso(d.poda))):undefined;
 const harvest=a=>a?(a.harvestDate||a.expectedHarvestDate||a.colheita||a.dataColheita||a.prevColheita||a.cycleHarvest||''):(d.harvestDate||'');
 const normalized=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const conditionNames=a=>Array.isArray(a?.conditions)&&a.conditions.filter(Boolean).length?[...new Set(a.conditions.filter(Boolean).map(String))]:({arra15:['Madura','Verde'],sugarcrisp:['Madura','Verde'],brsvitoria:['Negra','Vermelha'],vitoria:['Negra','Vermelha'],arracherry:['Vermelha','Rosado'],itum9:['Vermelha','Rosado'],brsisis:['Vermelha','Rosado'],sweetglobe:['Âmbar','Verde'],autumncrisp:['Madura','Verde']}[normalized(a?.variety)]||['Amostra geral']);
 const makeGroups=a=>conditionNames(a).map(condition=>({condition,rows:[]}));const hasPlan=()=>d.groups.length>0&&d.groups.every(g=>g.rows.length>0);
 const varieties=()=>[...new Set([...(Array.isArray(o.varieties)?o.varieties:[]),...areas.map(a=>a.variety),d.variety].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
 const rowHasReadings=r=>String(r.brix??'').trim()||String(r.vf??'').trim()||r._manualVi;const hasReadings=g=>g.rows.some(rowHasReadings);
 const validCount=g=>g.rows.reduce((n,r)=>{try{calculate(r,d.factor);return n+1;}catch{return n;}},0);
 const numericText=v=>typeof v==='number'?v.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:12,useGrouping:false}):v??'';
 const streetNext=i=>String(1+i*8).padStart(2,'0')+' a '+String(8+i*8).padStart(2,'0');
 const dirtyUpdate=(el,k,v)=>{if(!canWrite())return;el[k]=v;dirty=true;};
 function status(message){notice=message;const n=root.querySelector('[data-notice]');if(n)n.textContent=message;}
 const searchMatches=entered=>{const q=normalized(entered).toUpperCase();return q?areas.map((a,i)=>({a,i})).filter(({a})=>String(a.area).toUpperCase().includes(q)).sort(({a},{a:b})=>Number(String(b.area).toUpperCase()===q)-Number(String(a.area).toUpperCase()===q)||Number(iso(b.poda)<=d.date)-Number(iso(a.poda)<=d.date)||String(iso(b.poda)).localeCompare(String(iso(a.poda)))):[]};
 const identityReady=()=>!areaOpen&&!!d.area&&!!d.variety&&(external(d)?!!String(d.producer||'').trim()&&!ownProducer(d.producer):/^\d{2,4}[A-Z]$/.test(String(d.area))&&!!d.cycleId&&!!d.poda&&age(d.date,d.poda)>=0);
 const producerIssue=()=>ownProducer(d.producer)?'EXPOFRUT é produtor próprio. Selecione a válvula completa na lista da fazenda.':!String(d.producer||'').trim()?'Informe o nome do produtor externo.':'';
 function areaOptions(){
  const entered=query.trim(),q=entered.toUpperCase().replace(/\s/g,'');if(!q)return '<p class="vt-search-hint">Digite o código da válvula.</p>';
  const matches=searchMatches(entered);
  const found=matches.slice(0,6).map(({a,i})=>'<button type="button" class="vt-result-option" data-act="choose-area" data-area-index="'+i+'"><strong>'+esc(a.area)+'</strong><span>'+esc(a.variety)+' · EXPOFRUT</span><b aria-hidden="true">›</b></button>').join('');
  const other=entered.length<=40&&!/[\u0000-\u001f\u007f]/.test(entered)?'<button type="button" class="vt-result-option vt-external-option" data-act="choose-external"><strong>'+esc(entered)+'</strong><span>Outro produtor · avaliação externa</span><b aria-hidden="true">›</b></button>':'';
  const exact=matches.some(({a})=>String(a.area).toUpperCase()===q);const hint=matches.length>6?'<p class="vt-search-hint">Digite mais caracteres para filtrar.</p>':'';const reminder=matches.length&&!exact?'<p class="vt-identity-error" role="status">Código incompleto. Selecione a válvula completa da fazenda abaixo.</p>':!matches.length?'<p class="vt-identity-error" role="status">Válvula não localizada na fazenda. Confira o código; prossiga somente se for de produtor externo.</p>':'';return reminder+found+hint+(other?'<div class="vt-external-separate">'+other+'</div>':'');
 }
 function resetSampling(variety){d.groups=variety?makeGroups({variety}):[];rangeDraft=null;editVi.clear();}
 function beginExternal(valve){
  if(identityLocked||!canWrite())return false;
  if(d.groups.some(hasReadings)&&!confirm('Alterar a origem da avaliação? As leituras não salvas serão reiniciadas.'))return false;
  const oldExternal=external(d),same=oldExternal&&String(d.area)===String(valve);if(same){areaOpen=false;query='';render();return true;}
  const previousProducer=oldExternal?d.producer:'',previousVariety=oldExternal?d.variety:'';
  clearAssociation(d);Object.assign(d,{area:valve,producer:previousProducer,variety:previousVariety});resetSampling(previousVariety);dirty=true;areaOpen=false;query='';render();root.querySelector('[data-field="producer"]')?.focus();return true;
 }
 function identificationHTML(){
  const a=selected(),producer=d.producer||'',isExternal=external(d);
  const valve='<div class="vt-area-line"><span class="vt-label">Válvula</span>'+(d.area?'<div class="vt-area-selected"><strong>'+esc(d.area)+'</strong>'+(!isExternal?'<span>'+esc(d.variety)+'</span>':'')+(!identityLocked&&canWrite()?'<button type="button" class="vt-text" data-act="area-search">Alterar</button>':'')+'</div>':'')+(areaOpen?'<div class="vt-search"><input type="search" data-field="area-query" value="'+esc(query)+'" maxlength="40" autocomplete="off" placeholder="Pesquisar válvula" aria-label="Pesquisar válvula" aria-controls="vt-area-results" aria-invalid="'+String(!!query.trim()&&!searchMatches(query).some(({a})=>normalized(a.area)===normalized(query)))+'"><div id="vt-area-results" data-area-results>'+areaOptions()+'</div></div>':'')+'</div>';
  if(!d.area)return valve;
  if(isExternal)return valve+'<div class="vt-external-fields"><label>Produtor<input data-field="producer" maxlength="100" value="'+esc(producer)+'" autocomplete="off" aria-invalid="'+ownProducer(producer)+'" aria-describedby="vt-producer-issue"><small id="vt-producer-issue" class="vt-identity-error" data-producer-issue '+(!producerIssue()?'hidden':'')+'>'+esc(producerIssue())+'</small></label><label>Variedade<select data-field="external-variety"><option value="">Selecionar variedade</option>'+varieties().map(v=>'<option value="'+esc(v)+'" '+(d.variety===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label></div>';
  const meta='<div class="vt-meta vt-own-meta"><span class="vt-own-producer" data-own-producer>Produtor <b>EXPOFRUT</b></span><span>Poda <b>'+esc(date(d.poda)||'—')+'</b></span><span>Idade <b data-age>'+esc(age(d.date,d.poda)??'—')+' dias</b></span><span>Previsão de colheita <b data-harvest>'+esc(date(iso(harvest(a)))||'—')+'</b></span>'+((a?.harvestStartDate||d.harvestStartDate)?'<span>Início real da colheita <b>'+esc(date(iso(a?.harvestStartDate||d.harvestStartDate)))+'</b></span>':'')+'</div>';
  return valve+meta;
 }
 function refreshMeta(){const dateDisplay=root.querySelector('[data-date-display]');if(dateDisplay)dateDisplay.textContent=date(d.date);const n=root.querySelector('[data-age]');if(n)n.textContent=(age(d.date,d.poda)??'—')+' dias';const h=root.querySelector('[data-harvest]');if(h)h.textContent=date(iso(harvest(selected())))||'—';}
 function refreshRow(g,i){
  const r=d.groups[g]?.rows[i],host=root.querySelector('[data-row="'+g+'-'+i+'"]');if(!r||!host)return;
  const el=host.querySelector('[data-result]'),vi=host.querySelector('[data-vi-display]');
  if(vi)vi.textContent='Inicial '+(Number.isFinite(num(r.vi))?numericText(num(r.vi))+' mL':'—')+(r._manualVi&&num(r.vi)===0?' · Zerada':'');
  if(!el)return;
  try{const v=calculate(r,d.factor);el.innerHTML='<span>Gasto <b>'+esc(fmtBrix(v.vg))+' mL'+'</b></span><span>Acidez <b title="'+esc(fmtBrix(v.att))+'">'+esc(fmtAcidez(v.att))+'</b></span><span>Ratio <b title="'+esc(fmt(v.ratio,2))+'">'+esc(fmt(v.ratio,0))+'</b></span>';host.classList.add('vt-complete');}
  catch(err){const complete=['brix','vi','vf'].every(k=>String(r[k]??'').trim());const bad=Number.isFinite(num(r.vf))&&Number.isFinite(num(r.vi))&&num(r.vf)<=num(r.vi);el.innerHTML='<span class="vt-pending">'+esc(bad?'Final ≤ inicial. Zerou a bureta? Ajuste a leitura inicial.':complete?err.message:'Aguardando leituras')+'</span>';host.classList.remove('vt-complete');}
  const count=root.querySelector('[data-group-count="'+g+'"]');if(count)count.textContent=validCount(d.groups[g])+' / '+d.groups[g].rows.length+' completas';const viInput=host.querySelector('input[data-k="vi"]');if(viInput&&document.activeElement!==viInput)viInput.value=numericText(r.vi);
 }
 function refreshAll(){d.groups.forEach((g,gi)=>g.rows.forEach((_,i)=>refreshRow(gi,i)));}
 function nextRow(g,i){if(d.groups[g]?.rows[i+1])return [g,i+1];for(let k=g+1;k<d.groups.length;k++)if(!d.groups[k].skipped&&d.groups[k].rows.length)return [k,0];return null;}function priorRow(g,i){if(d.groups[g]?.rows[i-1])return d.groups[g].rows[i-1];for(let k=g-1;k>=0;k--)if(!d.groups[k].skipped&&d.groups[k].rows.length)return d.groups[k].rows.at(-1);return null;}
 function propagate(g,i){
  const next=nextRow(g,i);if(!next)return;const prev=d.groups[g].rows[i],r=d.groups[next[0]].rows[next[1]];
  if(r._manualVi)return;
  if(r._suggested||!String(r.vi??'').trim()){
    r.vi=Number.isFinite(num(prev.vf))?numericText(num(prev.vf)):'';r._suggested=true;refreshRow(...next);
  }
 }
 function manualize(g,i,v){const r=d.groups[g].rows[i];r.vi=v;r._manualVi=true;delete r._suggested;dirty=true;refreshRow(g,i);}
 function rowHTML(r,gi,i){
  const ix=gi+'-'+i,attrs=' data-g="'+gi+'" data-i="'+i+'"';
  return '<div class="vt-row" data-row="'+ix+'"><div class="vt-row-main"><div class="vt-street vt-street-fixed"><span>Rua</span><strong>'+esc(r.street)+'</strong></div><label>Brix (°Bx)<input'+attrs+' inputmode="decimal" data-k="brix" value="'+esc(numericText(r.brix))+'" autocomplete="off" placeholder="0,0"></label><label>Final (mL)<input'+attrs+' inputmode="decimal" data-k="vf" value="'+esc(numericText(r.vf))+'" autocomplete="off" placeholder="0,0"></label></div><div class="vt-row-bottom"><button type="button" class="vt-vi" data-act="edit-vi"'+attrs+' aria-expanded="'+editVi.has(ix)+'"><span data-vi-display>Inicial '+esc(numericText(r.vi)||'—')+(numericText(r.vi)?' mL':'')+'</span> <span aria-hidden="true">✎</span></button><button type="button" class="vt-text" data-act="zero"'+attrs+'>Zerar</button><small data-result></small></div>'+(editVi.has(ix)?'<div class="vt-vi-editor"><label>Leitura inicial (mL)<input'+attrs+' data-k="vi" inputmode="decimal" autocomplete="off" value="'+esc(numericText(r.vi))+'" placeholder="0,0"></label><button type="button" class="vt-text" data-act="auto-vi"'+attrs+'>Usar leitura anterior</button><button type="button" class="vt-text" data-act="edit-vi"'+attrs+'>Concluir</button></div>':'')+'</div>';
 }
 function planChoiceHTML(){if(rangeDraft)return rangesHTML();return '<section class="vt-card vt-sampling-plan"><div class="vt-heading"><h3>Plano de amostragem</h3><span class="vt-plan-label">Escolha necessária</span></div><p>Defina quantos intervalos de ruas desejar e os pontos de cada um.</p><div class="vt-plan-options"><button type="button" class="vt-plan-choice is-custom" data-act="range-open"><span class="vt-plan-symbol" aria-hidden="true">≡</span><span><strong>Definir intervalos</strong><small>Escolha a rua inicial, final e os pontos</small></span><b aria-hidden="true">›</b></button><button type="button" class="vt-plan-choice" data-act="range-preset"><span class="vt-plan-symbol" aria-hidden="true">▦</span><span><strong>Usar padrão</strong><small>Ruas 1 a 40, de 8 em 8 · sem pontos</small></span><b aria-hidden="true">›</b></button></div></section>'+rangesHTML();}
 function rangeControlsHTML(){return '<div class="vt-plan-toolbar"><button type="button" class="vt-light" data-act="range-open"><span aria-hidden="true">✎</span> Editar intervalos</button><button type="button" class="vt-primary" data-act="range-append"><span aria-hidden="true">+</span> Adicionar intervalo</button></div>';}
 function rangesHTML(){if(!rangeDraft)return '';return '<section class="vt-card vt-range-editor" tabindex="-1"><div class="vt-heading"><h3>Intervalos de ruas</h3><small>Mesmo plano para todas as condições.</small></div><p class="vt-range-empty">Rua final opcional: em branco, avalia somente a rua inicial.</p><div class="vt-range-rows">'+rangeDraft.map((r,i)=>'<div class="vt-range-item"><div class="vt-range-item-head"><span class="vt-range-type">Intervalo '+(i+1)+'</span><button type="button" class="vt-icon" data-act="range-remove" data-range-index="'+i+'" aria-label="Retirar intervalo '+(i+1)+'">×</button></div><div class="vt-range-row"><label>Rua inicial<input data-range="'+i+'" data-range-k="start" type="text" inputmode="numeric" pattern="[0-9]*" value="'+esc(r.start)+'" maxlength="4"></label><label>Rua final<input data-range="'+i+'" data-range-k="end" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="Opcional" value="'+esc(r.end)+'" maxlength="4"></label><label>Pontos<select data-range="'+i+'" data-range-k="points">'+[0,1,2,3,4,5].map(n=>'<option '+(n===Number(r.points)?'selected ':'')+'value="'+n+'">'+(n===0?'Nenhum':n)+'</option>').join('')+'</select></label></div></div>').join('')+'</div><button type="button" class="vt-light vt-range-add" data-act="range-add">+ Adicionar intervalo</button><p class="vt-range-error" data-range-error role="alert"></p><div class="vt-range-actions"><button type="button" class="vt-light" data-act="range-cancel">Cancelar</button><button type="button" class="vt-primary" data-act="range-apply" '+(!rangeDraft.length?'disabled':'')+'>Aplicar intervalos</button></div></section>'; }

 function applyRanges(){
  const normalized=normalizeRanges(rangeDraft),labels=labelsFor(normalized);if(labels.length*d.groups.length>500)throw Error('Limite total de 500 amostras por avaliação.');
  const sources=new Map(),corrected=new Map(),claimed=new Set();
  normalized.forEach((r,ix)=>{const orig=rangeDraft[ix],start=orig.originalStart,end=orig.originalEnd;
   for(let i=0;i<Math.max(r.points,1);i++){const point=r.points?i+1:0,newKey=streetKey(streetLabel(r.start,r.end,i+1,r.points));
    if(start==null||end==null)continue;const oldKey=[start,end,point].join(':');if(claimed.has(oldKey))throw Error('Intervalo de origem duplicado.');
    claimed.add(oldKey);sources.set(newKey,oldKey);if(newKey!==oldKey)corrected.set(oldKey,newKey);
   }
  });
  const existing=d.groups.flatMap(g=>g.rows).filter(rowHasReadings),transfer=existing.filter(r=>corrected.has(streetKey(r.street))),lost=existing.filter(r=>!claimed.has(streetKey(r.street)));
  if(transfer.length&&!confirm('Você corrigiu os limites de um intervalo com '+transfer.length+' leitura(s) preenchida(s). Confirme somente se essas leituras correspondem de fato ao novo intervalo. Caso não correspondam, cancele e crie outro intervalo.'))return false;
  if(lost.length&&!confirm('A configuração remove '+lost.length+' leitura(s) preenchida(s), pertencentes a intervalos ou pontos retirados. Confirma descartar somente essas leituras?'))return false;
  let previous=null;for(const g of d.groups){const old=new Map(g.rows.map(r=>[streetKey(r.street),r]));g.rows=labels.map(street=>{const key=streetKey(street),prior=old.get(sources.get(key));let r=prior?{...prior,street:key===streetKey(prior.street)?prior.street:street}:{...rowBlank(street),_suggested:true};if(!r._manualVi){r.vi=previous?Number.isFinite(num(previous.vf))?numericText(num(previous.vf)):'':'0,0';r._suggested=true;}if(!g.skipped)previous=r;return r;});}
  rangeDraft=null;editVi.clear();dirty=true;return true;
 }
 function render(){
  if(closed)return;
  
  root.innerHTML='<div class="vt">'+(o.sharedHeader?'':'<header class="vt-standalone-head"><button type="button" data-act="back" aria-label="Voltar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button><div><small>VITRA · RELATÓRIOS</small><h2>Análise de Brix e Acidez</h2></div><button type="button" data-act="home" aria-label="Tela inicial"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7M5.5 9v11h13V9M9.5 20v-6h5v6"/></svg></button></header>')+'<div class="vt-guidance"><span class="vt-lab-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v7l-6 9a1.3 1.3 0 001.1 2h13.8a1.3 1.3 0 001.1-2l-6-9V3M7.2 16h9.6"/></svg></span><p class="vt-lead">Bureta em mL: use vírgula ou ponto para decimais. Após reabastecer, toque em Zerar na próxima amostra. Brix com uma casa automática.'+(external(d)?'<span class="vt-homologacao">Avaliação externa: somente no histórico.</span>':'')+'</p></div><div class="vt-notice" role="status" data-notice>'+esc(notice)+'</div><fieldset '+(!canWrite()?'disabled':'')+'><section class="vt-card vt-identity"><div class="vt-heading"><h3>Identificação</h3><label class="vt-date">Data da análise<span class="vt-date-control"><b data-date-display>'+esc(date(d.date))+'</b><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/></svg><input type="date" lang="pt-BR" aria-label="Data da análise" data-field="date" value="'+esc(d.date)+'"></span></label></div>'+identificationHTML()+'</section>'+(identityReady()?(hasPlan()?'<div class="vt-heading vt-section-title"><h3>Amostras por condição</h3>'+'</div>'+((canWrite()&&!rangeDraft)?rangeControlsHTML():'')+rangesHTML()+d.groups.map((g,gi)=>'<section class="vt-card vt-group '+(g.skipped?'vt-skipped':'')+'"><div class="vt-heading vt-group-header"><strong class="vt-condition">'+esc(g.condition)+'</strong><span class="vt-sample-count" data-group-count="'+gi+'">'+(g.skipped?'Não avaliada':validCount(g)+' / '+g.rows.length+' completas')+'</span>'+(!identityLocked&&d.groups.length>1?'<button type="button" class="vt-text vt-skip" data-act="skip-group" data-g="'+gi+'">'+(g.skipped?'Reativar':'Não avaliar')+'</button>':'')+'</div>'+(!g.skipped?g.rows.map((r,i)=>rowHTML(r,gi,i)).join(''):'<p class="vt-skip-note">Amostra indisponível. Condição será registrada como não avaliada.</p>')+'</section>').join(''):planChoiceHTML()):'<p class="vt-search-hint">Selecione a válvula e a variedade para definir o plano de amostragem.</p>')+'<section class="vt-card vt-observation"><h3>Observação de campo <span>Opcional</span></h3><textarea data-field="observation" maxlength="2000" rows="2" aria-label="Observação de campo">'+esc(d.observation)+'</textarea><details class="vt-method" '+(!d.factorConfirmed&&canWrite()?'open':'')+'><summary>Método laboratorial</summary><small>Fator: '+esc(fmt(num(d.factor),2))+' · VG = VF − VI · ATT = VG × fator · Ratio = Brix ÷ ATT.</small>'+(!d.factorConfirmed&&canWrite()?'<label class="vt-confirm"><input type="checkbox" data-field="factor-confirmed"> Confirmo o fator do método vigente do laboratório.</label>':'<small>Fator confirmado.</small>')+'</details></section></fieldset>'+(identityReady()&&hasPlan()?'<div class="vt-actions">'+(canWrite()?'<button type="button" data-act="save" class="vt-primary">Salvar avaliação</button>':'')+(identityLocked&&canCreate()?'<button type="button" data-act="new" class="vt-new-report"><span aria-hidden="true">+</span> Nova avaliação</button>':'')+'<button type="button" data-act="preview" class="vt-light">Ver prévia</button>'+(canExport()?'<button type="button" data-act="pdf" class="vt-light">PDF</button><button type="button" data-act="png" class="vt-light">Imagem</button>':'')+'</div>':'')+'<div data-export-notice class="vt-export-notice" role="status"></div><div data-preview class="vt-preview"></div></div>';
  refreshAll();
 }
 function formatNumeric(el,e){
  let raw=el.value;if(!raw.trim()){delete el.dataset.decimal;return '';}
  if(el.dataset.k==='vi'||el.dataset.k==='vf'){
   // Whole mL unless a decimal separator was explicitly entered; no silent rescaling.
   return raw.replace('.',',').replace(/^,/,'0,');
  }
  const paste=e.inputType==='insertFromPaste'||(String(e.data||'').length>1);
  if((e.data===','||e.data==='.')&&el.dataset.decimal!=='1'){
   const before=raw.slice(0,-1).replace(/\D/g,'').replace(/^0+(?=\d)/,'')||'0';el.dataset.decimal='1';return before+',';
  }
  if(paste&&/[.,]/.test(raw)&&Number.isFinite(num(raw))){el.dataset.decimal='1';return raw.replace('.',',');}
  if(el.dataset.decimal==='1'&&/^\d+(?:[.,]\d*)?$/.test(raw))return raw.replace('.',',');
  if(/^[\d,.]+$/.test(raw)){const ds=raw.replace(/\D/g,'').replace(/^0+(?=\d)/,'').padStart(2,'0');return ds.slice(0,-1)+','+ds.slice(-1);}
  return raw;
 }
 function input(e){
  const el=e.target,k=el.dataset.k,field=el.dataset.field;if(!canWrite())return;
  if(el.dataset.range!==undefined&&rangeDraft){const r=rangeDraft[+el.dataset.range],k=el.dataset.rangeK;if(r&&['start','end','points'].includes(k))r[k]=el.value;return;}if(field==='area-query'){query=el.value;el.setAttribute('aria-invalid',String(!!query.trim()&&!searchMatches(query).some(({a})=>normalized(a.area)===normalized(query))));const r=root.querySelector('[data-area-results]');if(r)r.innerHTML=areaOptions();return;}
  if(field==='producer'){if(!external(d))return;const before=identityReady(),caret=el.selectionStart;dirtyUpdate(d,field,el.value);if(before!==identityReady()){render();const target=root.querySelector('[data-field="producer"]');target?.focus({preventScroll:true});try{target?.setSelectionRange(caret,caret)}catch{}}else{el.setAttribute('aria-invalid',String(ownProducer(d.producer)));const err=root.querySelector('[data-producer-issue]');if(err){err.textContent=producerIssue();err.hidden=!producerIssue();}}return;}
  if(field==='external-variety'){const value=el.value;if(value!==d.variety){if(d.groups.some(hasReadings)&&!confirm('Alterar a variedade? As leituras preenchidas serão reiniciadas.')){el.value=d.variety;return;}d.variety=value;resetSampling(value);dirty=true;render();}return;}if(field==='factor-confirmed'){d.factorConfirmed=el.checked;dirty=true;return;}
  if(field){dirtyUpdate(d,field,el.value);if(field==='date'){refreshMeta();const r=root.querySelector('[data-area-results]');if(r)r.innerHTML=areaOptions();}return;}
  if(!['brix','vi','vf'].includes(k))return;const g=+el.dataset.g,i=+el.dataset.i;
  if(['brix','vi','vf'].includes(k)){const v=formatNumeric(el,e);if(v!==el.value){el.value=v;try{el.setSelectionRange(v.length,v.length);}catch{}}}
  el.dataset.lastValid=el.value;if(k==='vi'){manualize(g,i,el.value);return;}
  dirtyUpdate(d.groups[g].rows[i],k,el.value);refreshRow(g,i);if(k==='vf')propagate(g,i);
 }
 function blurNumeric(e){const el=e.target,k=el.dataset.k;if(!['vi','vf'].includes(k)||!canWrite())return;const g=+el.dataset.g,i=+el.dataset.i,r=d.groups[g]?.rows[i];if(!r||!Number.isFinite(num(el.value))||Math.abs(num(el.value)*1000-Math.round(num(el.value)*1000))>1e-7)return;const v=numericText(num(el.value));el.value=v;r[k]=v;refreshRow(g,i);if(k==='vf')propagate(g,i);}
 function exportStatus(message){status(message);const n=root.querySelector('[data-export-notice]');if(n){n.textContent=message;n.scrollIntoView({block:'nearest'});}}
 function navigate(act){if(closed||busy)return false;if(dirty&&canWrite()&&(d.area||d.observation||rangeDraft||d.groups.some(hasReadings))&&!confirm('Há alterações não salvas. Sair desta avaliação?'))return false;closed=true;releaseUpdateGuard();root.removeEventListener('input',input);root.removeEventListener('focusout',blurNumeric);root.removeEventListener('click',action);(act==='home'?o.onHome||o.onBack:o.onBack)?.();return true;}
 async function action(e){
  const b=e.target.closest('[data-act]');if(!b||!root.contains(b)||busy)return;const act=b.dataset.act,g=+b.dataset.g,i=+b.dataset.i;
  if(act==='back'||act==='home'){navigate(act);return;} if(act==='new'){if(!canCreate())return;if(dirty&&!confirm('Há alterações não salvas. Começar uma nova avaliação sem salvá-las?'))return;d=fresh();identityLocked=false;rangeDraft=null;areaOpen=true;query='';editVi.clear();dirty=true;notice='';o.onNew?.();render();root.scrollIntoView({block:'start'});return;}
  if(['range-preset','range-open','range-append','range-add','range-remove','range-cancel','range-apply'].includes(act)){if(!canWrite())return;try{
   if(rangeDraft)root.querySelectorAll('[data-range][data-range-k]').forEach(el=>{const r=rangeDraft[+el.dataset.range];if(r)r[el.dataset.rangeK]=el.value;});
   const blank=()=>({start:'',end:'',points:0});
   if(act==='range-preset'){rangeDraft=standardRanges();if(!applyRanges())return;}
   else if(act==='range-open'||act==='range-append'){if(!rangeDraft)rangeDraft=rangesFromRows(d.groups.find(g=>!g.skipped)?.rows||[]);if(act==='range-append'||!rangeDraft.length)rangeDraft.push(blank());}
   else if(act==='range-add'){if(!rangeDraft)return;rangeDraft.push(blank());}
   else if(act==='range-remove'){rangeDraft.splice(+b.dataset.rangeIndex,1);}
   else if(act==='range-cancel')rangeDraft=null;
   else if(!applyRanges())return;
   render();if(['range-open','range-append','range-add'].includes(act)){const ed=root.querySelector('.vt-range-editor');(act==='range-open'?ed:ed?.querySelector('.vt-range-item:last-child'))?.scrollIntoView({block:'center',behavior:'auto'});}
  }catch(err){status(err.message);const n=root.querySelector('[data-range-error]');if(n){n.textContent=err.message;n.scrollIntoView({block:'nearest'});}}return;}
  if(act==='area-search'){if(!canWrite()||identityLocked)return;areaOpen=!areaOpen;query=areaOpen?String(d.area||''):'';render();root.querySelector('[data-field="area-query"]')?.focus();return;}
  if(act==='choose-external'){const entered=query.trim();if(searchMatches(entered).length&&!confirm('Esta busca encontrou válvulas da EXPOFRUT. Registrar exclusivamente como área de outro produtor?'))return;if(entered&&entered.length<=40&&!/[\u0000-\u001f\u007f]/.test(entered))beginExternal(entered);return;}
  if(act==='choose-area'){
   if(!canWrite()||identityLocked)return;const ar=areas[+b.dataset.areaIndex];if(!ar)return;
   if(iso(ar.poda)>d.date){status('A poda do ciclo é posterior à data da análise. Confira a data.');return;}
   const change=external(d)||String(d.area)!==String(ar.area)||String(d.cycleId)!==String(ar.cycleId);
   const repair=change&&external(d)&&ownProducer(d.producer)&&normalized(d.variety)===normalized(ar.variety)&&d.groups.some(hasReadings);
   if(repair&&!confirm('Confirma que todas as leituras já lançadas pertencem à válvula '+ar.area+'? As medições serão preservadas.'))return;
   if(change&&!repair&&d.area&&d.groups.some(hasReadings)&&!confirm('Trocar para outra área ou ciclo? Isso reinicia as leituras deste rascunho. Confirme somente se realmente deseja descartar as leituras não salvas.'))return;
   if(change&&!repair){d.groups=makeGroups(ar);editVi.clear();rangeDraft=null;}
   delete d.origin;Object.assign(d,{area:ar.area,variety:ar.variety,poda:iso(ar.poda),cycleId:ar.cycleId||'',producer:'EXPOFRUT',harvestDate:iso(harvest(ar)),harvestStartDate:iso(ar.harvestStartDate)});dirty=true;areaOpen=false;query='';render();return;

  }
  if(['skip-group','zero','edit-vi','auto-vi'].includes(act)){
   if(!canWrite())return;
   const key=g+'-'+i;
   if(act==='edit-vi'){if(editVi.has(key))editVi.delete(key);else editVi.add(key);render();if(editVi.has(key))root.querySelector('[data-row="'+key+'"] [data-k="vi"]')?.focus();return;}
   dirty=true;
   if(act==='skip-group'){
    if(identityLocked)return;const group=d.groups[g];if(!group)return;
    if(!group.skipped){if(hasReadings(group)){status('Esta condição já possui leituras. Nenhuma será descartada.');return;}if(d.groups.filter(x=>!x.skipped).length<=1){status('Pelo menos uma condição deve ser avaliada.');return;}if(!confirm('A amostra desta condição está indisponível? Registrar como não avaliada?'))return;group.skipped=true;}
    else group.skipped=false;
    let prev=null;d.groups.filter(x=>!x.skipped).forEach(x=>x.rows.forEach(r=>{if(!r._manualVi&&(r._suggested||!String(r.vi??'').trim()||r===x.rows[0])){r.vi=prev?Number.isFinite(num(prev.vf))?numericText(num(prev.vf)):'':'0,0';r._suggested=true;}prev=r;}));editVi.clear();
   }
   else if(act==='zero'){manualize(g,i,'0,0');}
   else if(act==='auto-vi'){const r=d.groups[g].rows[i],prior=priorRow(g,i);r._manualVi=false;r._suggested=true;r.vi=prior&&Number.isFinite(num(prior.vf))?numericText(num(prior.vf)):!prior?'0,0':'';}
   render();return;
  }
  busy=true;b.disabled=true;try{
   if(['pdf','png'].includes(act)&&(!canExport()||(typeof o.verifyExport==='function'&&!await o.verifyExport())))throw Error('Exportação não autorizada.');
   if(!d.factorConfirmed&&['save','pdf','png'].includes(act))throw Error('Confirme primeiro o fator do método de titulação utilizado no laboratório.');
   if(!identityReady())throw Error('Corrija a identificação da válvula e do produtor antes de continuar.');
   if(rangeDraft||!hasPlan())throw Error('Defina e aplique o plano de amostragem antes de continuar.');const skipped=d.groups.filter(g=>g.skipped).map(g=>g.condition);const skipNote=skipped.length?'Condição não avaliada (amostra indisponível): '+skipped.join(', ')+'.':'';const record=validate({...d,observation:[d.observation,skipNote].filter(Boolean).join('\n'),groups:d.groups.filter(g=>!g.skipped)});record.groups.forEach(x=>x.rows.forEach(r=>{r.viMode=r._suggested&&!r._manualVi?'auto':'manual';delete r._suggested;delete r._manualVi;}));
   if(act==='save'||(dirty&&canWrite()&&['pdf','png'].includes(act))){if(!canWrite()||typeof o.onSave!=='function')throw Error('Salvamento não autorizado.');const result=await o.onSave(record);if(result===false)throw Error('O salvamento não foi confirmado.');d=result?.record?copy(result.record):result?.id?copy(result):record;restoreViModes();dirty=false;identityLocked=true;areaOpen=false;render();status(result?.message||(result?.pending||result?.synced===false?'Avaliação salva offline; aguardando sincronização.':'Avaliação salva.'));}
   // PDF e imagem continuam salvando antes desta verificação. Se houver uma
   // publicação mais recente, nenhum artefato obsoleto sai; o registro não se perde.
   if(['preview','pdf','png'].includes(act)){
    try{await window.VitraUpdates?.ensureReportCurrent?.();}catch(err){root.querySelector('[data-preview]')?.replaceChildren();throw err;}
   }
   if(act==='preview'){const box=root.querySelector('[data-preview]');box.replaceChildren(...pages(record,false).map(p=>p.canvas));box.scrollIntoView({block:'nearest'});}
   else if(act==='pdf'){if(!canExport())throw Error('Exportação não autorizada.');const name='VITRA-titulacao-'+record.area.replace(/[^A-Za-z0-9_-]/g,'-')+'-'+record.date+'.pdf';const result=await download(pdf(record),name);exportStatus(result);}
   else if(act==='png'){if(!canExport())throw Error('Exportação não autorizada.');const blobs=await png(record),names=blobs.map((_,i)=>'VITRA-titulacao-'+record.area.replace(/[^A-Za-z0-9_-]/g,'-')+'-'+record.date+(blobs.length>1?'-'+(i+1):'')+'.png');for(let i=0;i<blobs.length;i++){const result=await download(blobs[i],names[i]);exportStatus(result);if(result.includes('cancelado'))break;}}
  }catch(err){const msg=err.message||'Não foi possível concluir a ação.';if(['preview','pdf','png'].includes(act))exportStatus(msg);else status(msg);}finally{busy=false;b.disabled=false;}
 }
 root.addEventListener('input',input);root.addEventListener('focusout',blurNumeric);root.addEventListener('click',action);render();return {getRecord:()=>copy(d),navigate,refreshPermissions:()=>render(),destroy(){closed=true;releaseUpdateGuard();root.removeEventListener('input',input);root.removeEventListener('focusout',blurNumeric);root.removeEventListener('click',action);root.replaceChildren();}};
}
Object.assign(api,{mount,labelsFor,rangesFromRows,normalizeRanges,calculate,validate,pdf,png,pages,download,age});globalThis.VitraTitulacao=api;
})();

