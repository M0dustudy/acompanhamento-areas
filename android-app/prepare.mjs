import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {fileURLToPath} from "node:url";
const here=resolve(fileURLToPath(new URL(".",import.meta.url))),root=resolve(here,".."),target=join(here,"www");
mkdirSync(target,{recursive:true});
const read=name=>readFileSync(join(root,name),"utf8"),write=(name,content)=>writeFileSync(join(target,name),content,"utf8");
const resources=["vitra-access.css","vitra-labels-smart.css","vitra-areas.css","vitra-access-config.js","vitra-access.js","vitra-areas.js","vitra-labels-smart.js","vitra-label-ai-worker.js"];
for(const name of resources)cpSync(join(root,name),join(target,name),{force:true});
cpSync(join(root,"imagens"),join(target,"imagens"),{recursive:true,force:true});
const access=read("vitra-access.js");
if(!access.includes("vitra_offline_access_v1")||!access.includes("vitra_access_device_session_v1"))throw Error("Autorização offline oficial ausente");
const dashboard=read("index.html").replace(/<script\b[^>]*src="\.\/vitra-(?:auto-update|offline)\.js[^"]*"[^>]*><\/script>/gi,"").replace(/<head>/i,"<head><style>#va-update-data{display:none!important}html{overscroll-behavior-y:contain}</style>");
write("dashboard.html",dashboard);
let viewer=read("visualizador.html");
function replaceOnce(from,to){if(viewer.split(from).length!==2)throw Error("Visualizador incompatível: "+from.slice(0,60));viewer=viewer.replace(from,to)}
replaceOnce('<script type="module">','<script src="./pdf-cache.js"></script><script type="module">');
const start=viewer.indexOf("  let cache=null,response=null;"),end=viewer.indexOf("  await render();",start);
if(start<0||end<0)throw Error("Visualizador sem bloco de leitura");
viewer=viewer.slice(0,start)+`  fromCache=await window.VitraPdfCache.exists(url);
  const bytes=await window.VitraPdfCache.open(url);
  const blob=new Blob([bytes],{type:"application/pdf"});
  localPdfUrl=URL.createObjectURL(blob);
  direct.href=localPdfUrl;download.href=localPdfUrl;direct.hidden=false;download.hidden=false;
  const pdfjsLib=await import("./pdf.min.mjs");
  pdfjsLib.GlobalWorkerOptions.workerSrc="./pdf.worker.min.mjs";
  pdf=await pdfjsLib.getDocument({data:new Uint8Array(bytes.slice(0)),disableRange:true,disableStream:true}).promise;
  savedPdf=true;

`+viewer.slice(end);
write("visualizador.html",viewer);
const src=join(here,"src");
write("index.html",readFileSync(join(src,"boot.html"),"utf8").replace('<script src="./app.js" defer></script>','<script>window.VITRA_NATIVE_BUILD_AT='+JSON.stringify(new Date().toISOString())+';</script><script src="./app.js" defer></script>'));
for(const name of ["app.js","pdf-cache.js"])write(name,readFileSync(join(src,name),"utf8"));
for(const name of ["pdf.min.mjs","pdf.worker.min.mjs"]){const p=join(here,"node_modules","pdfjs-dist","build",name);if(!existsSync(p))throw Error("PDF.js ausente");cpSync(p,join(target,name))}
console.log("VITRA Android preparado, com autenticação offline oficial e dados locais.");
