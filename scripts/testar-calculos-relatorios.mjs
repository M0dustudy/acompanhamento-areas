/* Verificação independente das fórmulas. Dados sintéticos, nunca grava no Vitra. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {normalizeTitulacao,normalizeDegrana} from '../tools/vitra-agenda/report-core.ts';
const browser=vm.createContext({});
vm.runInContext(readFileSync(new URL('../vitra-titulacao.js',import.meta.url),'utf8'),browser);
const {calculate}=browser.VitraTitulacao;
const near=(a,b,label)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=Math.max(1e-10,Math.abs(b)*1e-12),`${label}: ${a} != ${b}`);
const report=(rows)=>({origin:'external',area:'V6',producer:'TESTE SINTÉTICO',variety:'Arra 15',date:'2026-12-30',cycleId:null,poda:null,age:null,factor:0.15,factorConfirmed:true,groups:[{condition:'Madura',rows}]});
function audit(rows){
 const norm=normalizeTitulacao(report(rows),'synthetic-id').groups[0].rows;
 rows.forEach((row,i)=>{const vi=Math.round(Number(row.vi)*1000),vf=Math.round(Number(row.vf)*1000),spent=(vf-vi)/1000,att=(vf-vi)*15/100000,ratio=Number(row.brix)/att;
  const ui=calculate(row,0.15),api=norm[i];for(const [key,expected] of [['vg',spent],['att',att],['ratio',ratio]]){near(ui[key],expected,'UI '+key);near(api[key],expected,'API '+key);near(ui[key],api[key],'Paridade '+key);}
 });
}
const volumes=[.001,.01,.1,.125,.5,1,1.05,5,7.375,10,33.999,50,100,500,999.999];
audit(volumes.map((vf,i)=>({street:String(i+1),brix:15,vi:0,vf,viMode:'manual'})));
let viMilli=0;const continued=[];for(const [i,mL] of volumes.slice(0,12).entries()){const volume=Math.round(mL*1000);continued.push({street:`${i+1}`,brix:20,vi:viMilli/1000,vf:(viMilli+volume)/1000,viMode:'auto'});viMilli+=volume;}audit(continued);
audit([{street:'01 a 08',brix:15,vi:0,vf:5,viMode:'auto'},{street:'09 a 16',brix:15,vi:5,vf:10,viMode:'auto'},{street:'17 a 24',brix:15,vi:0,vf:5,viMode:'manual'},{street:'25 a 32',brix:15,vi:0,vf:5,viMode:'manual'},{street:'33 a 40',brix:15,vi:5,vf:10,viMode:'auto'}]);
for(let i=1;i<=500;i++){const v0=(i*7919)%950000,spent=1+(i*311)%49999, row={street:'01',brix:(i*173)%40001/1000,vi:v0/1000,vf:(v0+spent)/1000,viMode:'manual'};audit([row]);}
for(const bad of [{vi:5,vf:5},{vi:5,vf:3},{vi:0,vf:0},{vi:0,vf:undefined},{vi:0,vf:''},{vi:-1,vf:5},{vi:0,vf:5,brix:41},{vi:0,vf:.0001},{vi:0,vf:1001}]){const row={street:'01',brix:15,vi:0,vf:5,...bad};assert.throws(()=>calculate(row,.15));assert.throws(()=>normalizeTitulacao(report([row]),'synthetic-id'));}
assert.throws(()=>normalizeTitulacao(report([{street:'01',brix:15,vi:1,vf:5,viMode:'auto'}]),'synthetic-id'));
const stamp=1798620000000;
const degrana=(mode,lines)=>({at:stamp,updatedAt:stamp,d:{mode,date:'30/12/2026',variety:'Arra 15',area:'TESTE',lines}});
const line=(number,boxes,cls)=>({line:number,count:boxes.length,lineNo:1,cls,boxes});
const box=(number,value)=>({boxNumber:String(number),value});
const caixa=normalizeDegrana(degrana('box',[line(11,[box(1,9.48),box(2,5.69),box(3,5.14),box(6,4.95)],'Extra A'),line(12,[box(1,14),box(2,6.8),box(3,8.5)],'Extra')]),'synthetic-id','caixas').report;
near(caixa.mean,(9.48+5.69+5.14+4.95+14+6.8+8.5)/7,'Média de caixas');near(caixa.max,14,'Máxima');near(caixa.min,4.95,'Mínima');assert.equal(caixa.rows[3].index,'06');
const contentor=(i,full,empty,loose)=>({boxNumber:String(i),full,empty,loose});
const cs=[contentor(1,12.555,1.98,.946),contentor(2,11.285,2.04,.751),contentor(3,13.755,1.93,1.837),contentor(4,11.705,1.98,.486),contentor(5,11.535,2,.566)];
const c=normalizeDegrana(degrana('contentor',[line(1,cs)]),'synthetic-id','contentores').report;
const net=cs.reduce((s,r)=>s+Math.round(r.full*1000)-Math.round(r.empty*1000),0)/1000,loose=cs.reduce((s,r)=>s+Math.round(r.loose*1000),0)/1000;
near(c.net,net,'Soma peso líquido');near(c.loose,loose,'Soma degrana');near(c.mean,100*loose/net,'Degrana ponderada');
cs.forEach((r,i)=>near(c.rows[i].value,100*Math.round(r.loose*1000)/(Math.round(r.full*1000)-Math.round(r.empty*1000)),'Percentual unidade'));
const zero=normalizeDegrana(degrana('contentor',[line(1,[contentor(1,2,1,0)])]),'synthetic-id','contentores').report;near(zero.mean,0,'Zero medido');
for(const bad of [contentor(1,2,2,0),contentor(1,1,2,0),contentor(1,2,1,2),contentor(1,2,1,''),contentor(1,2,1,-.1)])assert.throws(()=>normalizeDegrana(degrana('contentor',[line(1,[bad])]),'synthetic-id','contentores'));
for(const v of [-1,101,'',null])assert.throws(()=>normalizeDegrana(degrana('box',[line(11,[box(1,v)],'Extra A')]),'synthetic-id','caixas'));
console.log('PASS cálculos dos relatórios: mais de 500 casos, leitura contínua, reinício, precisão, paridade UI/API, caixa, contentor ponderado e entradas inválidas. Nenhum dado oficial alterado.');
