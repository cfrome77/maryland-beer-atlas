import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const ORIGIN = 'https://maryland-beer-atlas.test';

function normalizeKey(request: Request | string): string {
  const raw = typeof request === 'string' ? request : request.url;
  return new URL(raw, ORIGIN).toString();
}

function withoutSearch(key: string): string {
  const url = new URL(key);
  url.search = '';
  return url.toString();
}

class MemoryCache {
  private readonly entries = new Map<string, Response>();

  async put(request: Request | string, response: Response) {
    this.entries.set(normalizeKey(request), response.clone());
  }

  async match(request: Request | string, options?: CacheQueryOptions) {
    const key = normalizeKey(request);
    const exact = this.entries.get(key);
    if (exact) return exact.clone();

    if (options?.ignoreSearch) {
      const target = withoutSearch(key);
      for (const [candidate, response] of this.entries) {
        if (withoutSearch(candidate) === target) return response.clone();
      }
    }

    return undefined;
  }

  async keys() {
    return [...this.entries.keys()].map((key) => new Request(key));
  }

  async delete(request: Request | string) {
    return this.entries.delete(normalizeKey(request));
  }

  has(request: Request | string) {
    return this.entries.has(normalizeKey(request));
  }

  get size() {
    return this.entries.size;
  }
}

class MemoryCacheStorage {
  private readonly stores = new Map<string, MemoryCache>();

  async open(name: string) {
    let cache = this.stores.get(name);
    if (!cache) {
      cache = new MemoryCache();
      this.stores.set(name, cache);
    }
    return cache;
  }

  async keys() {
    return [...this.stores.keys()];
  }

  async delete(name: string) {
    return this.stores.delete(name);
  }

  async match(request: Request | string, options?: CacheQueryOptions) {
    for (const cache of this.stores.values()) {
      const response = await cache.match(request, options);
      if (response) return response;
    }
    return undefined;
  }

  peek(name: string) {
    return this.stores.get(name);
  }
}

function htmlResponse(body: string) {
  return new Response(body, {
    status: 200,
    // Next.js dynamic SSR pages are served with no-store; offline caching must
    // still store these public pages.
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createFetchMock() {
  return vi.fn(async (input: Request | string) => {
    const url = new URL(typeof input === 'string' ? input : input.url, ORIGIN);

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ breweries: [{ slug: 'flying-dog-brewery' }] });
    }
    if (url.pathname === '/offline') {
      return htmlResponse('<html><body><h1>Offline fallback</h1></body></html>');
    }
    if (
      url.pathname.startsWith('/_next/') ||
      /\.(?:js|css|png|jpe?g|svg|webp)$/i.test(url.pathname)
    ) {
      return new Response('asset-body', {
        status: 200,
        headers: { 'Content-Type': 'application/javascript' },
      });
    }

    return htmlResponse(
      `<html><head><script src="/_next/static/chunks/app.js"></script></head><body><h1>${url.pathname}</h1></body></html>`
    );
  });
}

interface ServiceWorkerEvent {
  waitUntil: ReturnType<typeof vi.fn>;
  respondWith?: ReturnType<typeof vi.fn>;
  request?: Request;
  [key: string]: unknown;
}

type Listener = (event: ServiceWorkerEvent) => void;

function loadHarness() {
  const source = readFileSync(resolve(process.cwd(), 'public/sw.js'), 'utf8');
  const listeners = new Map<string, Listener[]>();

  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, listener: Listener) => {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
    skipWaiting: vi.fn(async () => {}),
    clients: { claim: vi.fn(async () => {}) },
  };

  const caches = new MemoryCacheStorage();
  const fetchMock = createFetchMock();

  const factory = new Function(
    'self',
    'caches',
    'fetch',
    'Response',
    'Request',
    'URL',
    'console',
    `${source}
return {
  CACHE_VERSION,
  PRECACHE_CACHE,
  PAGE_CACHE,
  ASSET_CACHE,
  IMAGE_CACHE,
  TILE_CACHE,
  API_CACHE,
  PRECACHE_PAGES,
  PRECACHE_ASSETS,
  PRECACHE_API,
  OFFLINE_URL,
  isStaticAsset,
  isBypassed,
  isCacheableResponse,
  extractAssetUrls,
  absoluteUrl,
  trimCache,
  cacheUrls
};`
  );

  const internals = factory(self, caches, fetchMock, Response, Request, URL, console);

  const dispatch = async (type: string, event: ServiceWorkerEvent) => {
    for (const listener of listeners.get(type) ?? []) listener(event);
    const waits = event.waitUntil.mock.calls.map(
      (call) => call[0] as Promise<unknown>
    );
    await Promise.all(waits);
  };

  const fetchEvent = (request: Request) => {
    const waits: Promise<unknown>[] = [];
    const event = {
      request,
      respondWith: vi.fn(),
      waitUntil: vi.fn((promise: Promise<unknown>) => {
        waits.push(promise);
      }),
    };
    return { event, waits };
  };

  return { self, caches, fetch: fetchMock, internals, dispatch, fetchEvent };
}

