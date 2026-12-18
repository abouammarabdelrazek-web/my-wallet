const CACHE = 'mahfaza-v5';

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const accept = event.request.headers.get('accept') || '';
  const isPage = event.request.mode === 'navigate' || accept.indexOf('text/html') !== -1;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (isPage) {
      const cached = await cache.match(event.request, { ignoreSearch: true });
      const update = fetch(event.request, { cache: 'no-store' })
        .then((fresh) => { if (fresh && fresh.ok) cache.put(event.request, fresh.clone()); return fresh; })
        .catch(() => null);
      if (cached) { event.waitUntil(update); return cached; }
      const fresh = await update;
      if (fresh) return fresh;
      throw new Error('offline');
    }
    const cached = await cache.match(event.request, { ignoreSearch: true });
    if (cached) return cached;
    const network = await fetch(event.request);
    if (network && network.ok) cache.put(event.request, network.clone());
    return network;
  })());
});
