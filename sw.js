/* PDF Compactador Fácil — cache offline com atualização online */
const CACHE_PREFIX = 'pdf-facil-';
const CACHE_VERSION = 'v1.8.0';
const STATIC_CACHE = CACHE_PREFIX + CACHE_VERSION;
const RUNTIME_CACHE = CACHE_PREFIX + 'runtime-' + CACHE_VERSION;
const CORE_FILES = [
  './', './index.html', './juntar-pdf.html', './dividir-pdf.html',
  './editar-pdf.html', './imagens-para-pdf.html', './qr-code-links.html',
  './styles.css', './nav-shared.css', './nav-menu.js', './app.js',
  './gs-compress-worker.js', './juntar-pdf.css', './juntar-pdf.js',
  './dividir-pdf.css', './dividir-pdf.js', './editar-pdf.css', './editar-pdf.js',
  './imagens-pdf.css', './imagens-pdf.js', './qr-code-links.css', './qr-code-links.js',
  './pwa.css', './pwa-install.js', './manifest.json',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png',
  './assets/icons/icon-512-maskable.png', './assets/icons/apple-touch-icon.png'
];
const isSameOrigin = url => url.origin === self.location.origin;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC_CACHE);
    // Instalação tolerante: arquivos ausentes não impedem o restante do PWA.
    await Promise.all(CORE_FILES.map(async path => {
      try { await cache.add(new Request(path, {cache: 'reload'})); }
      catch (error) { console.warn('[PWA] Não foi possível pré-armazenar:', path, error); }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== STATIC_CACHE && name !== RUNTIME_CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && (response.ok || response.type === 'opaque')) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const cached = await cache.match(request) || await caches.match(request);
    if (cached) return cached;
    throw error;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  const update = fetch(request).then(response => {
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => null);
  if (cached) { update.catch(() => {}); return cached; }
  const fresh = await update;
  if (fresh) return fresh;
  throw new Error('Recurso indisponível offline: ' + request.url);
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        const cache = await caches.open(STATIC_CACHE);
        cache.put(request, response.clone()).catch(() => {});
        return response;
      } catch (error) {
        return await caches.match(request) || await caches.match('./index.html') || Response.error();
      }
    })());
    return;
  }
  if (isSameOrigin(url)) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }
  // Bibliotecas/CDNs são guardadas depois do primeiro acesso online e reutilizadas offline.
  event.respondWith(networkFirst(request, RUNTIME_CACHE));
});
