(()=>{
  const button=document.getElementById("pwa-install");
  if(!button)return;
  const menu=document.querySelector(".tools-menu");
  const panel=menu?.querySelector(".tools-menu-panel");
  const nav=document.querySelector(".topnav");
  const mobile=window.matchMedia("(max-width:760px)");
  let installPrompt=null;
  const standalone=()=>window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;
  const hide=()=>{button.classList.remove("is-visible");button.hidden=true;};
  const show=()=>{if(!standalone()){button.hidden=false;button.classList.add("is-visible");}};
  // No celular, o botão passa a ser uma opção do menu hambúrguer.
  // No computador, permanece no cabeçalho, antes da navegação principal.
  const placeButton=()=>{
    if(mobile.matches&&panel){panel.appendChild(button);button.classList.add("pwa-install-in-menu");}
    else if(nav){nav.parentNode.insertBefore(button,nav);button.classList.remove("pwa-install-in-menu");}
  };
  placeButton();
  if(mobile.addEventListener)mobile.addEventListener("change",placeButton);else mobile.addListener(placeButton);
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
  // Remove eventual registro antigo: este projeto não usa service worker nem modo offline.
  if("serviceWorker" in navigator){navigator.serviceWorker.getRegistrations().then(registrations=>registrations.forEach(registration=>registration.unregister())).catch(()=>{});}
})();
