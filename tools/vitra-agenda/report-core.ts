// Calculations and validation are deterministic and shared by all clients.
export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function canonicalType(v){return v==='degrana-caixa'?'caixas':v==='degrana-contentor'?'contentores':v;}
const string=(v,max=100,required=true)=>{
  if(typeof v!=='string'||v.trim().length>max||(required&&!v.trim())||/[\u0000-\u001f]/.test(v))throw Error('Texto inválido.');
  return v.trim();
};
function num(v,min,max,places=3){
  if(typeof v!=='number'&&!(typeof v==='string'&&/^\d+(?:[.,]\d+)?$/.test(v)))throw Error('Leitura numérica inválida.');
  const n=Number(typeof v==='string'?v.replace(',','.'):v);
  if(!Number.isFinite(n)||n<min||n>max||Math.abs(n*10**places-Math.round(n*10**places))>1e-7)throw Error('Leitura fora da faixa ou precisão inválida.');
  return n;
}
const ownProducer=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toUpperCase()==='EXPOFRUT';
export function normalizeTitulacao(p,id){
  if(!p||typeof p!=='object'||Array.isArray(p))throw Error('Relatório inválido.');
  const isExternal=p.origin==='external';
  if(p.origin!=null&&!['internal','external'].includes(p.origin))throw Error('Origem inválida.');
  const area=isExternal?string(p.area,40):string(p.area,40).toUpperCase(),date=string(p.date,10);
  let cycleId=null,poda=null,age=null;
  if(isExternal){
    if(p.cycleId||p.poda||p.age!=null)throw Error('Avaliação externa não deve ter ciclo, poda ou idade.');
  }else{
    cycleId=string(p.cycleId,128);
    if(!/^\d{2,4}[A-Z]$/.test(area)||!cycleId.startsWith(area+'-')||!/^[-A-Za-z0-9_]+$/.test(cycleId))throw Error('Área ou ciclo inválidos.');
    poda=string(p.poda,10);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(poda)||!Number.isFinite(Date.parse(poda))||new Date(poda).toISOString().slice(0,10)!==poda)throw Error('Poda inválida.');
    age=(Date.parse(date)-Date.parse(poda))/86400000;
    if(!Number.isInteger(age)||age<0||age>1500||num(p.age,0,1500,0)!==age)throw Error('Idade incompatível com a data de poda.');
  }
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Data inválida.');
  if(p.factorConfirmed!==true)throw Error('Confirme o fator do método de titulação.');
  const factor=num(p.factor,0.15,0.15,2), variety=string(p.variety,100),producer=string(p.producer,100),observation=string(String(p.observation??'').replace(/[\r\n\t]+/g,' '),2000,false);
  if(isExternal&&ownProducer(producer))throw Error('EXPOFRUT é produtor próprio. Selecione a válvula completa da fazenda.');
  if(!isExternal&&!ownProducer(producer))throw Error('Área própria exige produtor EXPOFRUT.');
  if(!Array.isArray(p.groups)||!p.groups.length||p.groups.length>50)throw Error('Informe as condições da fruta.');
  let count=0,priorVf=0; const seen=new Set();
  const groups=p.groups.map(g=>{
    const condition=string(g.condition,120);
    if(!Array.isArray(g.rows)||!g.rows.length)throw Error('Informe as ruas.');
    const rows=g.rows.map(r=>{
      if(++count>500)throw Error('Limite de amostras excedido.');
      const street=string(r.street,120),key=JSON.stringify([condition.toLowerCase(),street.toLowerCase().replace(/\s+/g,' ')]);
      if(seen.has(key))throw Error('Rua duplicada na mesma condição.'); seen.add(key);
      const brix=num(r.brix,0,40),vi=num(r.vi,0,1000),vf=num(r.vf,0,1000);
      const vg=(Math.round(vf*1000)-Math.round(vi*1000))/1000;
      if(vg<=0)throw Error('Leitura final deve superar a inicial. Reinicie a bureta quando necessário.');
      const att=Math.round(vg*1000)*15/100000;
      const ratio=brix/att;
      if(r.viMode!==undefined&&!['auto','manual'].includes(r.viMode))throw Error('Modo de leitura inicial inválido.');
      if(r.viMode==='auto'&&vi!==priorVf)throw Error('Leitura inicial automática difere da final anterior.');priorVf=vf;
      return {street,brix,vi,vf,vg,att,ratio,...(r.viMode?{viMode:r.viMode}:{})};
    });
    return {condition,rows};
  });
  return {id,version:1,type:'titulacao',...(isExternal?{origin:'external'}:{}),date,area,cycleId,variety,producer,poda,age,observation,factor,factorConfirmed:true,groups};
}
export function titulationProjection(report){
  const p=report.payload;
  if(!p||!Array.isArray(p.groups)||p.origin==='external')throw Error('Registro não publicável.');
  // Export only the finished readings; titulation-only users cannot view the bureta, audit actors or other report types.
  return {id:report.id,revision:report.revision,updated_at:report.updated_at,area:p.area,cycleId:p.cycleId,date:p.date,variety:p.variety,producer:p.producer,poda:p.poda,age:p.age,observation:p.observation,groups:p.groups.map(g=>({condition:g.condition,rows:g.rows.map(r=>({street:r.street,brix:r.brix,att:r.att,ratio:r.ratio}))}))};
}

