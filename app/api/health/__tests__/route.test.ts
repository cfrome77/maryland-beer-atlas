import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { mockCaptureException } = vi.hoisted(() => ({
  mockCaptureException: vi.fn(),
}));

vi.mock('@/lib/monitoring/error', () => ({
  captureException: mockCaptureException,
}));

import { GET } from '../route';
import { sanityClient } from '@/lib/sanity/client';
import { resetSanityHealthState } from '@/lib/sanity/health';

const originalEnv = { ...process.env };

function setNodeEnv(value: string) {
  (process.env as Record<string, string | undefined>).NODE_ENV = value;
}

describe('GET /api/health', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
    delete process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
    delete process.env.ALLOW_PRODUCTION_MOCK_DATA;
    setNodeEnv('development');
    process.env.USE_MOCK_DATA = 'true';
    resetSanityHealthState();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.env = originalEnv;
  });

  it('reports degraded with record counts when mock data is explicitly enabled', async () => {
    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(res.headers.get('X-Health-Status')).toBe('degraded');
    expect(json.status).toBe('degraded');
    expect(json.config.mockData).toBe(true);
    expect(json.degradedReasons.join(' ')).toMatch(/mock data/i);
    expect(json.records.breweries).toBeGreaterThan(0);
    expect(json.records.trails).toBeGreaterThan(0);
    expect(json.records.guides).toBeGreaterThan(0);
    expect(['memory', 'shared']).toContain(json.rateLimitBackend);
  });

  it('rejects mock data in production unless the escape hatch is set', async () => {
    setNodeEnv('production');
    process.env.USE_MOCK_DATA = 'true';

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(503);
    expect(json.status).toBe('unhealthy');
    expect(json.error).toMatch(/ALLOW_PRODUCTION_MOCK_DATA/);
  });

  it('reports degraded when production mock data is explicitly allowed', async () => {
    setNodeEnv('production');
    process.env.USE_MOCK_DATA = 'true';
    process.env.ALLOW_PRODUCTION_MOCK_DATA = 'true';

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.status).toBe('degraded');
    expect(json.config.production).toBe(true);
    expect(json.config.mockData).toBe(true);
  });

  it('reports unhealthy in production when Sanity is unconfigured', async () => {
    setNodeEnv('production');
    process.env.USE_MOCK_DATA = 'false';

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(503);
    expect(json.status).toBe('unhealthy');
    expect(json.config.production).toBe(true);
    expect(json.config.sanityConfigured).toBe(false);
    expect(json.records).toEqual({ breweries: 0, trails: 0, guides: 0 });
    expect(json.error).toMatch(/NEXT_PUBLIC_SANITY_PROJECT_ID/);
  });

  it('reports unhealthy when the configured Sanity backend fails', async () => {
    setNodeEnv('production');
    process.env.USE_MOCK_DATA = 'false';
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'test-sanity-project';
    vi.spyOn(sanityClient, 'fetch').mockRejectedValue(new Error('Sanity outage'));

    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(503);
    expect(json.status).toBe('unhealthy');
    expect(json.config.sanityConfigured).toBe(true);
    expect(json.error).toMatch(/Sanity fetch failed/);
    expect(mockCaptureException).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ route: '/api/health' })
    );
  });
});
