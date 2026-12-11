import { beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '../route';
import { RATE_LIMITS, resetRateLimits } from '@/lib/utils/rate-limit';

const validReport = {
  breweryId: 'heavy-seas-beer',
  brewerySlug: 'heavy-seas-beer',
  breweryName: 'Heavy Seas Beer',
  reportType: 'hours_change',
  details: 'Taproom is now open on Mondays from 4 PM - 9 PM.',
};

function post(body: unknown) {
  return POST(
    new NextRequest('http://localhost:3000/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  );
}

describe('POST /api/reports - API hardening', () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it('returns no-store responses with rate limit headers', async () => {
    const res = await post(validReport);

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('RateLimit-Limit')).toBe(String(RATE_LIMITS.publicPost.limit));
  });

  it('rate limits repeated submissions with 429 and Retry-After', async () => {
    let lastResponse: Response | undefined;

    for (let i = 0; i <= RATE_LIMITS.publicPost.limit; i += 1) {
      lastResponse = await post(validReport);
    }

    expect(lastResponse?.status).toBe(429);
    expect(lastResponse?.headers.get('Retry-After')).toBeTruthy();
    expect(lastResponse?.headers.get('Cache-Control')).toBe('no-store');
  });
});
