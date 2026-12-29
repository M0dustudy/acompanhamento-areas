// Mantém o APK já instalado compatível com os módulos de relatórios.
// Ao modificar um módulo, executar este script e atualizar a revisão dos recursos no index.
import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
for(const [file,start,end,sources] of [
  ["vitra-access.js","/* BEGIN VITRA REPORTS BUNDLE: required by installed APK fixed resource list. */","/* END VITRA REPORTS BUNDLE */",["vitra-report-sync.js","vitra-titulacao-projection.js","vitra-titulacao.js"]],
  ["vitra-access.css","/* BEGIN VITRA REPORTS CSS BUNDLE */","/* END VITRA REPORTS CSS BUNDLE */",["vitra-titulacao.css"]]
]){
  const old=readFileSync(file,"utf8"),a=old.indexOf(start),b=old.indexOf(end);
  assert(a>=0&&b>a&&old.indexOf(start,a+1)<0&&old.indexOf(end,b+1)<0,"Marcadores inválidos: "+file);
  const next=old.slice(0,a)+start+"\n"+sources.map(f=>readFileSync(f,"utf8")).join("\n")+"\n"+end+old.slice(b+end.length);
  if(process.argv.includes("--check"))assert.equal(next,old,"Regenerar bundle "+file);
  else if(next!==old)writeFileSync(file,next);
}
