/*
 * Maryland Beer Atlas service worker.
 *
 * Cache API strategies for spotty rural coverage: an app-shell precache,
 * network-first HTML/API requests with an offline fallback, and
 * stale-while-revalidate for static assets, Sanity images, and map tiles.
 * Bump CACHE_VERSION whenever a strategy or cache layout changes.
 */

const CACHE_VERSION = 'v1';
const CACHE_PREFIX = 'maryland-beer-atlas';
const PRECACHE_CACHE = `${CACHE_PREFIX}-precache-${CACHE_VERSION}`;
const PAGE_CACHE = `${CACHE_PREFIX}-pages-${CACHE_VERSION}`;
const ASSET_CACHE = `${CACHE_PREFIX}-assets-${CACHE_VERSION}`;
const IMAGE_CACHE = `${CACHE_PREFIX}-images-${CACHE_VERSION}`;
const TILE_CACHE = `${CACHE_PREFIX}-tiles-${CACHE_VERSION}`;
const API_CACHE = `${CACHE_PREFIX}-api-${CACHE_VERSION}`;

const CURRENT_CACHES = [
  PRECACHE_CACHE,
  PAGE_CACHE,
  ASSET_CACHE,
  IMAGE_CACHE,
  TILE_CACHE,
  API_CACHE,
];

const OFFLINE_URL = '/offline';
const PRECACHE_PAGES = ['/', OFFLINE_URL, '/breweries', '/trails', '/guides', '/map'];
const PRECACHE_ASSETS = [
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/images/brewery-placeholder.svg',
];
const PRECACHE_API = ['/api/breweries'];

const CACHE_LIMITS = {
  pages: 50,
  assets: 120,
  images: 80,
  tiles: 200,
  api: 50,
};

const OFFLINE_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Offline | Maryland Beer Atlas</title>
  </head>
  <body style="font-family: system-ui, sans-serif; margin: 0; padding: 3rem 1.5rem; background: #fafafa; color: #18181b;">
    <main style="max-width: 32rem; margin: 0 auto;">
      <p style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #b45309;">Maryland Beer Atlas</p>
      <h1 style="font-size: 2rem; margin: 0.5rem 0 1rem;">You are offline</h1>
      <p style="line-height: 1.6; color: #52525b;">This page has not been saved yet. Previously visited brewery and trail pages remain available.</p>
      <p style="line-height: 1.6; color: #52525b;">Reconnect to load fresh operating hours, addresses, and trail maps.</p>
    </main>
  </body>
