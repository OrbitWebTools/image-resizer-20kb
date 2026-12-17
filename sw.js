const CACHE_NAME = 'orbitwebtools-resizer-20kb-v2';
const STATIC_ASSETS = [
  '/image-resizer-20kb/assets/app.css',
  '/image-resizer-20kb/assets/resizer.js',
  '/image-resizer-20kb/manifest.json',
  '/image-resizer-20kb/og-image.png',
  '/image-resizer-20kb/icon-512.png'
];
const HTML_PAGES = [
  '/image-resizer-20kb/',
  '/image-resizer-20kb/photo-size-10kb-to-20kb/',
  '/image-resizer-20kb/ssc-photo-resize-20kb/',
  '/image-resizer-20kb/upsc-photo-resize-20kb/',
  '/image-resizer-20kb/ibps-sbi-photo-signature-resize/',
  '/image-resizer-20kb/signature-resize-10kb-20kb-jpg/',
  '/image-resizer-20kb/photo-signature-size-kaise-kare/',
  '/image-resizer-20kb/about-privacy/'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll([...STATIC_ASSETS, ...HTML_PAGES]))
      .catch(() => {})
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
  const req = event.request;
  if (req.method !== 'GET') return;
  const accept = req.headers.get('accept') || '';
  if (accept.includes('text/html') || req.mode === 'navigate') {
    // Network-first for HTML so SEO/content updates show immediately
    event.respondWith(
      fetch(req)
        .then((resp) => {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          return resp;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match('/image-resizer-20kb/')))
    );
  } else {
    // Cache-first for CSS/JS/images
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req))
    );
  }
});