function navigationRequest(path: string) {
  const request = new Request(`${ORIGIN}${path}`, {
    headers: { Accept: 'text/html' },
  });
  Object.defineProperty(request, 'mode', { configurable: true, value: 'navigate' });
  return request;
}

async function respond(harness: ReturnType<typeof loadHarness>, request: Request) {
  const { event, waits } = harness.fetchEvent(request);
  await harness.dispatch('fetch', event);
  const responsePromise = event.respondWith.mock.calls[0]?.[0] as
    | Promise<Response>
    | undefined;
  const response = responsePromise ? await responsePromise : undefined;
  await Promise.all(waits);
  return { event, response };
}

describe('public/sw.js offline caching strategies', () => {
  it('precaches the app shell, static assets, and brewery metadata', async () => {
    const harness = loadHarness();
    const event = { waitUntil: vi.fn() };

    await harness.dispatch('install', event);

    expect(harness.self.skipWaiting).toHaveBeenCalled();

    const precache = harness.caches.peek(harness.internals.PRECACHE_CACHE)!;
    expect(precache.has('/')).toBe(true);
    expect(precache.has(harness.internals.OFFLINE_URL)).toBe(true);
    expect(precache.has('/trails')).toBe(true);
    expect(precache.has('/breweries')).toBe(true);

    const assets = harness.caches.peek(harness.internals.ASSET_CACHE)!;
    expect(assets.has('/_next/static/chunks/app.js')).toBe(true);
    expect(assets.has('/icons/icon-192.png')).toBe(true);

    const api = harness.caches.peek(harness.internals.API_CACHE)!;
    expect(api.has('/api/breweries')).toBe(true);
  });

  it('removes caches from older versions during activation', async () => {
    const harness = loadHarness();
    await harness.caches.open('maryland-beer-atlas-pages-v0');
    await harness.caches.open(harness.internals.PAGE_CACHE);

    await harness.dispatch('activate', { waitUntil: vi.fn() });

    const keys = await harness.caches.keys();
    expect(keys).not.toContain('maryland-beer-atlas-pages-v0');
    expect(keys).toContain(harness.internals.PAGE_CACHE);
    expect(harness.self.clients.claim).toHaveBeenCalled();
  });

  it('serves a cached itinerary page when the network drops', async () => {
    const harness = loadHarness();
    await harness.dispatch('install', { waitUntil: vi.fn() });

    const path = '/trails/downtown-frederick-taproom-walk';
    const online = await respond(harness, navigationRequest(path));
    expect(await online.response!.text()).toContain(path);

    harness.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const offline = await respond(harness, navigationRequest(path));
    expect(await offline.response!.text()).toContain(path);
  });

  it('falls back to the offline page for pages that were never cached', async () => {
    const harness = loadHarness();
    await harness.dispatch('install', { waitUntil: vi.fn() });

    harness.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const { response } = await respond(harness, navigationRequest('/contact'));

    expect(await response!.text()).toContain('Offline fallback');
  });

  it('caches API responses and returns them offline', async () => {
    const harness = loadHarness();
    await harness.dispatch('install', { waitUntil: vi.fn() });

    const request = new Request(`${ORIGIN}/api/breweries?county=Frederick`);
    const online = await respond(harness, request);
    expect(await online.response!.json()).toEqual({
      breweries: [{ slug: 'flying-dog-brewery' }],
    });

    harness.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const offline = await respond(harness, request);
    expect(await offline.response!.json()).toEqual({
      breweries: [{ slug: 'flying-dog-brewery' }],
    });
  });

  it('returns a structured offline response for uncached API data', async () => {
    const harness = loadHarness();
    harness.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const { response } = await respond(
      harness,
      new Request(`${ORIGIN}/api/breweries?county=Nowhere`)
    );

    expect(response!.status).toBe(503);
    expect(await response!.json()).toMatchObject({ offline: true });
  });

  it('uses stale-while-revalidate for static assets', async () => {
    const harness = loadHarness();
    const request = new Request(`${ORIGIN}/_next/static/chunks/main.js`);

    const online = await respond(harness, request);
    expect(await online.response!.text()).toBe('asset-body');

    harness.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const offline = await respond(harness, request);
    expect(await offline.response!.text()).toBe('asset-body');
  });

  it('caches Sanity images and map tiles for offline trail maps', async () => {
    const harness = loadHarness();

    const imageRequest = new Request(
      'https://cdn.sanity.io/images/project/dataset/brewery.jpg'
    );
    const image = await respond(harness, imageRequest);
    expect(image.response).toBeDefined();

    const tileRequest = new Request(
      'https://tile.openstreetmap.org/12/1170/1567.png'
    );
    const tile = await respond(harness, tileRequest);
    expect(tile.response).toBeDefined();

    expect(
      harness.caches.peek(harness.internals.IMAGE_CACHE)!.has(imageRequest)
    ).toBe(true);
    expect(
      harness.caches.peek(harness.internals.TILE_CACHE)!.has(tileRequest)
    ).toBe(true);
  });

  it('never intercepts mutations or private Studio routes', async () => {
    const harness = loadHarness();

    const mutation = harness.fetchEvent(
      new Request(`${ORIGIN}/api/reports`, { method: 'POST', body: '{}' })
    );
    await harness.dispatch('fetch', mutation.event);
    expect(mutation.event.respondWith).not.toHaveBeenCalled();

    const studio = harness.fetchEvent(navigationRequest('/studio/structure'));
    await harness.dispatch('fetch', studio.event);
    expect(studio.event.respondWith).not.toHaveBeenCalled();

    const health = harness.fetchEvent(new Request(`${ORIGIN}/api/health`));
    await harness.dispatch('fetch', health.event);
    expect(health.event.respondWith).not.toHaveBeenCalled();
  });

  it('saves a requested itinerary and reports progress to the page', async () => {
    const harness = loadHarness();
    const port = { postMessage: vi.fn() };
    const source = { postMessage: vi.fn() };
    const event = {
      data: { type: 'CACHE_URLS', urls: ['/trails/a', '/breweries/b'] },
      ports: [port],
      source,
      waitUntil: vi.fn(),
    };

    await harness.dispatch('message', event);

    expect(port.postMessage).toHaveBeenCalledWith({
      type: 'CACHE_URLS_COMPLETE',
      cached: 2,
      total: 2,
    });
    expect(source.postMessage).toHaveBeenCalledWith({
      type: 'CACHE_URLS_COMPLETE',
      cached: 2,
      total: 2,
    });

    const pages = harness.caches.peek(harness.internals.PAGE_CACHE)!;
    expect(pages.has('/trails/a')).toBe(true);
    expect(pages.has('/breweries/b')).toBe(true);
  });

  it('extracts only same-origin application assets from page HTML', () => {
    const harness = loadHarness();
    const urls = harness.internals.extractAssetUrls(
      '<script src="/_next/static/app.js"></script><link href="/images/hero.png"><img src="https://cdn.sanity.io/a.jpg"><a href="/trails">Trails</a>'
    );

    expect(urls).toEqual(['/_next/static/app.js', '/images/hero.png']);
  });

  it('recognizes cacheable responses and bypass paths', () => {
    const harness = loadHarness();
    const { isCacheableResponse, isBypassed } = harness.internals;

    expect(isCacheableResponse(new Response('ok', { status: 200 }))).toBe(true);
    expect(isCacheableResponse(new Response('missing', { status: 404 }))).toBe(false);
    expect(
      isCacheableResponse(
        new Response('private', {
          status: 200,
          headers: { 'Cache-Control': 'private, no-store' },
        })
      )
    ).toBe(false);

    expect(isBypassed('/studio/structure')).toBe(true);
    expect(isBypassed('/api/health')).toBe(true);
    expect(isBypassed('/api/breweries')).toBe(false);
    expect(isBypassed('/trails')).toBe(false);
  });
});
