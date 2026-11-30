const DionisioSW = {
  fetchWithTimeout(fetcher, request, ms) {
    const controller = new AbortController();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        controller.abort();
        reject(new Error('network timeout'));
      }, ms);
      Promise.resolve(fetcher(request, { signal: controller.signal })).then(
        value => {
          clearTimeout(timer);
          resolve(value);
        },
        error => {
          clearTimeout(timer);
          reject(error);
        }
      );
    });
  },
  cacheName(version) {
    return `dionisio-menu-${version}`;
  },
  strategyFor(url) {
    const target = typeof url === 'string' ? new URL(url, 'http://local.test') : url;
    if (target.mode === 'navigate') return 'network-first';
    return /\.[a-z0-9]+$/i.test(target.pathname || '/') ? 'cache-first' : 'network-first';
  }
};

if (typeof module !== 'undefined' && module.exports) module.exports = DionisioSW;

const VERSION = '2fecc9ee67ea';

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
