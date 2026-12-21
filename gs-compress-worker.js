/* PDF Compactador - Ghostscript WASM worker
 * Engine: laurentmmeyer/ghostscript-pdf-compress.wasm (AGPL-3.0)
 * Ghostscript WASM compiled by ochachacha/ps-wasm.
 */
const ENGINE_BASE = "https://cdn.jsdelivr.net/gh/laurentmmeyer/ghostscript-pdf-compress.wasm@master/src/lib/";
let running = false;

// Lê a saída do Ghostscript para informar o progresso real por página.
function onGsLine(text) {
  if (!text) return;
  const line = String(text);
  let m = line.match(/Processing pages \d+ through (\d+)/i);
  if (m) { self.postMessage({ type: "pages", total: parseInt(m[1], 10) }); return; }
  m = line.match(/^\s*Page (\d+)\s*$/i);
  if (m) { self.postMessage({ type: "page", current: parseInt(m[1], 10) }); return; }
  self.postMessage({ type: "log", message: line.slice(0, 250) });
}

self.onmessage = async (event) => {
  if (running) return;
  const { fileBuffer, profile, dpi, qfactor, force, removeMetadata } = event.data || {};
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
        "-dMonoImageDownsampleType=/Subsample",
        "-dMonoImageResolution=" + Math.max(dpi, 150),
        // Causa do 0,0%: por padrão o Ghostscript só reduz imagens acima de 1,5x o DPI
        // alvo e copia JPEGs sem recomprimir. Estas opções forçam a recompressão.
        ...(force ? [
          "-dColorImageDownsampleThreshold=1.0",
          "-dGrayImageDownsampleThreshold=1.0",
          "-dMonoImageDownsampleThreshold=1.0",
          "-dPassThroughJPEGImages=false",
          "-dAutoFilterColorImages=false",
          "-dAutoFilterGrayImages=false",
          "-dColorImageFilter=/DCTEncode",
          "-dGrayImageFilter=/DCTEncode"
        ] : []),
        ...(removeMetadata ? ["-dOmitInfoDate=true","-dOmitInfo=true"] : []),
        "-dNOPAUSE","-dBATCH","-dSAFER",
        "-sOutputFile="+outputName,
        // Qualidade JPEG (QFactor: maior = menor arquivo) e subamostragem de cor 4:2:0
        ...(force ? ["-c",
          "<< /ColorACSImageDict << /QFactor " + qfactor + " /Blend 1 /ColorTransform 1 /HSamples [2 1 1 2] /VSamples [2 1 1 2] >> " +
          "/GrayACSImageDict << /QFactor " + qfactor + " /Blend 1 /ColorTransform 1 /HSamples [1 1 1 1] /VSamples [1 1 1 1] >> >> setdistillerparams",
          "-f"] : []),
        inputName
      ],
      print: onGsLine,
      printErr: onGsLine,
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
