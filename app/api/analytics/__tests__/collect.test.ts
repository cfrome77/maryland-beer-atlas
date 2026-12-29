import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createCollectHandler } from '../collect/route';
import { createMemoryStore } from '@/lib/analytics/memory-store';
import { decodeKey, encodeKey } from '@/lib/analytics/events';
import { resetRateLimits } from '@/lib/utils/rate-limit';

const { pending } = vi.hoisted(() => ({ pending: [] as Array<() => unknown> }));

vi.mock('next/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next/server')>();
  return {
    ...actual,
    after: (task: (() => unknown) | Promise<unknown>) => {
      pending.push(typeof task === 'function' ? (task as () => unknown) : () => task);
    },
  };
});

async function drain() {
  for (const task of pending.splice(0)) {
    await task();
  }
}

function makeRequest(body: unknown, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest('http://localhost:3000/api/analytics/collect', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      origin: 'http://localhost:3000',
      host: 'localhost:3000',
      'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
      'x-forwarded-for': `203.0.113.${Math.floor(Math.random() * 200) + 1}`,
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('POST /api/analytics/collect', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetRateLimits();
    pending.length = 0;
    process.env.ANALYTICS_STORAGE = 'memory';
    process.env.ANALYTICS_HASH_SALT = 'test-salt';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('records a first-party pageview without query strings', async () => {
    const store = createMemoryStore();
    const handler = createCollectHandler(store);

    const response = await handler(makeRequest({ path: '/breweries?county=Howard' }));
    await drain();

    expect(response.status).toBe(204);
    const [day] = store.snapshot();
    expect(Object.keys(day.pageviews).map(decodeKey)).toEqual(['/breweries']);
  });

  it('keeps the referring host and nothing else', async () => {
    const store = createMemoryStore();
    const handler = createCollectHandler(store);

    await handler(
      makeRequest({ path: '/trails/ale-trail', referrer: 'https://news.example.com/story?x=1' })
    );
    await drain();

    const [day] = store.snapshot();
    expect(day.referrers[encodeKey('news.example.com')]).toBe(1);
  });

  it('ignores paths that are not visitor pages', async () => {
    const store = createMemoryStore();
    const handler = createCollectHandler(store);

    const response = await handler(makeRequest({ path: '/studio/content' }));
    await drain();

    expect(response.status).toBe(204);
    expect(store.snapshot()).toHaveLength(0);
  });

  it('ignores bots even when they post a valid payload', async () => {
    const store = createMemoryStore();
    const handler = createCollectHandler(store);

    const response = await handler(
      makeRequest({ path: '/breweries' }, { 'user-agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)' })
    );
    await drain();

    expect(response.status).toBe(204);
    expect(store.snapshot()).toHaveLength(0);
  });

  it('refuses cross-origin writes', async () => {
    const store = createMemoryStore();
    const handler = createCollectHandler(store);

    const response = await handler(
      makeRequest({ path: '/breweries' }, { origin: 'https://evil.example.com' })
    );
    await drain();

    expect(response.status).toBe(403);
    expect(store.snapshot()).toHaveLength(0);
  });

  it('rejects malformed payloads', async () => {
    const store = createMemoryStore();
    const handler = createCollectHandler(store);

    const response = await handler(makeRequest('not-json'));

    expect(response.status).toBe(400);
  });
});
