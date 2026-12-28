// Primero la red, y si no hay señal, lo último guardado.
const CACHE = 'bazas';
const ARCHIVOS = ['/', '/styles.css', '/app.js', '/logic.js', '/gabarito.woff2', '/icon.svg', '/icon-180.png', '/icon-512.png', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const r = await fetch(e.request);
      if (r.ok) e.waitUntil(c.put(e.request, r.clone()));
      return r;
    } catch {
      return (await c.match(e.request, { ignoreSearch: true })) ?? (e.request.mode === 'navigate' ? c.match('/') : Response.error());
    }
  })());
});
