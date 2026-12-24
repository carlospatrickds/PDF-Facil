(()=>{
  const button=document.getElementById("pwa-install");
  if(!button)return;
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
  });
  window.addEventListener("appinstalled",()=>{installPrompt=null;hide();});
  if(standalone())hide();
  // Remove eventual registro antigo: este projeto não usa service worker nem modo offline.
  if("serviceWorker" in navigator){navigator.serviceWorker.getRegistrations().then(registrations=>registrations.forEach(registration=>registration.unregister())).catch(()=>{});}
})();
