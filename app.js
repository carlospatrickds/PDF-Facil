(() => {
  const $ = id => document.getElementById(id);
  const fileInput=$("file"), drop=$("dropzone"), card=$("file-card"), compress=$("compress");
  let selected=null, resultUrl=null, activeWorker=null, startedAt=0, timer=null;
  const profiles={
    "96":{preset:"/screen",dpi:96},
    "150":{preset:"/ebook",dpi:150},
    "200":{preset:"/printer",dpi:200},
    "300":{preset:"/prepress",dpi:300}
  };
  const size=n=>{let u=["B","KB","MB","GB"],i=0;while(n>=1024&&i<u.length-1){n/=1024;i++}return n.toFixed(i?1:0)+" "+u[i]};
  function clearResult(){if(resultUrl)URL.revokeObjectURL(resultUrl);resultUrl=null;$("result").classList.add("hidden")}
  function choose(f){
    if(!f)return;
    if(f.type!=="application/pdf"&&!f.name.toLowerCase().endsWith(".pdf")){alert("Selecione um arquivo PDF.");return}
    selected=f;clearResult();$("file-name").textContent=f.name;$("file-size").textContent=size(f.size);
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
    $("progress-value").textContent="Em andamento";
    $("progress-detail").textContent=detail;
    $("progress-bar").classList.add("indeterminate");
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
    compress.disabled=true;clearResult();startedAt=Date.now();
    let elapsed=0;
    showStage("Preparando o arquivo","Lendo o PDF e inicializando o motor de compressão WebAssembly.");
    $("progress-detail").textContent="Tempo decorrido: 0 s. O primeiro uso também baixa o motor Ghostscript (aprox. 14 MB).";
    timer=setInterval(()=>{elapsed=Math.floor((Date.now()-startedAt)/1000);$("progress-detail").textContent="Tempo decorrido: "+elapsed+" s. O processamento ocorre localmente no navegador."},1000);
    try{
      const buffer=await selected.arrayBuffer();
      const p=profiles[$("profile").value]||profiles["150"];
      activeWorker=new Worker("./gs-compress-worker.js?v=2.1");
      activeWorker.onmessage=(event)=>{
        const data=event.data||{};
        if(data.type==="progress"){
          const labels={initializing:"Inicializando Ghostscript",processing:"Compactando o PDF"};
          showStage(labels[data.stage]||"Processando",data.message||"Aguarde.");
        } else if(data.type==="log"){
          // Logs técnicos não são exibidos para evitar ruído na interface.
        } else if(data.type==="complete"){
          const blob=new Blob([data.buffer],{type:"application/pdf"});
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
      activeWorker.postMessage({fileBuffer:buffer,profile:p.preset,dpi:p.dpi,removeMetadata:$("metadata").checked},[buffer]);
      showStage("Compactação iniciada","Ghostscript está processando o documento. O percentual real por página não é fornecido pelo motor; exibimos etapas reais e tempo decorrido.");
    }catch(err){
      finishWorker();
      $("progress-label").textContent="Não foi possível iniciar";
      $("progress-detail").textContent=err.message||String(err);
      alert("Erro ao iniciar a compactação: "+(err.message||err));
    }
  });
})();