
const CACHE_NAME = 'flowerpot-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json'
];

// External CDN libraries to cache (opaque)
const EXTERNAL_LIBS = [
    'https://cdn.tailwindcss.com',
    'https://esm.sh/react@^19.2.3/',
    'https://esm.sh/react-dom@^19.2.3/',
    'https://esm.sh/react-router-dom@^7.11.0',
    'https://esm.sh/recharts@^3.6.0',
    'https://esm.sh/lucide-react@^0.562.0'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
        // Cache local core assets
        cache.addAll(ASSETS_TO_CACHE);
        // Attempt to cache external libs (no-cors for opaque)
        EXTERNAL_LIBS.forEach(lib => {
            fetch(lib, { mode: 'no-cors' }).then(res => cache.put(lib, res));
        });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    // Strategy: Stale-While-Revalidate for most things
    // If offline, return cache. If online, fetch and update cache.
    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            const fetchPromise = fetch(event.request).then((networkResponse) => {
                // Check if valid response
                if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
                    // For CDN/cors requests, we might accept opaque types to cache
                    if (networkResponse.type === 'opaque') {
                         const responseToCache = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, responseToCache);
                        });
                        return networkResponse;
                    }
                }

                const responseToCache = networkResponse.clone();
                caches.open(CACHE_NAME).then((cache) => {
                    cache.put(event.request, responseToCache);
                });
                return networkResponse;
            }).catch(() => {
                // Network failed
                return cachedResponse;
            });

            // Return cached response immediately if available, otherwise wait for network
            return cachedResponse || fetchPromise;
        })
    );
});
