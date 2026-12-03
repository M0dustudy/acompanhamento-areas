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
 const update=()=>{if(registration&&navigator.onLine)registration.update().catch(()=>{});prepare()};
 window.addEventListener("online",update);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)update()});
 navigator.serviceWorker.register("./vitra-sw.js",{scope:"./",updateViaCache:"none"}).then(r=>{registration=r;if(navigator.onLine)r.update().catch(()=>{});return navigator.serviceWorker.ready}).then(prepare).catch(e=>console.warn("VITRA offline: preparação indisponível",e));
})();
