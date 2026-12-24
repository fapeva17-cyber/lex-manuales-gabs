/* Lex · funciona sin internet (menos la IA). Primero busca la versión nueva en internet; si no hay conexión, usa la guardada. */
const VERSION = 'lex-1.4.2';
const APP = ['./', './index.html', './manifest.webmanifest', './conocimiento_lex.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-180.png', './icons/qr.png', './plazos.js', './no_habiles.json', './flujos.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
// Solo borra versiones viejas de Lex (no las de SISPSEC, que vive en el mismo sitio).
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('lex-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
    return r;
  }).catch(() => caches.open(VERSION).then(c => c.match(req, { ignoreSearch: true })
    .then(hit => hit || (req.mode === 'navigate' ? c.match('./index.html') : Response.error())))));
});
