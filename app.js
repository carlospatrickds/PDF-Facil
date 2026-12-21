(() => {
  const $ = id => document.getElementById(id);
  const fileInput=$("file"), drop=$("dropzone"), card=$("file-card"), compress=$("compress");
  let selected=null, resultUrl=null;
  const size=n=>{let u=["B","KB","MB","GB"],i=0;while(n>=1024&&i<u.length-1){n/=1024;i++}return n.toFixed(i?1:0)+" "+u[i]};
  function clearResult(){if(resultUrl)URL.revokeObjectURL(resultUrl);resultUrl=null;$("result").classList.add("hidden")}
  function choose(f){if(!f)return;if(f.type!=="application/pdf"&&!f.name.toLowerCase().endsWith(".pdf")){alert("Selecione um arquivo PDF.");return} selected=f;clearResult();$("file-name").textContent=f.name;$("file-size").textContent=size(f.size);card.classList.remove("hidden");drop.classList.add("hidden");compress.disabled=false;$("progress-area").classList.add("hidden")}
  function reset(){selected=null;fileInput.value="";card.classList.add("hidden");drop.classList.remove("hidden");compress.disabled=true;$("progress-area").classList.add("hidden");clearResult()}
  $("browse").addEventListener("click",e=>{e.stopPropagation();fileInput.click()});
  drop.addEventListener("click",()=>fileInput.click());
  drop.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fileInput.click()}});
  fileInput.addEventListener("change",()=>choose(fileInput.files[0]));
  $("remove").addEventListener("click",reset);$("again").addEventListener("click",reset);
  ["dragenter","dragover"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("drag")}));
  ["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("drag")}));
  drop.addEventListener("drop",e=>choose(e.dataTransfer.files[0]));
  function progress(p,label,detail){$("progress-area").classList.remove("hidden");$("progress-label").textContent=label;$("progress-value").textContent=Math.round(p)+"%";$("progress-bar").style.width=p+"%";$("progress-detail").textContent=detail}
  compress.addEventListener("click",async()=>{
    if(!selected)return;
    if(!window.PDFLib){alert("Não foi possível carregar a biblioteca de PDF. Verifique sua conexão e recarregue a página.");return}
    compress.disabled=true;$("result").classList.add("hidden");
    try{
      progress(5,"Lendo o documento","Carregando o PDF na memória do navegador.");
      const bytes=await selected.arrayBuffer();
      progress(25,"Abrindo o PDF","Analisando estrutura e objetos do documento.");
      const doc=await PDFLib.PDFDocument.load(bytes,{ignoreEncryption:false,updateMetadata:false});
      progress(65,"Otimizando estrutura","Removendo metadados e regravando objetos compatíveis.");
      if($("metadata").checked){
        doc.setTitle("");doc.setAuthor("");doc.setSubject("");doc.setKeywords([]);doc.setCreator("");doc.setProducer("");
        doc.setCreationDate(new Date(0));doc.setModificationDate(new Date(0));
      }
      // PDF-lib can rewrite object structures and discard some unused objects, but does not downsample
      // embedded images. We do not claim DPI-based image compression in this GitHub Pages prototype.
      const output=await doc.save({useObjectStreams:true,addDefaultPage:false});
      progress(95,"Finalizando","Preparando o arquivo para download.");
      const blob=new Blob([output],{type:"application/pdf"});
      if(resultUrl)URL.revokeObjectURL(resultUrl);resultUrl=URL.createObjectURL(blob);
      const reduction=(1-blob.size/selected.size)*100;
      $("original-size").textContent=size(selected.size);$("final-size").textContent=size(blob.size);
      $("saving").textContent=(reduction>=0?reduction.toFixed(1)+"%":"+"+Math.abs(reduction).toFixed(1)+"%");
      $("download").href=resultUrl;$("download").download=selected.name.replace(/\.pdf$/i,"")+"_otimizado.pdf";
      $("progress-area").classList.add("hidden");$("result").classList.remove("hidden");
      if(reduction<0)$("saving").title="O arquivo aumentou de tamanho após regravação.";
    }catch(err){console.error(err);alert("Não foi possível processar este PDF. Ele pode estar protegido por senha ou usar recursos não suportados. Detalhe: "+(err.message||err))}
    finally{compress.disabled=false}
  });
})();