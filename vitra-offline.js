/* VITRA: preparação offline sem baixar relatórios. */
(()=>{
 if(!("serviceWorker" in navigator))return;
 let registration=null;
 async function prepare(){
  if(!navigator.serviceWorker.controller||!navigator.onLine)return;
  try{if(navigator.storage?.persist)await navigator.storage.persist()}catch{}
  Promise.allSettled(["./vitra-pdf.min.mjs","./vitra-pdf.worker.min.mjs"].map(url=>fetch(url)));
 }
 navigator.serviceWorker.addEventListener("controllerchange",prepare);
 window.addEventListener("online",()=>{if(registration)registration.update().catch(()=>{});prepare()});
 navigator.serviceWorker.register("./vitra-sw.js",{scope:"./",updateViaCache:"none"}).then(r=>{registration=r;return navigator.serviceWorker.ready}).then(prepare).catch(e=>console.warn("VITRA offline: preparação indisponível",e));
})();
