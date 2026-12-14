import { beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '../route';
import { RATE_LIMITS, resetRateLimits } from '@/lib/utils/rate-limit';

function get(path = '/api/breweries') {
  return GET(new NextRequest(`http://localhost:3000${path}`));
}

describe('GET /api/breweries - API hardening', () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it('returns cacheable responses with rate limit headers', async () => {
    const res = await get();

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('public');
    expect(res.headers.get('Cache-Control')).toContain('s-maxage');
    expect(res.headers.get('RateLimit-Limit')).toBe(String(RATE_LIMITS.publicGet.limit));
    expect(res.headers.get('RateLimit-Remaining')).toBeTruthy();
  });

  it('trims internal verification metadata from public brewery payloads', async () => {
    const res = await get('/api/breweries?limit=1');
    const json = await res.json();
    const brewery = json.breweries[0];

    expect(brewery).toBeDefined();
    expect(brewery.verification).toBeUndefined();
    expect(brewery.verificationSource).toBeUndefined();
    expect(brewery.sourceInfo).toBeUndefined();
    expect(brewery.verificationStatus).toBeDefined();
    expect(brewery.lastVerified).toBeDefined();
  });

  it('marks validation errors as no-store', async () => {
    const res = await get('/api/breweries?unit=invalid');

    expect(res.status).toBe(400);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('rate limits excessive requests with 429 and Retry-After', async () => {
    let lastResponse: Response | undefined;

    for (let i = 0; i <= RATE_LIMITS.publicGet.limit; i += 1) {
      lastResponse = await get('/api/breweries?limit=1');
    }

    expect(lastResponse?.status).toBe(429);
    expect(lastResponse?.headers.get('Retry-After')).toBeTruthy();
    expect(lastResponse?.headers.get('Cache-Control')).toBe('no-store');
  });
});
