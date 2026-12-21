(() => {
  const $ = id => document.getElementById(id);
  const fileInput=$("file"), drop=$("dropzone"), card=$("file-card"), compress=$("compress");
  let selected=null, resultUrl=null, activeWorker=null, startedAt=0, timer=null;
  const profiles={
    "72":{preset:"/screen",dpi:72,qfactor:1.3,force:true},
    "96":{preset:"/screen",dpi:96,qfactor:0.9,force:true},
    "150":{preset:"/ebook",dpi:150,qfactor:0.76,force:true},
    "200":{preset:"/printer",dpi:200,qfactor:0.4,force:true},
    "300":{preset:"/prepress",dpi:300,qfactor:0.15,force:false}
  };
  const ENGINE_BASE="https://cdn.jsdelivr.net/gh/laurentmmeyer/ghostscript-pdf-compress.wasm@master/src/lib/";
  let pg={current:0,total:0,t0:0};
  // Cache offline do motor (service worker); só funciona em HTTPS/localhost.
  if("serviceWorker" in navigator){navigator.serviceWorker.register("./sw.js").catch(()=>{})}
  let prefetched=false;
  function prefetchEngine(){
    if(prefetched||!("serviceWorker" in navigator))return;prefetched=true;
    navigator.serviceWorker.ready.then(()=>Promise.all(["gs-worker.js","gs-worker.wasm"].map(f=>fetch(ENGINE_BASE+f).catch(()=>{})))).catch(()=>{});
  }
  const fmtTime=s=>s>=60?Math.floor(s/60)+" min "+(s%60)+" s":s+" s";
  function renderProgress(){
    const el=Math.floor((Date.now()-startedAt)/1000);
    if(pg.total&&pg.current){
      const pct=Math.min(99,Math.round(pg.current/pg.total*100));
      const bar=$("progress-bar");bar.classList.remove("indeterminate");bar.style.width=pct+"%";
      $("progress-value").textContent=pct+"%";
      let eta="";
      if(pg.current>=3){const per=(Date.now()-pg.t0)/(pg.current-1);eta=" · restam cerca de "+fmtTime(Math.max(1,Math.round(per*(pg.total-pg.current)/1000)));}
      $("progress-detail").textContent="Página "+pg.current+" de "+pg.total+eta+" · decorrido: "+fmtTime(el);
    } else {
      $("progress-detail").textContent="Tempo decorrido: "+fmtTime(el)+". Carregando o motor e analisando o PDF...";
    }
  }
  function getProfile(){
    const v=$("profile").value;
    if(v==="custom"){
      const dpi=parseInt($("custom-dpi").value,10),q=parseInt($("custom-quality").value,10);
      const qfactor=+(0.1+(95-q)/85*1.4).toFixed(2);
      const preset=dpi<=96?"/screen":dpi<=150?"/ebook":dpi<=200?"/printer":"/prepress";
      return {preset,dpi,qfactor,force:true};
    }
    return profiles[v]||profiles["150"];
  }
  $("profile").addEventListener("change",()=>$("custom-panel").classList.toggle("hidden",$("profile").value!=="custom"));
  $("custom-dpi").addEventListener("input",e=>$("custom-dpi-out").textContent=e.target.value+" DPI");
  $("custom-quality").addEventListener("input",e=>$("custom-quality-out").textContent=e.target.value+"%");
  const size=n=>{let u=["B","KB","MB","GB"],i=0;while(n>=1024&&i<u.length-1){n/=1024;i++}return n.toFixed(i?1:0)+" "+u[i]};
  function clearResult(){if(resultUrl)URL.revokeObjectURL(resultUrl);resultUrl=null;$("result").classList.add("hidden")}
  function choose(f){
    if(!f)return;
    if(f.type!=="application/pdf"&&!f.name.toLowerCase().endsWith(".pdf")){alert("Selecione um arquivo PDF.");return}
    selected=f;prefetchEngine();clearResult();$("file-name").textContent=f.name;$("file-size").textContent=size(f.size);
    card.classList.remove("hidden");drop.classList.add("hidden");compress.disabled=false;$("progress-area").classList.add("hidden");
  }
  function reset(){
    if(activeWorker){activeWorker.terminate();activeWorker=null}
    clearInterval(timer);selected=null;fileInput.value="";card.classList.add("hidden");drop.classList.remove("hidden");
    compress.disabled=true;$("progress-area").classList.add("hidden");clearResult();
  }
  $("browse").addEventListener("click",e=>{e.stopPropagation();fileInput.click()});
  drop.addEventListener("click",()=>fileInput.click());
  drop.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fileInput.click()}});
  fileInput.addEventListener("change",()=>choose(fileInput.files[0]));
  $("remove").addEventListener("click",reset);$("again").addEventListener("click",reset);
  ["dragenter","dragover"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("drag")}));
  ["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("drag")}));
  drop.addEventListener("drop",e=>choose(e.dataTransfer.files[0]));

  function showStage(label,detail){
    $("progress-area").classList.remove("hidden");
    $("progress-label").textContent=label;
    if(!pg.total){$("progress-value").textContent="Em andamento";
    $("progress-detail").textContent=detail;
    $("progress-bar").classList.add("indeterminate");}
  }
  function finishWorker(){if(activeWorker){activeWorker.terminate();activeWorker=null}compress.disabled=false;clearInterval(timer)}
  compress.addEventListener("click",async()=>{
    if(!selected)return;
    if(!window.Worker){alert("Este navegador não oferece suporte a Web Workers.");return}
    if(selected.size>500*1024*1024){
      if(!confirm("Este PDF tem mais de 500 MB. O processamento pode exigir vários gigabytes de memória e o navegador pode encerrar a aba. Deseja continuar?"))return;
    } else if(selected.size>250*1024*1024){
      if(!confirm("Este PDF é muito grande ("+size(selected.size)+"). O processamento local pode exigir mais de 1 GB de memória. Feche outras abas e continue apenas se houver memória disponível. Deseja prosseguir?"))return;
    }
    compress.disabled=true;clearResult();startedAt=Date.now();pg={current:0,total:0,t0:0};
    let elapsed=0;
    showStage("Preparando o arquivo","Lendo o PDF e inicializando o motor de compressão WebAssembly.");
    renderProgress();
    timer=setInterval(renderProgress,1000);
    try{
      const buffer=await selected.arrayBuffer();
      const p=getProfile();
      activeWorker=new Worker("./gs-compress-worker.js");
      activeWorker.onmessage=(event)=>{
        const data=event.data||{};
        if(data.type==="progress"){
          const labels={initializing:"Inicializando Ghostscript",processing:"Compactando o PDF"};
          showStage(labels[data.stage]||"Processando",data.message||"Aguarde.");
        } else if(data.type==="pages"){
          pg.total=data.total;renderProgress();
        } else if(data.type==="page"){
          if(!pg.t0)pg.t0=Date.now();
          pg.current=data.current;renderProgress();
        } else if(data.type==="log"){
          // Logs técnicos não são exibidos para evitar ruído na interface.
        } else if(data.type==="complete"){
          let blob=new Blob([data.buffer],{type:"application/pdf"});
          const note=$("result-note");
          if(blob.size>=selected.size*0.97){
            note.textContent=blob.size>=selected.size
              ?"A compactação não conseguiu reduzir este PDF (o resultado ficou maior). Será baixado o arquivo original. Tente um perfil mais baixo, como 96 ou 72 DPI."
              :"A redução foi pequena. O PDF provavelmente já está otimizado neste perfil. Tente um perfil mais baixo (96 ou 72 DPI) para reduzir mais.";
            note.classList.remove("hidden");
            if(blob.size>=selected.size)blob=selected;
          } else {note.classList.add("hidden")}
          if(resultUrl)URL.revokeObjectURL(resultUrl);
          resultUrl=URL.createObjectURL(blob);
          const reduction=(1-blob.size/selected.size)*100;
          $("original-size").textContent=size(selected.size);$("final-size").textContent=size(blob.size);
          $("saving").textContent=(reduction>=0?reduction.toFixed(1)+"%":"Arquivo aumentou "+Math.abs(reduction).toFixed(1)+"%");
          $("download").href=resultUrl;
          $("download").download=selected.name.replace(/\.pdf$/i,"")+"_compactado.pdf";
          $("progress-bar").classList.remove("indeterminate");
          $("progress-bar").style.width="100%";
          $("progress-value").textContent="100%";
          $("progress-label").textContent="Concluído";
          $("progress-detail").textContent="Processamento finalizado em "+Math.floor((Date.now()-startedAt)/1000)+" segundos.";
          $("result").classList.remove("hidden");
          finishWorker();
        } else if(data.type==="error"){
          finishWorker();
          $("progress-bar").classList.remove("indeterminate");
          $("progress-label").textContent="Falha no processamento";
          $("progress-detail").textContent=data.message||"Erro desconhecido.";
          alert("Não foi possível compactar o PDF.\n\n"+(data.message||"Erro desconhecido.")+"\n\nMantenha o arquivo original.");
        }
      };
      activeWorker.onerror=(err)=>{
        finishWorker();
        $("progress-label").textContent="Erro no motor de compressão";
        $("progress-detail").textContent="Falha ao carregar ou executar o Ghostscript WebAssembly.";
        alert("Falha no WebAssembly: "+(err.message||"erro desconhecido")+". Verifique sua conexão e tente novamente.");
      };
      activeWorker.postMessage({fileBuffer:buffer,profile:p.preset,dpi:p.dpi,qfactor:p.qfactor,force:p.force,removeMetadata:$("metadata").checked},[buffer]);
      showStage("Compactação iniciada","Ghostscript está processando o documento. O percentual real por página não é fornecido pelo motor; exibimos etapas reais e tempo decorrido.");
    }catch(err){
      finishWorker();
      $("progress-label").textContent="Não foi possível iniciar";
      $("progress-detail").textContent=err.message||String(err);
      alert("Erro ao iniciar a compactação: "+(err.message||err));
    }
  });
})();