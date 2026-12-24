(()=>{
  const button=document.getElementById("pwa-install");
  if(!button)return;
  const menu=document.querySelector(".tools-menu");
  let installPrompt=null;
  const standalone=()=>window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;
  const hide=()=>{button.classList.remove("is-visible");button.hidden=true;};
  const show=()=>{if(!standalone()){button.hidden=false;button.classList.add("is-visible");}};
  hide();
  window.addEventListener("beforeinstallprompt",event=>{
    event.preventDefault();installPrompt=event;show();
  });
  button.addEventListener("click",async()=>{
    if(!installPrompt)return;
    button.disabled=true;
    try{installPrompt.prompt();await installPrompt.userChoice;}catch(error){console.warn("Não foi possível abrir a instalação:",error);}
    installPrompt=null;button.disabled=false;hide();
    menu?.classList.remove("open");menu?.querySelector(".tools-menu-toggle")?.setAttribute("aria-expanded","false");
  });
  window.addEventListener("appinstalled",()=>{installPrompt=null;hide();});
  if(standalone())hide();
  // Funcionamento offline: com internet usa a versão publicada; sem internet, a cópia guardada (ver sw.js).
  if("serviceWorker" in navigator){
    const prepareOffline=installed=>navigator.serviceWorker.ready
      .then(registration=>registration.active.postMessage({type:"prepare-offline",installed})).catch(()=>{});
    navigator.serviceWorker.register("./sw.js").catch(error=>console.warn("Modo offline indisponível:",error));
    prepareOffline(standalone());
    window.addEventListener("appinstalled",()=>prepareOffline(true));
    if(standalone())navigator.storage?.persist?.().catch(()=>{});
  }
})();
