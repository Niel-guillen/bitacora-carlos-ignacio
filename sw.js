// Sproutly: permite abrir la app sin conexión.
// La página siempre se pide primero a internet (para recibir versiones nuevas)
// y solo si no hay señal se usa la copia guardada.
const VERSION = '20261202145409';
const SHELL = 'sproutly-shell-' + VERSION;
const LIBS = 'sproutly-libs-v1';
const SHELL_FILES = ['./', './manifest.webmanifest', './icons/logo.svg', './icons/icon-192.png', './icons/apple-touch-icon.png'];
const LIB_HOSTS = ['www.gstatic.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('sproutly-shell-') && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Páginas: internet primero, copia guardada si no hay señal
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(SHELL).then((c) => c.put('./', copy)); return res; })
        .catch(() => caches.match('./'))
    );
    return;
  }

  // Librerías con versión fija (Firebase, gráficas, PDF, tipografías): se guardan una vez
  if (LIB_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(LIBS).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok || res.type === 'opaque') c.put(req, res.clone());
        return res;
      })))
    );
    return;
  }

  // Archivos propios (estilos, íconos): copia guardada al instante y se actualiza por detrás
  if (url.origin === self.location.origin && !url.pathname.endsWith('version.json') && !url.pathname.endsWith('sw.js')) {
    event.respondWith(
      caches.open(SHELL).then((c) => c.match(req).then((hit) => {
        const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
        return hit || net;
      }))
    );
  }
});
