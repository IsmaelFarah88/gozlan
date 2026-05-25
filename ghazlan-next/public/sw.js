const CACHE_NAME = 'ghazlan-net-v2';
const ASSETS_TO_CACHE = [
  '/icon-192.png',
  '/icon-512.png',
];

const STATIC_EXTENSIONS = [
  '.js',
  '.css',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.svg',
  '.ico',
  '.webp',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // 1. Only intercept GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Intercept and cache Map Tiles for offline use
  const isMapTile = url.hostname.includes('tile.openstreetmap.org') ||
                    url.hostname.includes('arcgisonline.com') ||
                    url.hostname.includes('cartocdn.com');

  if (isMapTile) {
    event.respondWith(
      caches.open('ghazlan-map-tiles-v1').then((cache) => {
        return cache.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          return fetch(event.request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          }).catch(() => {
            // Fail silently
          });
        });
      })
    );
    return;
  }

  // 2. Do not intercept document navigation (full page reloads)
  if (event.request.mode === 'navigate') {
    return;
  }

  // 3. Do not intercept API requests
  if (url.pathname.startsWith('/api')) {
    return;
  }

  // 4. Do not intercept Next.js RSC (React Server Component) transitions
  const isRSC = event.request.headers.has('RSC') || 
                event.request.headers.has('Next-Router-State-Tree') || 
                event.request.headers.has('Next-Router-Prefetch');
  if (isRSC) {
    return;
  }

  // 5. Determine if it is a static asset to cache
  const isNextStatic = url.pathname.includes('/_next/static/');
  const isStaticExt = STATIC_EXTENSIONS.some(ext => url.pathname.toLowerCase().endsWith(ext));
  const isPrecached = ASSETS_TO_CACHE.includes(url.pathname);

  const shouldCache = isNextStatic || isStaticExt || isPrecached;

  if (!shouldCache) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((response) => {
        // Cache successful basic responses
        if (response && response.status === 200 && response.type === 'basic') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      }).catch(() => {
        // Fallback for network error
      });
    })
  );
});
