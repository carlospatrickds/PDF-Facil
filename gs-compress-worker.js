/* PDF Compactador - Ghostscript WASM worker
 * Engine: laurentmmeyer/ghostscript-pdf-compress.wasm (AGPL-3.0)
 * Ghostscript WASM compiled by ochachacha/ps-wasm.
 */
const ENGINE_BASE = "https://cdn.jsdelivr.net/gh/laurentmmeyer/ghostscript-pdf-compress.wasm@master/src/lib/";
let running = false;

self.onmessage = async (event) => {
  if (running) return;
  const { fileBuffer, profile, dpi, removeMetadata } = event.data || {};
  if (!(fileBuffer instanceof ArrayBuffer) || !fileBuffer.byteLength) {
    self.postMessage({ type: "error", message: "Arquivo vazio ou inválido." }); return;
  }
  running = true;
  const started = Date.now();
  const inputName = "/input.pdf";
  const outputName = "/output.pdf";
  try {
    self.postMessage({type:"progress",stage:"initializing",message:"Carregando o mecanismo Ghostscript WebAssembly..."});
    const wasmURL = ENGINE_BASE + "gs-worker.wasm";
    self.Module = {
      locateFile: (path) => path.endsWith(".wasm") ? wasmURL : ENGINE_BASE + path,
      preRun: [() => {
        self.Module.FS.writeFile(inputName, new Uint8Array(fileBuffer));
      }],
      postRun: [() => {
        try {
          const output = self.Module.FS.readFile(outputName, {encoding:"binary"});
          const result = output.slice();
          self.postMessage({type:"complete",buffer:result.buffer,elapsed:Date.now()-started},[result.buffer]);
        } catch (e) {
          self.postMessage({type:"error",message:"Ghostscript não gerou o PDF de saída: "+e.message});
        }
      }],
      arguments: [
        "-sDEVICE=pdfwrite",
        "-dCompatibilityLevel=1.7",
        "-dPDFSETTINGS=" + profile,
        "-dDetectDuplicateImages=true",
        "-dCompressFonts=true",
        "-dSubsetFonts=true",
        "-dEmbedAllFonts=true",
        "-dDownsampleColorImages=true",
        "-dColorImageDownsampleType=/Bicubic",
        "-dColorImageResolution=" + dpi,
        "-dDownsampleGrayImages=true",
        "-dGrayImageDownsampleType=/Bicubic",
        "-dGrayImageResolution=" + dpi,
        "-dDownsampleMonoImages=true",
        "-dMonoImageResolution=300",
        ...(removeMetadata ? ["-dOmitInfoDate=true","-dOmitInfo=true"] : []),
        "-dNOPAUSE","-dBATCH","-dSAFER","-dQUIET",
        "-sOutputFile="+outputName,inputName
      ],
      print: (text) => { if(text) self.postMessage({type:"log",message:String(text).slice(0,250)}); },
      printErr: (text) => { if(text) self.postMessage({type:"log",message:String(text).slice(0,250)}); },
      onAbort: (reason) => self.postMessage({type:"error",message:"Ghostscript interrompeu o processamento: "+reason}),
      noExitRuntime: false
    };
    self.postMessage({type:"progress",stage:"processing",message:"Compactando o PDF. O tempo depende do número de páginas e imagens."});
    importScripts(ENGINE_BASE + "gs-worker.js");
  } catch (e) {
    self.postMessage({type:"error",message:e && e.message ? e.message : String(e)});
  } finally {
    running = false;
  }
};
