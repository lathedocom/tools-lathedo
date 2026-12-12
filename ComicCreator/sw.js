const CACHE_NAME = 'lathedo-comic-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './mobile.css',
  './manifest.json',
  './js/zip-engine.js',
  './js/pdf-engine.js',
  './js/storage-manager.js',
  './js/history-manager.js',
  './js/template-manager.js',
  './js/bubble-manager.js',
  './js/effect-manager.js',
  './js/project-manager.js',
  './js/asset-manager.js',
  './js/render-engine.js',
  './js/export-manager.js',
  './js/ui-manager.js',
  './js/mobile-ux.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url)))
    )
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
  const url = new URL(event.request.url);

  // Cache-first cho Google Fonts & Material Symbols
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-first cho file nội bộ để luôn nhận bản cập nhật mới nhất khi có mạng
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(event.request).then((m) => m || caches.match('./index.html')))
    );
  }
});