</html>`;

function absoluteUrl(path) {
  return new URL(path, self.location.origin).toString();
}

function isCacheableResponse(response) {
  if (!response) return false;
  // Cross-origin images and map tiles can be opaque, but they are still useful offline.
  if (response.type === 'opaque') return true;
  if (!response.ok) return false;
  const cacheControl = response.headers.get('cache-control') || '';
  return !/(?:no-store|private)/i.test(cacheControl);
}

function isPageCacheableResponse(response) {
  // Next.js sends `Cache-Control: no-store` for dynamic SSR pages. Offline
  // support intentionally stores those public pages in the Cache API.
  return Boolean(response && response.ok);
}

function isHtmlResponse(response) {
  return (response.headers.get('content-type') || '').includes('text/html');
}

function isRscResponse(response) {
  return (response.headers.get('content-type') || '').includes('text/x-component');
}

function isBypassed(pathname) {
  return (
    pathname === '/sw.js' ||
    pathname.startsWith('/studio') ||
    pathname.startsWith('/api/health') ||
    pathname.startsWith('/api/revalidate') ||
    pathname.startsWith('/api/reports') ||
    pathname.startsWith('/_next/webpack-hmr') ||
    pathname.startsWith('/__nextjs')
  );
}

function isStaticAsset(url) {
  const pathname = url.pathname;
  if (pathname.startsWith('/_next/static/') || pathname.startsWith('/_next/image')) return true;
  if (pathname.startsWith('/icons/') || pathname.startsWith('/images/') || pathname === '/favicon.ico') {
    return true;
  }
  return /\.(?:css|js|mjs|woff2?|ttf|otf|png|jpe?g|gif|webp|avif|svg|ico)$/i.test(pathname);
}

function isImageAsset(url) {
  return url.pathname.startsWith('/_next/image');
}

function isSanityImage(url) {
  return (
    url.hostname === 'cdn.sanity.io' ||
    url.hostname.endsWith('.sanity.io') ||
    url.hostname.endsWith('.sanity-cdn.com')
  );
}

function isMapTile(url) {
  if (url.hostname === 'tile.openstreetmap.org' || url.hostname.endsWith('.stadiamaps.com')) {
    return true;
  }
  return /\/\d+\/\d+\/\d+(?:@\dx)?\.(?:png|jpe?g|webp|pbf)$/i.test(url.pathname);
}

const ASSET_REFERENCE_PATTERN = /(?:src|href)="([^"]+)"/g;

function extractAssetUrls(html) {
  const urls = new Set();
  for (const match of html.matchAll(ASSET_REFERENCE_PATTERN)) {
    const value = match[1];
    if (
      value.startsWith('/_next/') ||
      value.startsWith('/icons/') ||
      value.startsWith('/images/')
    ) {
      urls.add(value);
    }
  }
  return [...urls];
}

function pageCacheKey(request) {
  const url = new URL(request.url);
  if (request.headers.get('RSC') === '1') {
    url.searchParams.set('__rsc', '1');
  }
  return url.toString();
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  await Promise.all(
    keys.slice(0, keys.length - maxEntries).map((key) => cache.delete(key))
  );
}

async function cacheAsset(path) {
  const cache = await caches.open(ASSET_CACHE);
  const absolute = absoluteUrl(path);
  if (await cache.match(absolute)) return;

  try {
    const response = await fetch(new Request(absolute, { cache: 'reload' }));
    if (!isCacheableResponse(response)) {
      await response.body?.cancel();
      return;
    }
    await cache.put(absolute, response);
    await trimCache(ASSET_CACHE, CACHE_LIMITS.assets);
  } catch {
    // A missing asset must not abort the install or a page cache write.
  }
}

async function cachePageAssets(html) {
  await Promise.allSettled(extractAssetUrls(html).map((path) => cacheAsset(path)));
}

async function precache() {
  const pageCache = await caches.open(PRECACHE_CACHE);

  await Promise.allSettled(
    PRECACHE_PAGES.map(async (path) => {
      const absolute = absoluteUrl(path);
      const response = await fetch(new Request(absolute, { cache: 'reload' }));
      if (!isPageCacheableResponse(response)) {
        await response.body?.cancel();
        return;
      }

      const copy = response.clone();
      await pageCache.put(absolute, response);
      if (isHtmlResponse(copy)) {
        await cachePageAssets(await copy.text());
      }
    })
  );

  await Promise.allSettled(PRECACHE_ASSETS.map((path) => cacheAsset(path)));

  const apiCache = await caches.open(API_CACHE);
  await Promise.allSettled(
    PRECACHE_API.map(async (path) => {
      const absolute = absoluteUrl(path);
      const response = await fetch(new Request(absolute, { cache: 'reload' }));
      if (!isCacheableResponse(response)) {
        await response.body?.cancel();
        return;
      }
      await apiCache.put(absolute, response);
    })
  );
}

function offlineJsonResponse() {
  return new Response(
    JSON.stringify({
      offline: true,
      error: 'You are offline and this data has not been saved yet.',
    }),
    {
      status: 503,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
}

async function networkFirstPage(event, request) {
  const isRsc = request.headers.get('RSC') === '1';
  const key = pageCacheKey(request);
  const cache = await caches.open(PAGE_CACHE);

  try {
    const response = await fetch(request);
    const cacheable =
      isPageCacheableResponse(response) &&
      (isRsc ? isRscResponse(response) : isHtmlResponse(response));

    if (cacheable) {
      const copy = response.clone();
      await cache.put(key, response.clone());
      await trimCache(PAGE_CACHE, CACHE_LIMITS.pages);
      event.waitUntil(copy.text().then((html) => cachePageAssets(html)));
    }

    return response;
  } catch {
    const cached =
      (await cache.match(key)) ||
      (!isRsc ? await cache.match(key, { ignoreSearch: true }) : undefined);
    if (cached) return cached;

    if (isRsc) return offlineJsonResponse();

    const precached = await caches.match(request.url, { ignoreSearch: true });
    if (precached) return precached;

    const offline = await caches.match(absoluteUrl(OFFLINE_URL));
    if (offline) return offline;

    return new Response(OFFLINE_HTML, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }
}

async function networkFirstApi(request) {
  const cache = await caches.open(API_CACHE);

  try {
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
      await cache.put(request, response.clone());
      await trimCache(API_CACHE, CACHE_LIMITS.api);
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    return offlineJsonResponse();
  }
}

async function staleWhileRevalidate(event, request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const network = fetch(request)
    .then(async (response) => {
      if (isCacheableResponse(response)) {
        await cache.put(request, response.clone());
        await trimCache(cacheName, maxEntries);
      } else if (cached) {
        await response.body?.cancel();
      }
      return response;
    })
    .catch(() => undefined);

  if (cached) {
    event.waitUntil(network.then(() => undefined));
    return cached;
  }

  const response = await network;
  return response || new Response('', { status: 504, statusText: 'Offline' });
}

async function cacheFirst(event, request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
      await cache.put(request, response.clone());
      await trimCache(cacheName, maxEntries);
    }
    return response;
  } catch {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

async function cacheUrls(urls) {
  const cache = await caches.open(PAGE_CACHE);
  let cached = 0;

  await Promise.all(
    urls.map(async (path) => {
      const absolute = absoluteUrl(path);
      try {
        const response = await fetch(new Request(absolute, { cache: 'reload' }));
        if (!isPageCacheableResponse(response) || !isHtmlResponse(response)) {
          await response.body?.cancel();
          return;
        }

        const copy = response.clone();
        await cache.put(absolute, response);
        await cachePageAssets(await copy.text());
        cached += 1;
      } catch {
        // Saving one itinerary page should not discard the others.
      }
    })
  );

  await trimCache(PAGE_CACHE, CACHE_LIMITS.pages);
  return { cached, total: urls.length };
}

async function handleMessage(event) {
  const data = event.data || {};

  if (data.type === 'SKIP_WAITING') {
    await self.skipWaiting();
    return;
  }

  if (data.type === 'CACHE_URLS' && Array.isArray(data.urls)) {
    const urls = data.urls.filter((url) => typeof url === 'string' && url.length > 0);
    const result = await cacheUrls(urls);
    const payload = { type: 'CACHE_URLS_COMPLETE', ...result };

    if (event.ports && event.ports[0]) {
      event.ports[0].postMessage(payload);
    }
    if (event.source && typeof event.source.postMessage === 'function') {
      event.source.postMessage(payload);
    }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      await precache();
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && !CURRENT_CACHES.includes(key))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    if (isMapTile(url)) {
      event.respondWith(cacheFirst(event, request, TILE_CACHE, CACHE_LIMITS.tiles));
    } else if (isSanityImage(url)) {
      event.respondWith(staleWhileRevalidate(event, request, IMAGE_CACHE, CACHE_LIMITS.images));
    }
    return;
  }

  if (isBypassed(url.pathname)) return;

  if (request.mode === 'navigate' || request.headers.get('RSC') === '1') {
    event.respondWith(networkFirstPage(event, request));
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirstApi(request));
    return;
  }

  if (isStaticAsset(url)) {
    const cacheName = isImageAsset(url) ? IMAGE_CACHE : ASSET_CACHE;
    const maxEntries = isImageAsset(url) ? CACHE_LIMITS.images : CACHE_LIMITS.assets;
    event.respondWith(staleWhileRevalidate(event, request, cacheName, maxEntries));
  }
});

self.addEventListener('message', (event) => {
  event.waitUntil(handleMessage(event));
});
