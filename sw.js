const CACHE_NAME = 'rgchambers-v24.21.0';

const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/faq.html',
  '/notary-public-matara.html',
  '/deed-lawyer-matara.html',
  '/company-registration-matara.html',
  '/overseas-power-of-attorney-sri-lanka.html',
  '/land-registry-title-search-sri-lanka.html',
  '/company-registration-sri-lanka-beneficial-ownership.html',
  '/land-partition-law-procedure-sri-lanka.html',
  '/foreign-investment-property-acquisition-sri-lanka.html',
  '/last-will-testamentary-probate-sri-lanka.html',
  '/sri-lanka-stamp-duty-calculator.html',
  '/sinhala-legal-notary-guide-matara.html',
  '/bim-saviya-title-registration-sri-lanka.html',
  '/sri-lanka-lease-agreement-stamp-duty.html',
  '/privacy-policy.html',
  '/terms-of-engagement.html',
  '/css/style.min.css',
  '/css/subpages.min.css',
  '/css/enhancements.min.css',
  '/js/main.min.js?v=12.0.0',
  '/js/frosted-glass-bg.min.js?v=16.0.0',
  '/assets/fonts/cormorant-garamond-latin.woff2',
  '/assets/fonts/cormorant-garamond-italic-latin.woff2',
  '/assets/fonts/plus-jakarta-sans-latin.woff2',
  '/searchlogo.svg',
  '/favicon.ico',
  '/favicon-32x32.png',
  '/favicon-16x16.png',
  '/apple-touch-icon.png',
  '/manifest.json',
  '/photo.webp',
  '/fort.webp',
  '/kotavila1.webp',
  '/kotavila1-240.webp',
  '/kotavila2.webp',
  '/images/world-map-accurate.webp?v=20261223',
  '/images/snow-drift-1.webp?v=20261223',
  '/images/snow-drift-2.webp?v=20261223',
  '/images/snow-drift-3.webp?v=20261223',
  '/images/snow-drift-4.webp?v=20261223',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      );
    })
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // Network-First for HTML navigation
  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => {
          return caches.match(request).then(cached => cached || caches.match('/'));
        })
    );
    return;
  }

  // Stale-While-Revalidate for Static Assets
  event.respondWith(
    caches.match(request).then(cachedResponse => {
      const fetchPromise = fetch(request).then(networkResponse => {
        if (networkResponse && networkResponse.status === 200) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
        }
        return networkResponse;
      }).catch(() => {});

      return cachedResponse || fetchPromise;
    })
  );
});
