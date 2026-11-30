const VERSION = '<!--VERSION-->';

async function cachedMenu(cache, request) {
  return (await cache.match(request)) || (await cache.match('/index.html')) || Response.error();
}

async function handleRequest(request) {
  const cache = await caches.open(DionisioSW.cacheName(VERSION));
  if (DionisioSW.strategyFor(request) === 'cache-first') {
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  }
  try {
    const response = await DionisioSW.fetchWithTimeout(fetch, request, 1000);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return cachedMenu(cache, request);
  }
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(DionisioSW.cacheName(VERSION))
      .then(cache => cache.addAll(['/', '/index.html']))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(key => key !== DionisioSW.cacheName(VERSION)).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(handleRequest(event.request));
});
