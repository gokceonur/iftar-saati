/**
 * Offline support.
 * - Pages and data: network first, so times are never stale while online. The cache answers when offline.
 * - Built assets under /_astro/ have a hash in the name, so the cache can answer first.
 */
const CACHE = 'iftar-saati-1';
const OFFLINE_PAGE = '/cevrimdisi';
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([OFFLINE_PAGE, '/'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

// The first page is loaded before this worker exists, so the page sends the list of what it has loaded.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'keep') return;
  const urls = event.data.urls.filter((url) => new URL(url).origin === self.location.origin);
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.allSettled(urls.map((url) => cache.add(withoutHash(url))))));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(url.pathname.startsWith('/_astro/') ? cacheFirst(event) : networkFirst(event));
});

function withoutHash(url) {
  return url.split('#')[0];
}

/** Shared links carry tracking parameters, and the page is the same without them. */
function findCached(request) {
  return caches.match(withoutHash(request.url), { ignoreSearch: true });
}

/** Saves the answer in the background. A full disk must not break the page. */
async function fetchAndStore(event) {
  const response = await fetch(event.request);
  if (response.ok) {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE).then((cache) => cache.put(withoutHash(event.request.url), copy)).catch(() => {}));
  }
  return response;
}

async function cacheFirst(event) {
  return (await caches.match(event.request.url)) ?? fetchAndStore(event);
}

async function networkFirst(event) {
  const network = fetchAndStore(event);
  // When the timeout wins, a later network error must not become an unhandled rejection.
  network.catch(() => {});
  const timeout = new Promise((_, reject) => setTimeout(reject, NETWORK_TIMEOUT_MS, new Error('timeout')));
  try {
    const response = await Promise.race([network, timeout]);
    // A server error must not replace a page that the visitor already has.
    if (response.status < 500) return response;
    return (await findCached(event.request)) ?? response;
  } catch {
    const cached = await findCached(event.request);
    if (cached) return cached;
    // The connection may be slow and not gone. Only a real failure shows the offline page.
    if (event.request.mode !== 'navigate') return network;
    return network.catch(() => caches.match(OFFLINE_PAGE));
  }
}
