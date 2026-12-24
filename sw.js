/* PDF Fácil — funcionamento offline com atualização automática.
 *
 * COM internet: páginas, CSS e JS vêm sempre do servidor (versão publicada mais
 * recente) e a cópia guardada no aparelho é renovada em seguida.
 * SEM internet: usa a última cópia guardada.
 *
 * Não é preciso mudar nada aqui ao publicar uma nova versão do site.
 * Se criar uma página ou arquivo novo, inclua-o em SITE_FILES para que ele
 * funcione offline mesmo antes de ser aberto pela primeira vez. */
const SITE_CACHE = "pdf-facil-site-v1";
const LIBS_CACHE = "pdf-facil-libs-v1";
const ENGINE_CACHE = "gs-engine-v2"; // troque o número para baixar de novo o motor Ghostscript
const CACHES = [SITE_CACHE, LIBS_CACHE, ENGINE_CACHE];

const SITE_FILES = [
  "./", "juntar-pdf.html", "dividir-pdf.html", "editar-pdf.html", "imagens-para-pdf.html", "qr-code-links.html",
  "styles.css", "nav-shared.css", "pwa.css", "juntar-pdf.css", "dividir-pdf.css", "editar-pdf.css", "imagens-pdf.css", "qr-code-links.css",
  "app.js", "gs-compress-worker.js", "juntar-pdf.js", "dividir-pdf.js", "editar-pdf.js", "imagens-pdf.js", "qr-code-links.js",
  "nav-menu.js", "pwa-install.js", "manifest.json",
  "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/icon-512-maskable.png", "assets/icons/apple-touch-icon.png"
];
// Bibliotecas leves (cerca de 2 MB): guardadas já na primeira visita.
const LIB_FILES = [
  "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"
];
// Arquivos pesados: guardados quando o app está instalado ou quando a ferramenta é usada.
const ENGINE_BASE = "https://cdn.jsdelivr.net/gh/laurentmmeyer/ghostscript-pdf-compress.wasm@master/src/lib/";
// O gs-worker.js baixa o .wasm (14 MB) deste endereço, que está fixo dentro dele.
const ENGINE_WASM = "https://cdn-wasm.b-cdn.net/gs-worker.wasm";
const ENGINE_FILES = [ENGINE_BASE + "gs-worker.js", ENGINE_WASM];
const OPENCV = "https://docs.opencv.org/4.x/opencv.js";
const LIB_HOSTS = ["cdn.jsdelivr.net", "cdnjs.cloudflare.com"];

const SLOW_NETWORK_MS = 5000; // com cópia guardada, não espera mais que isso por uma rede travada
const REFRESH_EVERY_MS = 60000;
let lastRefresh = 0;

// A cópia é guardada sem "?v=...", então mudar o número da versão não quebra o offline.
function siteKey(url) {
  const u = new URL(url, self.registration.scope);
  return u.origin + u.pathname.replace(/\/index\.html$/, "/");
}

// Renova todos os arquivos do site de uma vez, para a cópia offline não misturar versões.
async function refreshSite() {
  const cache = await caches.open(SITE_CACHE);
  const results = await Promise.all(SITE_FILES.map(async file => {
    const key = siteKey(file);
    const res = await fetch(key, { cache: "no-cache" });
    if (res.status !== 404 && (!res.ok || res.redirected)) throw new Error("Falha ao atualizar " + file);
    return [key, res];
  }));
  await Promise.all(results.map(([key, res]) => res.ok ? cache.put(key, res) : cache.delete(key)));
}

async function downloadExternal(url, allowOpaque) {
  let res;
  try { res = await fetch(url, { mode: "cors", credentials: "omit" }); }
  catch (error) {
    if (!allowOpaque) throw error;
    res = await fetch(url, { mode: "no-cors", credentials: "omit" });
  }
  return res;
}

const pending = new Map(); // evita baixar o mesmo arquivo duas vezes ao mesmo tempo
async function cacheFirst(url, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(url);
  if (hit) return hit;
  if (!pending.has(url)) {
    pending.set(url, downloadExternal(url, false).then(async res => {
      if (res.ok) await cache.put(url, res.clone()).catch(() => {});
      return res;
    }).finally(() => pending.delete(url)));
  }
  return (await pending.get(url)).clone();
}

async function openCv() {
  const cache = await caches.open(LIBS_CACHE);
  try {
    const res = await downloadExternal(OPENCV, true);
    if (res.ok || res.type === "opaque") await cache.put(OPENCV, res.clone()).catch(() => {});
    return res;
  } catch (error) {
    const hit = await cache.match(OPENCV);
    if (hit) return hit;
    throw error;
  }
}

async function savedPage(request, key) {
  const cache = await caches.open(SITE_CACHE);
  return (await cache.match(key))
    || (request.mode === "navigate" && ((await cache.match(key + ".html")) || (await cache.match(siteKey("./")))))
    || undefined;
}

// O GitHub Pages marca os arquivos como válidos por 10 minutos e o navegador os reaproveitaria
// da memória da aba sem consultar o servidor. "no-cache" obriga a conferir a cada abertura.
function alwaysRevalidate(request, res) {
  if (request.mode === "navigate" || !res || res.status !== 200 || res.type !== "basic") return res;
  const headers = new Headers(res.headers);
  headers.set("Cache-Control", "no-cache");
  return new Response(res.body, { status: 200, statusText: res.statusText, headers });
}

async function networkFirst(event) {
  const { request } = event;
  const key = siteKey(request.url);
  const network = fetch(request, { cache: "no-cache" }).then(res => {
    if (res.status === 200 && res.type === "basic" && !res.redirected) {
      const copy = res.clone();
      event.waitUntil(caches.open(SITE_CACHE).then(cache => cache.put(key, copy)).catch(() => {}));
    }
    return res;
  });
  event.waitUntil(network.catch(() => {}));
  let timer;
  const slow = new Promise(resolve => { timer = setTimeout(resolve, SLOW_NETWORK_MS); });
  try {
    const res = await Promise.race([network, slow]);
    if (res && res.status < 500) return res;
    return (await savedPage(request, key)) || res || await network;
  } catch (error) {
    const saved = await savedPage(request, key);
    if (saved) return saved;
    throw error;
  } finally { clearTimeout(timer); }
}

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(refreshSite());
});

self.addEventListener("activate", event => event.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => /^(gs-engine-|pdf-facil-)/.test(k) && !CACHES.includes(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener("message", event => {
  const data = event.data || {};
  if (data.type !== "prepare-offline") return;
  const jobs = LIB_FILES.map(url => cacheFirst(url, LIBS_CACHE));
  if (Date.now() - lastRefresh > REFRESH_EVERY_MS) {
    lastRefresh = Date.now();
    jobs.push(refreshSite().catch(error => { lastRefresh = 0; throw error; }));
  }
  if (data.installed) {
    jobs.push(...ENGINE_FILES.map(url => cacheFirst(url, ENGINE_CACHE)));
    jobs.push(caches.open(LIBS_CACHE).then(async cache => (await cache.match(OPENCV)) || openCv()));
  }
  event.waitUntil(Promise.allSettled(jobs));
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.url.startsWith(self.registration.scope)) event.respondWith(networkFirst(event).then(res => alwaysRevalidate(request, res)));
  else if (request.url === ENGINE_WASM || request.url.startsWith(ENGINE_BASE)) event.respondWith(cacheFirst(request.url, ENGINE_CACHE));
  else if (request.url === OPENCV) event.respondWith(openCv());
  else if (LIB_HOSTS.includes(url.hostname)) event.respondWith(cacheFirst(request.url, LIBS_CACHE));
});