export function normalizeDegrana(p,id,type){
  if(!p||typeof p!=='object'||Array.isArray(p)||!p.d||typeof p.d!=='object')throw Error('Registro de degrana inválido.');
  const d=p.d,mode=d.mode,contentor=mode==='contentor';
  if(!['box','class','line','contentor'].includes(mode)||(type==='contentores')!==contentor)throw Error('Tipo incompatível com a avaliação.');
  const date=string(d.date,10);
  if(!/^\d{2}\/\d{2}\/\d{4}$/.test(date))throw Error('Data inválida.');
  const [day,month,year]=date.split('/'),iso=year+'-'+month+'-'+day;
  if(!Number.isFinite(Date.parse(iso))||new Date(iso).toISOString().slice(0,10)!==iso)throw Error('Data inválida.');
  const field=v=>string(String(v??''),120,false);
  if(!Array.isArray(d.lines)||!d.lines.length||d.lines.length>500)throw Error('Linhas inválidas.');
  const classes=['Campesita','Exportação','Extra A','Extra'],seen=new Set();
  let count=0;
  const lines=d.lines.map(l=>{
    const line=num(l.line,1,9999,0),lineNo=l.lineNo==null?undefined:num(l.lineNo,1,999,0),cls=l.cls==null?undefined:field(l.cls);
    if(seen.has(line))throw Error('Linha duplicada.');seen.add(line);
    const n=num(l.count,0,500,0);
    if(!Array.isArray(l.boxes)||l.boxes.length!==n)throw Error('Quantidade incompatível.');
    const boxSeen=new Set();
    const boxes=l.boxes.map((b,i)=>{
      if(++count>500)throw Error('Limite de amostras excedido.');
      const boxNumber=String(b.boxNumber??i+1).padStart(2,'0');
      if(!/^\d{1,3}$/.test(boxNumber)||+boxNumber<1||boxSeen.has(+boxNumber))throw Error('Identificação duplicada ou inválida.');
      boxSeen.add(+boxNumber);const base={boxNumber,cls:field(b.cls),pack:field(b.pack)};
      if(contentor)return {...base,full:num(b.full,0,999,4),empty:num(b.empty,0,999,4),loose:num(b.loose,0,999,4)};
      return {...base,value:num(b.value,0,100,4)};
    });
    return {line,...(lineNo===undefined?{}:{lineNo}),...(cls===undefined?{}:{cls}),count:n,boxes};
  });
  if(!count)throw Error('Avaliação incompleta.');
  const identity=d.identityVersion===1?{identityVersion:1,origin:d.origin,producer:field(d.producer)}:{};
  if(d.identityVersion===1&&(!['internal','external'].includes(identity.origin)||!field(d.area)||!field(d.variety)||!identity.producer||(identity.origin==='internal'&&(!/^\d{2,4}[A-Z]$/.test(field(d.area))||!ownProducer(identity.producer)))||(identity.origin==='external'&&ownProducer(identity.producer))))throw Error('Identificação da área, variedade ou produtor inválida.');
  const safeD={...identity,date,mode,area:field(d.area),variety:field(d.variety),pack:field(d.pack),cls:field(d.cls),selectedClasses:Array.isArray(d.selectedClasses)?d.selectedClasses.map(field):[],selectedLines:Array.isArray(d.selectedLines)?d.selectedLines.map(x=>num(x,1,999,0)):[],lines};
  const groupLabel=l=>contentor?'Contentores':mode==='box'?'Linha '+l.lineNo+' · '+l.cls:mode==='class'?classes[l.line-1]:'Linha '+l.line;
  const active=lines.filter(l=>l.count>0);
  // num() já validou faixa e precisão. Calcular com inteiros evita rejeitar
  // uma degrana exatamente igual à diferença cheio-vazio por erro binário.
  const scale=10000,ticks=v=>Math.round(v*scale);
  const rows=active.flatMap(l=>l.boxes.map(b=>{
    let weight={};
    if(contentor){
      const fullTicks=ticks(b.full),emptyTicks=ticks(b.empty),looseTicks=ticks(b.loose),netTicks=fullTicks-emptyTicks;
      if(!(fullTicks>0&&netTicks>0&&looseTicks<=netTicks))throw Error('Pesos inválidos.');
      weight={full:b.full,empty:b.empty,loose:b.loose,net:netTicks/scale,value:100*looseTicks/netTicks};
    }
    return {...b,...weight,line:l.line,index:b.boxNumber,cls:mode==='box'?l.cls:mode==='class'?groupLabel(l):b.cls||safeD.cls,pack:b.pack||safeD.pack,valid:true};
  }));
  const groups=active.map(l=>({line:l.line,lineNo:l.lineNo,cls:l.cls,label:groupLabel(l),rows:rows.filter(r=>r.line===l.line)}));
  const netTicks=contentor?rows.reduce((s,b)=>s+ticks(b.net),0):0,looseTicks=contentor?rows.reduce((s,b)=>s+ticks(b.loose),0):0;
  const report={mode,contentor,rows,groups,net:netTicks/scale,loose:looseTicks/scale,mean:contentor?100*looseTicks/netTicks:rows.reduce((s,b)=>s+ticks(b.value),0)/scale/rows.length,max:Math.max(...rows.map(b=>b.value)),min:Math.min(...rows.map(b=>b.value))};
  if(!Number.isSafeInteger(p.at)||!Number.isSafeInteger(p.updatedAt)||p.at<0||p.updatedAt<p.at)throw Error('Horário inválido.');
  return {version:1,id,...(typeof p.legacyId==="string"?{legacyId:string(p.legacyId,100)}:{}),at:p.at,updatedAt:p.updatedAt,d:safeD,report};
}


