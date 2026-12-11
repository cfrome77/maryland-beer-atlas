import { beforeEach, describe, expect, it } from 'vitest';
import { POST } from '../route';
import { RATE_LIMITS, resetRateLimits } from '@/lib/utils/rate-limit';

function post(payload: unknown) {
  return POST(
    new Request('http://localhost:3000/api/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: typeof payload === 'string' ? payload : JSON.stringify(payload),
    })
  );
}

describe('POST /api/recommendations - API hardening', () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it('returns recommendations for a valid payload and marks the response no-store', async () => {
    const res = await post({ lat: 39.29, lon: -76.61, maxMiles: 100, limit: 5 });

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('RateLimit-Limit')).toBe(String(RATE_LIMITS.publicPost.limit));

    const json = await res.json();
    expect(Array.isArray(json.recommendations)).toBe(true);
    expect(json.recommendations.length).toBeGreaterThan(0);

    const computed = json.recommendations.filter(
      (rec: { source: string }) => rec.source === 'computed'
    );
    expect(computed.length).toBeLessThanOrEqual(5);
  });

  it('accepts a preference-only payload without coordinates', async () => {
    const res = await post({
      foodRequired: true,
      dogFriendlyRequired: true,
      region: 'Central',
      breweryType: 'Brewpub',
      limit: 3,
    });

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Array.isArray(json.recommendations)).toBe(true);
  });

  it('rejects malformed JSON with a 400 response', async () => {
    const res = await post('{not-json');

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid JSON request payload');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('rejects non-numeric and out-of-range coordinates', async () => {
    expect((await post({ lat: '39.29', lon: -76.61 })).status).toBe(400);
    expect((await post({ lat: 100, lon: -76.61 })).status).toBe(400);
    expect((await post({ lat: 39.29, lon: 200 })).status).toBe(400);
  });

  it('rejects coordinates supplied without their pair', async () => {
    const latOnly = await post({ lat: 39.29 });
    expect(latOnly.status).toBe(400);

    const json = await latOnly.json();
    expect(json.error).toBe('Validation failed');
    expect(JSON.stringify(json.issues)).toContain('Both lat and lon must be provided together');

    expect((await post({ lon: -76.61 })).status).toBe(400);
  });

  it('rejects invalid limits, distances, enums, and unknown fields', async () => {
    expect((await post({ limit: 0 })).status).toBe(400);
    expect((await post({ limit: 101 })).status).toBe(400);
    expect((await post({ limit: 2.5 })).status).toBe(400);
    expect((await post({ maxMiles: -5 })).status).toBe(400);
    expect((await post({ maxMiles: 501 })).status).toBe(400);
    expect((await post({ region: 'Atlantis' })).status).toBe(400);
    expect((await post({ breweryType: 'Brewery' })).status).toBe(400);
    expect((await post({ unexpected: true })).status).toBe(400);
  });

  it('trims internal verification metadata from returned breweries', async () => {
    const res = await post({ limit: 1 });
    const json = await res.json();
    const brewery = json.recommendations[0]?.brewery;

    expect(brewery).toBeDefined();
    expect(brewery.verification).toBeUndefined();
    expect(brewery.verificationSource).toBeUndefined();
    expect(brewery.sourceInfo).toBeUndefined();
    expect(brewery.verificationStatus).toBeDefined();
    expect(brewery.lastVerified).toBeDefined();
  });

  it('rate limits repeated requests with 429 and Retry-After', async () => {
    let lastResponse: Response | undefined;

    for (let i = 0; i <= RATE_LIMITS.publicPost.limit; i += 1) {
      lastResponse = await post({ limit: 1 });
    }

    expect(lastResponse?.status).toBe(429);
    expect(lastResponse?.headers.get('Retry-After')).toBeTruthy();
    expect(lastResponse?.headers.get('Cache-Control')).toBe('no-store');

    const json = await lastResponse!.json();
    expect(json.error).toContain('Too many requests');
  });
});
