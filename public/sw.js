const CACHE = 'mahfaza-v31';
const NET_TIMEOUT = 3500;

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((value) => { clearTimeout(timer); resolve(value); }, (error) => { clearTimeout(timer); reject(error); });
  });
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const accept = event.request.headers.get('accept') || '';
  const isPage = event.request.mode === 'navigate' || accept.indexOf('text/html') !== -1;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    /* الصفحة: الشبكة الأول — عشان أي نشر جديد يبان من أول فتحة، والكاش بس لو النت وقع */
    if (isPage) {
      try {
        const fresh = await withTimeout(fetch(event.request, { cache: 'no-store' }), NET_TIMEOUT);
        if (fresh && fresh.ok) {
          cache.put(event.request, fresh.clone());
          return fresh;
        }
        throw new Error('bad');
      } catch (error) {
        const cached = await cache.match(event.request, { ignoreSearch: true });
        if (cached) return cached;
        throw error;
      }
    }

    /* ملفات البناء بأسماء متغيرة (index-xxxx.js): الكاش أول، ولو مش موجود نجيب من الشبكة */
    const cached = await cache.match(event.request, { ignoreSearch: true });
    if (cached) return cached;
    const network = await fetch(event.request);
    if (network && network.ok) cache.put(event.request, network.clone());
    return network;
  })());
});
