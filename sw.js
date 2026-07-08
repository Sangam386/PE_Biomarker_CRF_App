const CACHE_NAME = 'pe-crf-v1';
const ASSETS = [
  '/',
  '/PE_Biomarker_CRF_App.html',
  '/manifest.json',
  '/offline.html'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    ))
  );
});

// Network-first for navigation, cache-first for other assets
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Serve navigation requests with network-first and fallback to offline page
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        // successful navigation -> update cache and return
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, copy));
        return res;
      }).catch(() => caches.match('/offline.html'))
    );
    return;
  }

  // For other requests, try cache first then network
  event.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(res => {
      if (!res || res.status !== 200) return res;
      const copy = res.clone();
      caches.open(CACHE_NAME).then(c => c.put(req, copy));
      return res;
    }).catch(() => {
      // If request is for an image, return a 1x1 transparent GIF data URI
      if (req.destination === 'image') {
        return new Response(atob('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='), { headers: { 'Content-Type': 'image/gif' } });
      }
      return caches.match('/offline.html');
    }))
  );
});
