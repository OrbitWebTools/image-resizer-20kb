const CACHE_NAME = 'orbitwebtools-resizer-20kb-v1';
const ASSETS = [
  '/image-resizer-20kb/',
  '/image-resizer-20kb/index.html',
  '/image-resizer-20kb/manifest.json',
  '/image-resizer-20kb/icon-512.png',
  '/image-resizer-20kb/ssc-photo-resize-20kb/',
  '/image-resizer-20kb/upsc-photo-resize-20kb/',
  '/image-resizer-20kb/photo-size-10kb-to-20kb/',
  '/image-resizer-20kb/signature-resize-10kb-20kb-jpg/',
  '/image-resizer-20kb/photo-signature-size-kaise-kare/',
  '/image-resizer-20kb/ibps-sbi-photo-signature-resize/'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
