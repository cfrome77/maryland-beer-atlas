/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SanityBreweryRepository } from '../brewery';
import { SanityTrailRepository } from '../trail';
import { SanityGuideRepository } from '../guide';
import { SanityUnavailableError } from '../errors';
import { sanityClient } from '../../../sanity/client';
import { getLastSuccessfulFetchAt, resetSanityHealthState } from '../../../sanity/health';

const originalEnv = { ...process.env };

function setNodeEnv(value: string) {
  (process.env as Record<string, string | undefined>).NODE_ENV = value;
}

describe('Sanity repositories production-vs-development fallback behavior', () => {
  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
    setNodeEnv('development');
    process.env.USE_MOCK_DATA = 'false';
    resetSanityHealthState();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.env = originalEnv;
  });

  it('falls back to mock data outside production when Sanity is unconfigured', async () => {
    const breweries = await new SanityBreweryRepository().getAll();
    const trails = await new SanityTrailRepository().getAll();
    const guides = await new SanityGuideRepository().getAll();

    expect(breweries.length).toBeGreaterThan(0);
    expect(trails.length).toBeGreaterThan(0);
    expect(guides.length).toBeGreaterThan(0);
  });

  it('rethrows instead of serving mock breweries in production when Sanity is unconfigured', async () => {
    setNodeEnv('production');

    await expect(new SanityBreweryRepository().getAll()).rejects.toBeInstanceOf(SanityUnavailableError);
  });

  it('rethrows instead of serving mock trails and guides in production when Sanity is unconfigured', async () => {
    setNodeEnv('production');

    await expect(new SanityTrailRepository().getAll()).rejects.toBeInstanceOf(SanityUnavailableError);
    await expect(new SanityGuideRepository().getAll()).rejects.toBeInstanceOf(SanityUnavailableError);
  });

  it('rethrows Sanity fetch failures in production instead of serving mock data', async () => {
    setNodeEnv('production');
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'test-sanity-project';
    vi.spyOn(sanityClient, 'fetch').mockRejectedValue(new Error('Sanity Network Timeout'));

    await expect(new SanityBreweryRepository().getAll()).rejects.toBeInstanceOf(SanityUnavailableError);
    await expect(new SanityTrailRepository().getAll()).rejects.toBeInstanceOf(SanityUnavailableError);
    await expect(new SanityGuideRepository().getAll()).rejects.toBeInstanceOf(SanityUnavailableError);
  });

  it('keeps the mock fallback when USE_MOCK_DATA=true even in production', async () => {
    setNodeEnv('production');
    process.env.USE_MOCK_DATA = 'true';

    const breweries = await new SanityBreweryRepository().getAll();
    expect(breweries.length).toBeGreaterThan(0);
  });

  it('records the last successful fetch timestamp', async () => {
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'test-sanity-project';
    vi.spyOn(sanityClient, 'fetch').mockResolvedValue([] as any);

    expect(getLastSuccessfulFetchAt()).toBeNull();
    await new SanityBreweryRepository().getAll();

    expect(getLastSuccessfulFetchAt()).not.toBeNull();
  });
});
