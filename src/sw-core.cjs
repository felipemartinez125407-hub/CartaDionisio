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
