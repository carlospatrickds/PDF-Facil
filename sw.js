/* Cache offline do motor Ghostscript (gs-worker.js e gs-worker.wasm).
 * Estratégia: cache primeiro; se ausente, baixa da CDN e guarda para os próximos usos.
 * Para forçar nova versão do motor, troque o número em CACHE. */
const CACHE = "gs-engine-v1";
const ENGINE_BASE = "https://cdn.jsdelivr.net/gh/laurentmmeyer/ghostscript-pdf-compress.wasm@master/src/lib/";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("gs-engine-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(ENGINE_BASE)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req.url);
    if (hit) return hit;
    // mode:"cors" garante resposta legível (necessária para o .wasm)
    let res;
    try { res = await fetch(req.url, { mode: "cors" }); } catch (_) { res = await fetch(req); }
    if (res && res.ok) cache.put(req.url, res.clone()).catch(() => {});
    return res;
  })());
});
