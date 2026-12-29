/* VITRA · Análise de Brix e Acidez. Framework-free, offline, injectable persistence. */
(() => {
'use strict';
const api={}, esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy=x=>JSON.parse(JSON.stringify(x)), fmt=(v,n=1)=>Number.isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:n,maximumFractionDigits:n}):'—';
const fmtBrix=v=>Number.isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:1}):'—';
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.split('-').reverse().join('/'):String(v||'');
const iso=v=>/^\d{2}\/\d{2}\/\d{4}$/.test(v||'')?v.split('/').reverse().join('-'):v||'';
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Recife',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const uid=()=>globalThis.crypto?.randomUUID?.()||'tit-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const num=v=>typeof v==='number'?v:/^\d+(?:[.,]\d+)?$/.test(String(v??'').trim())?Number(String(v).replace(',','.')):NaN;
const age=(d,p)=>{const a=Date.parse(iso(d)+'T00:00:00Z'),b=Date.parse(iso(p)+'T00:00:00Z');return Number.isFinite(a-b)?Math.round((a-b)/86400000):null;};
function calculate(row,factor){
 const brix=num(row.brix),vi=num(row.vi),vf=num(row.vf),f=num(factor);
 if(![brix,vi,vf,f].every(Number.isFinite)||brix<0||brix>40||vi<0||vf<=vi||vf>1000||f!==0.15)throw Error('Informe Brix de 0 a 40 e leituras válidas; VF deve ser maior que VI.');
 const vg=Number((vf-vi).toFixed(9)),att=Number((vg*f).toFixed(12)),ratio=brix/att;
 if(!Number.isFinite(ratio)||att<=0)throw Error('Volume gasto e acidez devem ser positivos.');
 return {...row,street:String(row.street??'').trim(),brix,vi,vf,vg,att,ratio};
}
function validate(d){
 if(!d.id||!d.area||!d.cycleId||!d.variety||!d.producer||!d.poda||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||age(d.date,d.poda)===null||age(d.date,d.poda)<0||age(d.date,d.poda)>1500)throw Error('Selecione uma área com produtor, variedade e poda válidos e informe a data.');
 if(!d.groups?.length||d.groups.length>50)throw Error('Adicione pelo menos uma condição (máximo 50).');
 const seen=new Set();
 const groups=d.groups.map(g=>{
  const condition=String(g.condition??'').trim();if(!condition||condition.length>70)throw Error('Informe a condição de cada grupo.');
  if(seen.has(condition.toLowerCase()))throw Error('Não repita a mesma condição; adicione ruas ao grupo existente.');seen.add(condition.toLowerCase());
  if(!g.rows?.length||g.rows.length>500)throw Error('Cada condição deve ter de 1 a 500 amostras.');
  const streets=new Set();
  return {condition,rows:g.rows.map((row,i)=>{const r=calculate(row,d.factor);if(!r.street||r.street.length>70)throw Error(condition+' · amostra '+(i+1)+': informe a rua.');if(streets.has(r.street.toLowerCase()))throw Error(condition+': rua repetida '+r.street+'.');streets.add(r.street.toLowerCase());return r;})};
 });
 return {...d,version:1,type:'titulacao',factor:num(d.factor),age:age(d.date,d.poda),observation:String(d.observation||'').trim().slice(0,2000),groups};
}
function rowBlank(street='',vi=''){return {street,brix:'',vi,vf:''};}
function baseline(){return Array.from({length:5},(_,i)=>rowBlank(String(1+i*8).padStart(2,'0')+' a '+String(8+i*8).padStart(2,'0'),i===0?'0,0':''));}
const C={ink:'#263D38',green:'#25483F',muted:'#6B7B72',gold:'#B18D55',paper:'#F8F8F4',line:'#DDE4DC',white:'#FFFFFF',alt:'#F0F3EF',tint:'#E0EAE1',warm:'#EDE9DF'};
const norm=s=>String(s??'').replace(/[\r\n\t]/g,' ').replace(/[\u2013\u2014]/g,'-').replace(/[^\x20-\x7e\xa0-\xff]/g,'?');
function page(d,sections,pageNum,nPages,raw=true,height=842){
 const W=595,H=height,M=38,X=W-M,inner=W-2*M;let stream='';
 const canvas=document.createElement('canvas');canvas.width=W*2;canvas.height=H*2;const ctx=canvas.getContext('2d');ctx.scale(2,2);
 const f=n=>Number(n).toFixed(3),rgb=c=>[1,3,5].map(i=>f(parseInt(c.slice(i,i+2),16)/255)).join(' ');
 function rect(x,y,w,h,col,r=0){ctx.fillStyle=col;ctx.beginPath();if(r&&ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();stream+=rgb(col)+' rg '+f(x)+' '+f(H-y-h)+' '+f(w)+' '+f(h)+' re f\n';}
 function txt(v,x,y,size=10,col=C.ink,bold=false,align='left',limit=inner){
  const s=norm(v);ctx.font=(bold?'bold ':'')+size+'px Arial, sans-serif';ctx.textBaseline='alphabetic';ctx.textAlign=align;ctx.fillStyle=col;const ww=ctx.measureText(s).width;const tw=Math.min(ww,limit);ctx.fillText(s,x,y,limit);const xx=x-(align==='center'?tw/2:align==='right'?tw:0);stream+=rgb(col)+' rg BT /'+(bold?'F2':'F1')+' '+f(size)+' Tf '+f(ww?Math.min(100,100*tw/ww):100)+' Tz '+f(xx)+' '+f(H-y)+' Td ('+s.replace(/[\\()]/g,'\\$&')+') Tj ET\n';
 }
 rect(0,0,W,H,raw?C.white:C.paper);rect(0,0,W,5,C.gold);txt('VITRA',M,33,18,C.green,true);txt('EXPOFRUT BRASIL',X,31,9,C.muted,true,'right');txt('QUALIDADE  /  PRÉ-COLHEITA',M,55,9,C.gold,true);txt('Análise de Brix e Acidez',M,82,24,C.green,true);
 const count=d.groups.reduce((n,g)=>n+g.rows.length,0);txt(date(d.date)+'  ·  '+count+' amostras',M,103,10,C.muted);rect(M,116,inner,58,'#EEF2EC',7);txt('ÁREA / VARIEDADE',M+12,132,8,C.muted,true);txt(d.area+' · '+d.variety,M+12,151,14,C.green,true,'left',240);txt('Produtor: '+d.producer,M+12,165,8.5,C.muted,false,'left',240);txt('PODA / IDADE',X-12,132,8,C.muted,true,'right');txt(date(d.poda)+' · '+d.age+' dias',X-12,151,11,C.green,true,'right',205);
 let y=188;for(const item of sections){
  if(item.kind==='obs'){rect(M,y,inner,item.h,C.tint,7);txt('OBSERVAÇÃO DE CAMPO',M+12,y+16,9,C.green,true);item.lines.forEach((l,i)=>txt(l,M+12,y+31+i*13,10,C.green,true));y+=item.h+10;continue;}
  rect(M,y,inner,27,item.condition.toLowerCase().includes('verde')?C.tint:C.warm,6);txt(item.condition.toUpperCase()+(item.cont?' (continuação)':''),M+12,y+18,10,C.green,true,'left',inner-105);txt(item.total+' amostras',X-12,y+18,9,C.green,false,'right');y+=29;
  const hs=raw?['RUA','BRIX (°Bx)','VI (mL)','VF (mL)','VG (mL)','ACIDEZ','RATIO']:['RUA','BRIX (°Bx)','ACIDEZ','RATIO'];
  const xs=raw?[M+60,M+146,M+212,M+278,M+344,M+410,M+476]:[M+75,M+220,M+355,M+465];
  hs.forEach((h,i)=>txt(h,xs[i],y+13,8,C.muted,true,'center'));y+=19;
  item.rows.forEach((r,i)=>{rect(M,y,inner,24,i%2?C.alt:C.white);const vals=raw?[r.street,fmtBrix(r.brix),fmt(r.vi,1),fmt(r.vf,1),fmt(r.vg,1),fmt(r.att,2),fmt(r.ratio,0)]:[r.street,fmtBrix(r.brix),fmt(r.att,2),fmt(r.ratio,0)];vals.forEach((v,j)=>txt(v,xs[j],y+16,10,j===vals.length-1?C.green:C.ink,j===vals.length-1,'center',j===0?105:62));y+=24;});y+=12;
 }
 if(raw){txt('Rastreabilidade: VG = VF - VI; ATT = VG × '+fmt(d.factor,2)+'; Ratio = Brix ÷ ATT.',M,H-55,8.5,C.muted);txt('Os cálculos preservam a precisão antes do arredondamento de exibição.',M,H-41,8.5,C.muted);}
 rect(M,H-30,inner,.7,C.line);txt('VITRA  ·  CONTROLE DE QUALIDADE',M,H-15,8,C.muted,true);txt(pageNum+' / '+nPages,X,H-15,8,C.muted,false,'right');
 return {canvas,stream};
}
function wrap(v,max=78){return String(v).split(/\n/).flatMap(l=>{const out=[];while(l.length>max){let i=l.lastIndexOf(' ',max);if(i<1)i=max;out.push(l.slice(0,i));l=l.slice(i).trimStart();}out.push(l);return out;});}
function pages(d,raw){
 const sections=[],max=raw?842-72-188:900-45-188;let items=[],used=0;
 const flush=()=>{if(items.length)sections.push(items);items=[];used=0;};const add=(i,h)=>{items.push(i);used+=h;};
 for(const g of d.groups){let pos=0;while(pos<g.rows.length){let fit=Math.floor((max-used-60)/24);if(fit<1){flush();fit=Math.floor((max-60)/24);}let rows=g.rows.slice(pos,pos+fit);add({condition:g.condition,rows,total:g.rows.length,cont:pos>0},60+rows.length*24);pos+=rows.length;if(pos<g.rows.length)flush();}}
 if(d.observation){const lines=wrap(d.observation);while(lines.length){let fit=Math.floor((max-used-46)/13);if(fit<1){flush();fit=Math.floor((max-46)/13);}const ls=lines.splice(0,fit),h=40+ls.length*13;add({kind:'obs',lines:ls,h},h+10);}}
 flush();return sections.map((s,i)=>page(d,s,i+1,sections.length,raw,raw?842:Math.max(320,188+s.reduce((n,x)=>n+(x.kind==='obs'?x.h+10:60+x.rows.length*24),0)+42)));
}
function pdf(record){const d=validate(record),ps=pages(d,true),objects=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'],ids=[];for(const p of ps){const id=objects.length+1;ids.push(id);objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+p.stream.length+' >>\nstream\n'+p.stream+'endstream');}objects[1]='<< /Type /Pages /Kids ['+ids.map(i=>i+' 0 R').join(' ')+'] /Count '+ids.length+' >>';let out='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n',offs=[];objects.forEach((o,i)=>{offs.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n';});const xref=out.length;out+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offs.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return new Blob([Uint8Array.from(out,c=>c.charCodeAt(0)&255)],{type:'application/pdf'});}
async function png(record){return Promise.all(pages(validate(record),false).map(p=>new Promise((res,rej)=>p.canvas.toBlob(b=>b?res(b):rej(Error('Não foi possível gerar a imagem.')),'image/png'))));}
async function download(blob,name,copyImage=false){
 if(blob.type==='application/pdf'){
  const host=window.parent?.VitraNative,cap=window.Capacitor?.Plugins?.VitraPdfExport||window.Capacitor?.PluginHeaders?.some?.(p=>p.name==='VitraPdfExport')?window.Capacitor:window.parent?.Capacitor;
  const bridge=cap?.Plugins?.VitraPdfExport,header=cap?.PluginHeaders?.find?.(h=>h.name==='VitraPdfExport'&&h.methods?.some(m=>m.name==='savePdf'));
  const native=host?.hasPdfChannel?.()&&typeof host.savePdf==='function'?a=>host.savePdf(a,false):typeof bridge?.savePdf==='function'?a=>bridge.savePdf(a):header&&typeof cap.nativePromise==='function'?a=>cap.nativePromise('VitraPdfExport','savePdf',a):null;
  if(native){const bytes=new Uint8Array(await blob.arrayBuffer());let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));const r=await native({filename:name,base64:btoa(bin)});if(r?.saved)return 'PDF salvo: '+(r.filename||name);if(r?.cancelled)return 'Salvamento cancelado.';throw Error(r?.message||'Android não confirmou o salvamento.');}
 }
 if(copyImage&&navigator.clipboard?.write&&globalThis.ClipboardItem){try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);return 'Imagem copiada. Cole no WhatsApp.';}catch{}}
 if(blob.type==='image/png'&&navigator.canShare){const file=new File([blob],name,{type:blob.type});if(navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});return 'Imagem encaminhada ao menu de compartilhamento.';}catch(e){if(e.name==='AbortError')return 'Compartilhamento cancelado.';}}}
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);return 'Arquivo preparado para download.';
}
function mount(root,o={}){
 if(typeof root==='string')root=document.querySelector(root);if(!root)throw Error('Contêiner não encontrado.');
 const areas=Array.isArray(o.areas)?o.areas:[],factor=o.factor??0.15;
 let d=o.record?copy(o.record):{id:uid(),version:1,type:'titulacao',date:today(),area:'',variety:'',poda:'',cycleId:'',producer:'',factor,factorConfirmed:!!o.factorConfirmed,age:null,observation:'',groups:[{condition:'Madura',rows:baseline()}]};
 if(o.factorConfirmed===true||o.record?.factorConfirmed===true)d.factorConfirmed=true;let notice='',busy=false,dirty=!o.record,closed=false,preview=false;const canWrite=()=>typeof o.canWrite==='function'?o.canWrite():o.canWrite!==false;const canExport=()=>typeof o.canExport==='function'?o.canExport():o.canExport!==false;
 const update=(el,k,v)=>{if(!canWrite())return;el[k]=v;dirty=true;};
 const selected=()=>areas.find(a=>String(a.area)===String(d.area)&&(!d.cycleId||a.cycleId===d.cycleId)&&(!d.poda||iso(a.poda)===iso(d.poda)));
 const areaKey=a=>JSON.stringify([a.area,iso(a.poda),a.variety,a.cycleId||'']);
 function status(message){notice=message;const n=root.querySelector('[data-notice]');if(n)n.textContent=message;}
 function refreshRow(g,i){const r=d.groups[g].rows[i],el=root.querySelector('[data-row="'+g+'-'+i+'"] [data-result]');if(!el)return;try{const v=calculate(r,d.factor);el.textContent='VG '+fmt(v.vg)+' mL · Acidez '+fmt(v.att,2)+' · Ratio '+fmt(v.ratio,0);}catch{el.textContent='Aguardando leituras válidas';}}
 function render(){
  if(closed)return;root.innerHTML='<div class="vt"><div class="vt-top"><button type="button" data-act="back" class="vt-light">‹ Voltar</button><span>RELATÓRIOS / LABORATÓRIO</span></div><h2>Análise de Brix e Acidez</h2><p class="vt-lead">Registre as leituras. Os cálculos e o relatório serão gerados automaticamente.</p><div class="vt-notice" role="status" data-notice>'+esc(notice)+'</div><fieldset '+(!canWrite()?'disabled':'')+'><section class="vt-card"><h3>Identificação</h3><div class="vt-grid"><label>Área<select data-field="area"><option value="">Selecionar área</option>'+areas.map(a=>'<option value="'+esc(areaKey(a))+'" '+(selected()===a?'selected':'')+'>'+esc(a.area+' · '+a.variety+' · '+date(iso(a.poda)))+'</option>').join('')+(d.area&&!selected()?'<option selected value="">'+esc(d.area+' · '+d.variety+' (cadastro anterior)')+'</option>':'')+'</select></label><label>Data<input type="date" data-field="date" value="'+esc(d.date)+'"></label></div><div class="vt-meta"><label>Produtor<input data-field="producer" maxlength="100" value="'+esc(d.producer||'')+'" placeholder="Informe o produtor"></label><span>Variedade <b>'+esc(d.variety||'—')+'</b></span><span>Poda <b>'+esc(date(d.poda)||'—')+'</b></span><span>Idade <b>'+esc(age(d.date,d.poda)??'—')+' dias</b></span></div></section><div class="vt-heading"><h3>Condições e amostras</h3><button type="button" class="vt-light" data-act="group">+ Condição</button></div>'+d.groups.map((g,gi)=>'<section class="vt-card"><div class="vt-heading"><label>Condição<input list="vt-conditions" maxlength="70" data-g="'+gi+'" data-k="condition" value="'+esc(g.condition)+'"></label><button type="button" class="vt-light" data-act="del-group" data-g="'+gi+'">Remover grupo</button></div>'+g.rows.map((r,i)=>'<div class="vt-row" data-row="'+gi+'-'+i+'"><label class="vt-street">Rua<input data-g="'+gi+'" data-i="'+i+'" data-k="street" maxlength="70" value="'+esc(r.street)+'"></label>'+['brix','vi','vf'].map((k,j)=>'<label>'+['Brix (°Bx)','VI (mL)','VF (mL)'][j]+'<input inputmode="decimal" autocomplete="off" data-g="'+gi+'" data-i="'+i+'" data-k="'+k+'" value="'+esc(typeof r[k]==='number'?fmt(r[k]):r[k])+'" placeholder="0,0"></label>').join('')+'<div class="vt-row-actions"><button type="button" class="vt-light" data-act="zero" data-g="'+gi+'" data-i="'+i+'">VI = 0</button><button type="button" class="vt-light" data-act="del-row" data-g="'+gi+'" data-i="'+i+'">Remover</button></div><small data-result></small></div>').join('')+'<button type="button" class="vt-light" data-act="row" data-g="'+gi+'">+ Rua / amostra</button></section>').join('')+'<datalist id="vt-conditions"><option>Madura</option><option>Verde</option><option>Âmbar</option><option>Negra</option><option>Vermelho café</option></datalist><section class="vt-card"><h3>Observação de campo</h3><textarea data-field="observation" maxlength="2000" rows="3" placeholder="Ex.: Predominância de cachos verdes.">'+esc(d.observation)+'</textarea><small>Fator laboratorial: '+esc(fmt(num(d.factor),2))+' · VG = VF − VI · ATT = VG × fator · Ratio = Brix ÷ ATT.</small>'+(!d.factorConfirmed&&canWrite()?'<p><label class="vt-confirm"><input type="checkbox" data-field="factor-confirmed"> Confirme: o método vigente do laboratório utiliza este fator.</label></p>':'')+'</section></fieldset><div class="vt-actions">'+(canWrite()?'<button type="button" data-act="save" class="vt-primary">Salvar avaliação</button>':'')+'<button type="button" data-act="preview" class="vt-light">Ver prévia</button>'+(canExport()?'<button type="button" data-act="pdf" class="vt-light">Baixar PDF A4</button><button type="button" data-act="png" class="vt-light">Imagem WhatsApp</button>':'')+'</div><div data-preview class="vt-preview"></div></div>';
  d.groups.forEach((g,gi)=>g.rows.forEach((_,i)=>refreshRow(gi,i)));
 }
 function input(e){const el=e.target,k=el.dataset.k,field=el.dataset.field;if(!canWrite())return;if(field==='factor-confirmed'){d.factorConfirmed=el.checked;dirty=true;return;}if(field==='area'){try{const [a,p,v,cid]=JSON.parse(el.value),ar=areas.find(x=>String(x.area)===String(a)&&iso(x.poda)===p&&String(x.variety)===String(v)&&(x.cycleId||'')===cid);if(ar)Object.assign(d,{area:ar.area,variety:ar.variety,poda:iso(ar.poda),cycleId:ar.cycleId||'',producer:ar.producer||ar.produtor||''});else throw Error();}catch{Object.assign(d,{area:'',variety:'',poda:'',cycleId:'',producer:''});}dirty=true;render();return;}if(field){update(d,field,el.value);if(field==='date')render();return;}if(k){const g=+el.dataset.g,i=+el.dataset.i;if(k==='condition'){update(d.groups[g],k,el.value);return;}
  if(['brix','vi','vf'].includes(k)){const raw=el.value;if((e.inputType==='insertFromPaste'||String(e.data||'').length>1)&&/[.,]/.test(raw)&&Number.isFinite(num(raw)))el.value=fmt(num(raw));else if(raw&&/^[\d,.]+$/.test(raw)){const ds=raw.replace(/\D/g,'').replace(/^0+(?=\d)/,'').padStart(2,'0');el.value=ds.slice(0,-1)+','+ds.slice(-1);try{el.setSelectionRange(el.value.length,el.value.length);}catch{}}
  else if(e.inputType?.startsWith('delete')&&raw==='0,')el.value='';
  }
  update(d.groups[g].rows[i],k,el.value);refreshRow(g,i);
  if(k==='vf'&&Number.isFinite(num(el.value))){const next=d.groups[g].rows[i+1]||d.groups[g+1]?.rows[0];if(next&&(!next.vi||next._suggested)){next.vi=fmt(num(el.value));next._suggested=true;const ng=i+1<d.groups[g].rows.length?g:g+1,ni=ng===g?i+1:0;const n=root.querySelector('[data-g="'+ng+'"][data-i="'+ni+'"][data-k="vi"]');if(n)n.value=next.vi;refreshRow(ng,ni);}}
  if(k==='vi')delete d.groups[g].rows[i]._suggested;
 }}
 async function action(e){const b=e.target.closest('[data-act]');if(!b||!root.contains(b)||busy)return;const act=b.dataset.act,g=+b.dataset.g,i=+b.dataset.i;if(act==='back'){if(dirty&&canWrite()&&!confirm('Há alterações não salvas. Sair desta avaliação?'))return;closed=true;root.removeEventListener('input',input);root.removeEventListener('click',action);o.onBack?.();return;}
  if(['group','del-group','row','del-row','zero'].includes(act)){if(!canWrite())return;dirty=true;if(act==='group'){const last=d.groups.at(-1)?.rows.at(-1);d.groups.push({condition:'',rows:baseline()});if(Number.isFinite(num(last?.vf))){d.groups.at(-1).rows[0].vi=fmt(num(last.vf));d.groups.at(-1).rows[0]._suggested=true;}}
   else if(act==='del-group'&&d.groups.length>1)d.groups.splice(g,1);else if(act==='row'){const rs=d.groups[g].rows,last=rs.at(-1);rs.push(rowBlank('',Number.isFinite(num(last?.vf))?fmt(num(last.vf)):''));}else if(act==='del-row'&&d.groups[g].rows.length>1)d.groups[g].rows.splice(i,1);else if(act==='zero'){d.groups[g].rows[i].vi='0,0';delete d.groups[g].rows[i]._suggested;}render();return;}
  busy=true;b.disabled=true;try{if(dirty&&canWrite()&&['pdf','png'].includes(act))throw Error('Salve a avaliação antes de gerar o relatório final.');if(!d.factorConfirmed&&['save','pdf','png'].includes(act))throw Error('Confirme primeiro o fator do método de titulação utilizado no laboratório.');const record=validate(d);record.groups.forEach(x=>x.rows.forEach(r=>delete r._suggested));
   if(act==='save'){if(!canWrite()||typeof o.onSave!=='function')throw Error('Salvamento não autorizado.');const result=await o.onSave(record);if(result===false)throw Error('O salvamento não foi confirmado.');d=result?.record?copy(result.record):result?.id?copy(result):record;dirty=false;status(result?.message||(result?.pending||result?.synced===false?'Avaliação salva offline; aguardando sincronização.':'Avaliação salva.'));}
   else if(act==='preview'){const box=root.querySelector('[data-preview]');box.replaceChildren(...pages(record,false).map(p=>p.canvas));box.scrollIntoView({block:'nearest'});preview=true;}
   else if(act==='pdf'){if(!canExport())throw Error('Exportação não autorizada.');status(await download(pdf(record),'VITRA-titulacao-'+record.area+'-'+record.date+'.pdf'));}
   else if(act==='png'){if(!canExport())throw Error('Exportação não autorizada.');const blobs=await png(record);const box=root.querySelector('[data-preview]');box.replaceChildren(...pages(record,false).map((p,i)=>{const img=document.createElement('img');img.src=p.canvas.toDataURL('image/png');img.alt='Relatório Brix e Acidez, página '+(i+1);img.style.maxWidth='100%';img.style.height='auto';return img}));if(blobs.length===1)status(await download(blobs[0],'VITRA-titulacao-'+record.area+'-'+record.date+'.png',true));else{const files=blobs.map((b,j)=>new File([b],'VITRA-titulacao-'+record.area+'-'+record.date+'-'+(j+1)+'.png',{type:'image/png'}));if(navigator.canShare?.({files})){await navigator.share({files});status('Imagens encaminhadas ao compartilhamento.');}else{for(let j=0;j<blobs.length;j++)await download(blobs[j],files[j].name);status(blobs.length+' imagens preparadas para download.');}}}
  }catch(err){status(err.message||'Não foi possível concluir a ação.');}finally{busy=false;b.disabled=false;}
 }
 root.addEventListener('input',input);root.addEventListener('click',action);render();return {getRecord:()=>copy(d),destroy(){closed=true;root.removeEventListener('input',input);root.removeEventListener('click',action);root.replaceChildren();}};
}
Object.assign(api,{mount,calculate,validate,pdf,png,pages,download,age});globalThis.VitraTitulacao=api;
})();
