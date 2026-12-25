// KILN service worker — network-first for HTML navigation, cache-first for static assets.
const VERSION = 'kiln-v14';
const STATIC_CACHE = VERSION + '-static';
const PAGE_CACHE = VERSION + '-pages';
const PRECACHE = ['./', './play/', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => Promise.all(PRECACHE.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('kiln-') && k !== STATIC_CACHE && k !== PAGE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function pageKey(url) {
  // Normalize navigations so /kiln/?v=abc and /kiln/ share one offline entry, likewise /play/.
  const u = new URL(url);
  let p = u.pathname;
  if (p.endsWith('index.html')) p = p.slice(0, -'index.html'.length);
  if (!p.endsWith('/')) p += '/';
  return u.origin + p;
}

async function networkFirstPage(request) {
  const cache = await caches.open(PAGE_CACHE);
  const key = pageKey(request.url);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) cache.put(key, fresh.clone()).catch(() => {});
    return fresh;
  } catch (err) {
    const cached = await cache.match(key);
    if (cached) return cached;
    const stat = await caches.open(STATIC_CACHE);
    const fallback = await stat.match(key, { ignoreSearch: true });
    if (fallback) return fallback;
    const root = await stat.match('./');
    if (root) return root;
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res && res.ok) cache.put(request, res.clone()).catch(() => {});
  return res;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const accept = request.headers.get('accept') || '';
  const isPage = request.mode === 'navigate' || (request.destination === 'document') || (accept.includes('text/html') && !url.pathname.match(/\.(png|webmanifest|js|css|svg)$/));
  if (isPage) {
    event.respondWith(networkFirstPage(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});
