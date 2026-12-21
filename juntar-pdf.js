(() => {
 const $=id=>document.getElementById(id), input=$("merge-files"), drop=$("merge-dropzone"), list=$("merge-file-list");
 let files=[],dragIndex=null,downloadUrl=null;
 const fmt=n=>{let u=["B","KB","MB","GB"],i=0;while(n>=1024&&i<3){n/=1024;i++}return n.toFixed(i?1:0)+" "+u[i]};
 function revoke(){if(downloadUrl){URL.revokeObjectURL(downloadUrl);downloadUrl=null}}
 function setProgress(p,label,detail){$("merge-progress").classList.remove("hidden");$("merge-progress-label").textContent=label;$("merge-progress-value").textContent=p+"%";$("merge-progress-bar").style.width=p+"%";$("merge-progress-detail").textContent=detail}
 function render(){
  list.innerHTML="";
  files.forEach((item,i)=>{
   const li=document.createElement("li");li.className="merge-file-item";li.draggable=true;li.dataset.index=i;
   const order=document.createElement("span");order.className="merge-order";order.textContent=i+1;
   const doc=document.createElement("div");doc.className="merge-doc";
   const badge=document.createElement("span");badge.className="merge-pdf-icon";badge.textContent="PDF";
   const meta=document.createElement("div");meta.className="merge-doc-meta";
   const name=document.createElement("strong");name.textContent=item.file.name;
   const size=document.createElement("small");size.textContent=fmt(item.file.size);
   meta.append(name,size);doc.append(badge,meta);
   const pages=document.createElement("span");pages.className="merge-page-count";pages.textContent=item.pages===null?"Lendo...":item.pages+" pág.";
   const actions=document.createElement("div");actions.className="merge-actions";
   const up=document.createElement("button");up.type="button";up.textContent="↑";up.title="Mover para cima";up.disabled=i===0;up.addEventListener("click",()=>move(i,i-1));
   const down=document.createElement("button");down.type="button";down.textContent="↓";down.title="Mover para baixo";down.disabled=i===files.length-1;down.addEventListener("click",()=>move(i,i+1));
   const remove=document.createElement("button");remove.type="button";remove.textContent="×";remove.title="Remover arquivo";remove.className="remove-file";remove.addEventListener("click",()=>{files.splice(i,1);render()});
   actions.append(up,down,remove);li.append(order,doc,pages,actions);
   li.addEventListener("dragstart",e=>{dragIndex=i;li.classList.add("dragging");e.dataTransfer.effectAllowed="move"});
   li.addEventListener("dragend",()=>{dragIndex=null;li.classList.remove("dragging")});
   li.addEventListener("dragover",e=>{e.preventDefault();e.dataTransfer.dropEffect="move"});
   li.addEventListener("drop",e=>{e.preventDefault();if(dragIndex!==null&&dragIndex!==i)move(dragIndex,i)});
   list.append(li);
  });
  const total=files.reduce((s,x)=>s+(x.pages||0),0),ready=files.every(x=>x.pages!==null);
  $("merge-summary").textContent=files.length+" arquivo(s) · "+(ready?total+" página(s) · pronto para combinar":"analisando documentos");
  $("merge-list-section").classList.toggle("hidden",!files.length);drop.classList.toggle("hidden",!!files.length);
  $("merge-submit").disabled=!files.length||!ready;
  $("merge-add").disabled=false;
 }
 function move(from,to){if(to<0||to>=files.length)return;const [x]=files.splice(from,1);files.splice(to,0,x);render()}
 async function addFiles(incoming){
  const pdfs=[...incoming].filter(f=>f.type==="application/pdf"||f.name.toLowerCase().endsWith(".pdf"));
  if(!pdfs.length){alert("Selecione arquivos PDF.");return}
  for(const file of pdfs){
   if(files.some(x=>x.file.name===file.name&&x.file.size===file.size&&x.file.lastModified===file.lastModified))continue;
   const item={file,pages:null};files.push(item);render();
   try{const doc=await PDFLib.PDFDocument.load(await file.arrayBuffer());item.pages=doc.getPageCount()}
   catch(e){item.pages=null;item.error=e.message||"PDF inválido";alert("Não foi possível ler "+file.name+". O arquivo pode estar protegido por senha ou danificado.")}
   render();
  }
  input.value="";
 }
 $("merge-browse").addEventListener("click",e=>{e.stopPropagation();input.click()});
 $("merge-add").addEventListener("click",()=>input.click());
 drop.addEventListener("click",()=>input.click());
 drop.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();input.click()}});
 input.addEventListener("change",()=>addFiles(input.files));
 ["dragenter","dragover"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("drag")}));
 ["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("drag")}));
 drop.addEventListener("drop",e=>addFiles(e.dataTransfer.files));
 $("merge-submit").addEventListener("click",async()=>{
  if(!files.length||files.some(x=>x.pages===null))return;
  $("merge-submit").disabled=true;$("merge-result").classList.add("hidden");
  try{
   const output=await PDFLib.PDFDocument.create();let done=0,total=files.reduce((s,x)=>s+x.pages,0);
   setProgress(2,"Preparando documentos","Abrindo os PDFs na ordem selecionada.");
   for(const item of files){
    const source=await PDFLib.PDFDocument.load(await item.file.arrayBuffer());
    const copied=await output.copyPages(source,source.getPageIndices());
    copied.forEach(page=>output.addPage(page));done+=copied.length;
    setProgress(Math.min(85,Math.round(done/total*85)),"Combinando páginas","Documento "+(files.indexOf(item)+1)+" de "+files.length+" · "+done+" de "+total+" páginas.");
   }
   setProgress(92,"Gerando PDF final","Salvando o documento combinado.");
   const bytes=await output.save({useObjectStreams:true});
   const blob=new Blob([bytes],{type:"application/pdf"});revoke();downloadUrl=URL.createObjectURL(blob);
   let filename=$("merge-filename").value.trim().replace(/\.pdf$/i,"").replace(/[\\/:*?"<>|]/g,"_").replace(/\s+/g,"_");
   if(!filename)filename="documentos_unidos";
   $("merge-download").href=downloadUrl;$("merge-download").download=filename+".pdf";
   $("merge-result-pages").textContent=total+" página(s)";$("merge-result-size").textContent=fmt(blob.size);
   setProgress(100,"Concluído","PDF criado em "+fmt(blob.size)+".");
   $("merge-result").classList.remove("hidden");
  }catch(e){console.error(e);alert("Não foi possível juntar os PDFs. "+(e.message||"Verifique se os arquivos não estão protegidos por senha."))}
  finally{$("merge-submit").disabled=false}
 });
 $("merge-reset").addEventListener("click",()=>{files=[];render();$("merge-progress").classList.add("hidden");$("merge-result").classList.add("hidden");revoke();$("merge-filename").value="documentos_unidos";});
 render();
})();