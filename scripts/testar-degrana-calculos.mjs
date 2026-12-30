import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {normalizeDegrana} from "../tools/vitra-agenda/report-core.ts";
const js=readFileSync("vitra-access.js","utf8");
const front=vm.runInNewContext("(()=>{"+js.slice(js.indexOf("  const vfClasses="),js.indexOf("  // PDF vetorial"))+js.slice(js.indexOf("  function vfMask("),js.indexOf("  const vfHistoryPrefix="))+"return {vfReport,vfWeight,vfValid,vfAvg,vfWeighted,vfPct,vfKg,vfText,vfMask,vfClassMeans,vfRow};})()");
const id="aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa";
const base={date:"29/12/2026",area:"303B",variety:"Arra 15",pack:"Cumbuca 500 g",selectedClasses:["Extra A","Extra"],selectedLines:[1],cls:""};
const mkBox=(rows,cls,line=13)=>({line,lineNo:1,cls,count:rows.length,boxes:rows.map(([boxNumber,value])=>({boxNumber,value,cls,pack:""}))});
const mkContent=rows=>({ ...base,mode:"contentor",selectedClasses:[],selectedLines:[],lines:[{line:1,count:rows.length,boxes:rows.map(([boxNumber,full,empty,loose])=>({boxNumber,full,empty,loose,cls:"",pack:""}))}]});
const server=(d,report={mean:-999,net:-999,loose:-999})=>normalizeDegrana({version:1,at:100,updatedAt:100,d,report},id,d.mode==="contentor"?"contentores":"caixas");
const compare=d=>{const f=front.vfReport(d),s=server(d).report;for(const k of ["net","loose","mean","min","max"])assert.equal(f[k],s[k],"frontend/server "+k);assert.equal(f.rows.length,s.rows.length);
 for(let i=0;i<f.rows.length;i++)for(const k of ["net","full","empty","loose"])if(d.mode==="contentor")assert.equal(f.rows[i][k],s.rows[i][k],k+" "+i);
 assert.equal(front.vfText(d,f),front.vfText(server(d).d,s),"Texto do rascunho e do servidor");return f;};
// A média geral é por amostra, não a média de classificações com pesos iguais.
const boxes={...base,mode:"box",lines:[mkBox([["01","9,48"],["02","5,69"],["03","5,14"],["06","4,95"]],"Extra A"),mkBox([["01","14"],["02","6,8"],["03","8,5"]],"Extra",14)]};
const b=compare(boxes);assert.equal(front.vfPct(b.mean),"7,79%");assert.equal(front.vfPct(front.vfAvg(b.groups[0].rows)),"6,32%");assert.equal(front.vfPct(front.vfAvg(b.groups[1].rows)),"9,77%");
assert.equal(b.min,4.95);assert.equal(b.max,14);assert.equal(b.rows[3].index,"06");assert.equal(b.rows.length,7);
assert.match(front.vfText(boxes,b),/Média de degrana: 7,79%/);assert.match(front.vfText(boxes,b),/Caixa 06 — 4,95%/);
// Exemplo realista: usar os pesos originais, não médias dos percentuais arredondados.
const c=mkContent([["01","12,555","1,980","0,946"],["02","11,285","2,040","0,751"],["03","13,755","1,930","1,837"],["04","11,705","1,980","0,486"],["05","11,535","2,000","0,566"]]);
const r=compare(c);assert.equal(r.net,50.905);assert.equal(r.loose,4.586);assert.equal(front.vfPct(r.mean),"9,01%");assert.equal(r.mean,458600/50905);assert.notEqual(r.mean,r.rows.reduce((t,x)=>t+x.value,0)/r.rows.length);
assert.match(front.vfText(c,r),/50,905 kg/);assert.match(front.vfText(c,r),/4,586 kg/);assert.match(front.vfText(c,r),/Percentual geral: 9,01%/);
// Fronteira de 100%: 0,3 - 0,1 antes dava 0,1999999 e rejeitava indevidamente 0,2.
for(const weights of [["01","0,300","0,100","0,200"],["01","12,100","2,200","9,900"],["01","0,0003","0,0001","0,0002"],["01","999","0","999"]]){const d=mkContent([weights]);const x=compare(d);assert.equal(x.rows[0].valid,true);assert.equal(x.mean,100);assert.equal(front.vfPct(x.mean),"100,00%");}
// Zero válido e ausência inválida, sem usar zero como substituição para campos vazios.
const zero=compare(mkContent([["01","10","2","0"]]));assert.equal(zero.mean,0);assert.equal(zero.rows[0].valid,true);
for(const w of [["01","10","2",""],["01","10","","0"],["01","","2","0"],["01","2","2","0"],["01","2","3","0"],["01","10","2","8,0001"],["01","999,0001","2","0"],["01","10","-1","0"],["01","10","2","-0,1"],["01","10","2","0,00001"]]){const d=mkContent([w]);assert.equal(front.vfReport(d).rows[0].valid,false,JSON.stringify(w));assert.throws(()=>server(d));}
for(const [v,ok] of [["0",true],["100",true],["",false],["100,0001",false],["-1",false],["0,00001",false],[0.12345,false],[99.9999,true]]){assert.equal(front.vfValid(v),ok,String(v));const d={...base,mode:"box",lines:[mkBox([["01",v]],"Extra A")]};if(ok)compare(d);else assert.throws(()=>server(d));}
// Números de caixas únicos no mesmo grupo.
const dup={...base,mode:"box",lines:[mkBox([["01","4"],["01","5"]],"Extra A")]};assert(front.vfReport(dup).rows.every(x=>!x.valid));assert.throws(()=>server(dup));
// A máscara preserva a digitação automática e arredonda decimal explícito por dígitos.
const mask=(value,places,event={inputType:"insertFromPaste"})=>front.vfMask({value,setSelectionRange(){}},places,event);
assert.equal(mask("1,005",2),"1,01");assert.equal(mask("1,0049",2),"1,00");assert.equal(mask("12,5555",3),"12,556");
assert.equal(mask("1800",3,{inputType:"insertText",data:"0"}),"1,800");assert.equal(mask("514",2,{inputType:"insertText",data:"4"}),"5,14");assert.equal(mask("0",3,{inputType:"insertText",data:"0"}),"0,000");
console.log("PASS Degrana: golden Caixa 7,79% (grupos 6,32%/9,77%); Contentor 9,01% (50,905 kg e 4,586 kg); fronteiras exatas, zeros/ausências, limites, precisão e texto frontend/servidor.");
