/* VITRA: preparação offline sem baixar relatórios. */
(()=>{if(!("serviceWorker" in navigator))return;
 navigator.serviceWorker.register("./vitra-sw.js",{scope:"./",updateViaCache:"none"}).then(()=>navigator.serviceWorker.ready).then(async()=>{
  try{if(navigator.storage?.persist)await navigator.storage.persist()}catch{}
  // Preparar o motor do visualizador; nenhum arquivo de relatório é baixado.
  if(navigator.serviceWorker.controller&&navigator.onLine)Promise.allSettled(["./vitra-pdf.min.mjs","./vitra-pdf.worker.min.mjs"].map(url=>fetch(url)));
 }).catch(e=>console.warn("VITRA offline: preparação indisponível",e));
})();
