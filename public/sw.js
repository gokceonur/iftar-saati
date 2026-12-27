/**
 * Offline support.
 * - Pages and data: network first, so times are never stale while online. The cache answers when offline.
 * - Built assets under /_astro/ have a hash in the name, so the cache can answer first.
 */
const CACHE = 'iftar-saati-1';
const OFFLINE_PAGE = '/cevrimdisi';
const NETWORK_TIMEOUT_MS = 4000;
const MAX_ENTRIES = 80;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([OFFLINE_PAGE, '/'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'keep') return;
  const urls = event.data.urls.filter((url) => new URL(url).origin === self.location.origin);
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(urls.map((url) => cache.add(withoutHash(url)).catch(() => {})));
    await trim(cache);
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(url.pathname.startsWith('/_astro/') ? cacheFirst(request) : networkFirst(request));
});

function withoutHash(url) {
  return url.split('#')[0];
}

async function trim(cache) {
  const keys = (await cache.keys()).filter(({ url }) => !url.endsWith(OFFLINE_PAGE));
  // The oldest entries come first.
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES)).map((key) => cache.delete(key)));
}

async function store(request, response) {
  if (!response.ok) return;
  const cache = await caches.open(CACHE);
  await cache.put(withoutHash(request.url), response);
}

async function cacheFirst(request) {
  const cached = await caches.match(request.url);
  if (cached) return cached;
  const response = await fetch(request);
  await store(request, response.clone());
  return response;
}

async function networkFirst(request) {
  const network = fetch(request).then(async (response) => {
    await store(request, response.clone());
    return response;
  });
  // A failed request after the timeout must not become an unhandled rejection.
  network.catch(() => {});
  try {
    const timeout = new Promise((_, reject) => setTimeout(reject, NETWORK_TIMEOUT_MS, new Error('timeout')));
    return await Promise.race([network, timeout]);
  } catch {
    const cached = await caches.match(withoutHash(request.url));
    if (cached) return cached;
    if (request.mode === 'navigate') return (await caches.match(OFFLINE_PAGE)) ?? network;
    return network;
  }
}
