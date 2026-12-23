import { createServer, type Server } from 'node:http';
import { once } from 'node:events';
import { afterAll, beforeAll, beforeEach, describe, it, expect } from 'vitest';
import {
  checkRateLimit,
  checkRequestRateLimit,
  getRateLimitBackend,
  hashClientIdentifier,
  resetRateLimits,
} from '../rate-limit';

describe('Rate limiter', () => {
  const config = { limit: 2, windowMs: 1000 };

  beforeEach(() => {
    resetRateLimits();
  });

  it('allows requests up to the limit and then blocks', () => {
    const first = checkRateLimit('client-a', config, 1_000);
    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);

    const second = checkRateLimit('client-a', config, 1_100);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);

    const third = checkRateLimit('client-a', config, 1_200);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('allows requests again after the window expires', () => {
    expect(checkRateLimit('client-b', config, 1_000).allowed).toBe(true);
    expect(checkRateLimit('client-b', config, 1_100).allowed).toBe(true);
    expect(checkRateLimit('client-b', config, 1_200).allowed).toBe(false);

    const afterWindow = checkRateLimit('client-b', config, 2_001);
    expect(afterWindow.allowed).toBe(true);
  });

  it('keeps independent counters for different clients', () => {
    expect(checkRateLimit('client-c', config, 1_000).allowed).toBe(true);
    expect(checkRateLimit('client-c', config, 1_100).allowed).toBe(true);
    expect(checkRateLimit('client-c', config, 1_200).allowed).toBe(false);

    expect(checkRateLimit('client-d', config, 1_200).allowed).toBe(true);
  });

  it('hashes client identifiers without exposing the raw value', () => {
    const hash = hashClientIdentifier('203.0.113.10');
    expect(hash).toMatch(/^anon-[0-9a-f]{8}$/);
    expect(hash).not.toContain('203.0.113.10');
    expect(hashClientIdentifier('203.0.113.10')).toBe(hash);
  });
});

describe('Shared rate limiter', () => {
  let server: Server;
  let baseUrl: string;
  const counters = new Map<string, number>();
  const originalUrl = process.env.UPSTASH_REDIS_REST_URL;
  const originalToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  beforeAll(async () => {
    server = createServer((req, res) => {
      if (req.method !== 'POST' || req.url !== '/pipeline') {
        res.writeHead(404).end();
        return;
      }

      let raw = '';
      req.on('data', (chunk) => {
        raw += chunk;
      });
      req.on('end', () => {
        const commands = JSON.parse(raw) as string[][];
        const results = commands.map(([command, key]) => {
          if (command === 'SET') {
            if (!counters.has(key)) counters.set(key, 0);
            return { result: 'OK' };
          }
          if (command === 'INCR') {
            const next = (counters.get(key) ?? 0) + 1;
            counters.set(key, next);
            return { result: next };
          }
          if (command === 'PTTL') return { result: 60_000 };
          return { error: 'unsupported command' };
        });
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(results));
      });
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Test server did not bind a port');
    baseUrl = `http://127.0.0.1:${address.port}`;
    process.env.UPSTASH_REDIS_REST_URL = baseUrl;
    process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
  });

  afterAll(async () => {
    if (originalUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = originalUrl;
    if (originalToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = originalToken;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(() => {
    counters.clear();
    resetRateLimits();
  });

  it('reports the shared backend when Upstash is configured', () => {
    expect(getRateLimitBackend()).toBe('shared');
  });

  it('counts requests across the shared store', async () => {
    const request = new Request('https://marylandbeeratlas.com/api/breweries', {
      headers: { 'x-forwarded-for': '203.0.113.55' },
    });

    const first = await checkRequestRateLimit(request, 'shared-test', { limit: 2, windowMs: 60_000 });
    const second = await checkRequestRateLimit(request, 'shared-test', { limit: 2, windowMs: 60_000 });
    const third = await checkRequestRateLimit(request, 'shared-test', { limit: 2, windowMs: 60_000 });

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
    expect([...counters.values()]).toEqual([3]);
  });
});
