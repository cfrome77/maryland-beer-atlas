import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  assertProductionConfig,
  getSanityConfigStatus,
  getSanityDataset,
  isSanityConfigured,
  shouldAllowMockFallback,
  validateConfig,
} from '../config';

const originalEnv = { ...process.env };

function setNodeEnv(value: string) {
  (process.env as Record<string, string | undefined>).NODE_ENV = value;
}

function resetEnv() {
  process.env = { ...originalEnv };
  delete process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  delete process.env.NEXT_PUBLIC_SANITY_DATASET;
  delete process.env.NEXT_PUBLIC_SANITY_API_VERSION;
  delete process.env.ALLOW_PRODUCTION_MOCK_DATA;
  delete process.env.NEXT_PUBLIC_MAP_TILE_KEY;
  delete process.env.SANITY_API_WRITE_TOKEN;
  delete process.env.SANITY_API_TOKEN;
  setNodeEnv('development');
  process.env.USE_MOCK_DATA = 'false';
}

describe('Runtime configuration validation', () => {
  beforeEach(resetEnv);
  afterEach(() => {
    process.env = originalEnv;
  });

  it('allows an unconfigured Sanity client outside production', () => {
    const result = validateConfig();

    expect(result.valid).toBe(true);
    expect(result.mode).toBe('sanity');
    expect(result.errors).toEqual([]);
  });

  it('rejects an unconfigured Sanity client in production', () => {
    setNodeEnv('production');

    const result = validateConfig();

    expect(result.valid).toBe(false);
    expect(result.errors[0]).toMatch(/NEXT_PUBLIC_SANITY_PROJECT_ID/);
    expect(() => assertProductionConfig()).toThrow(/Invalid production configuration/);
  });

  it('accepts a real Sanity project ID in production', () => {
    setNodeEnv('production');
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'abc123';

    const result = validateConfig();

    expect(result.valid).toBe(true);
    expect(isSanityConfigured()).toBe(true);
    expect(() => assertProductionConfig()).not.toThrow();
  });

  it('rejects placeholder Sanity project IDs in production', () => {
    setNodeEnv('production');
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'placeholder-project-id';

    expect(isSanityConfigured()).toBe(false);
    expect(validateConfig().valid).toBe(false);
  });

  it('rejects mock data in production by default', () => {
    setNodeEnv('production');
    process.env.USE_MOCK_DATA = 'true';

    const result = validateConfig();

    expect(result.valid).toBe(false);
    expect(result.mode).toBe('mock');
    expect(result.errors.join(' ')).toMatch(/ALLOW_PRODUCTION_MOCK_DATA/);
    expect(() => assertProductionConfig()).toThrow(/Invalid production configuration/);
  });

  it('accepts production mock data only with the explicit escape hatch', () => {
    setNodeEnv('production');
    process.env.USE_MOCK_DATA = 'true';
    process.env.ALLOW_PRODUCTION_MOCK_DATA = 'true';

    const result = validateConfig();

    expect(result.valid).toBe(true);
    expect(result.mode).toBe('mock');
    expect(() => assertProductionConfig()).not.toThrow();
  });

  it('warns about missing map tile and report write credentials in production', () => {
    setNodeEnv('production');
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'abc123';

    const result = validateConfig();

    expect(result.valid).toBe(true);
    expect(result.warnings.join(' ')).toMatch(/NEXT_PUBLIC_MAP_TILE_KEY/);
    expect(result.warnings.join(' ')).toMatch(/SANITY_API_WRITE_TOKEN/);
  });

  it('only allows mock fallback outside production or when explicitly enabled', () => {
    expect(shouldAllowMockFallback()).toBe(true);

    setNodeEnv('production');
    expect(shouldAllowMockFallback()).toBe(false);

    process.env.USE_MOCK_DATA = 'true';
    expect(shouldAllowMockFallback()).toBe(true);
  });

  it('never allows mock fallback when audit tooling disables it', () => {
    process.env.DISABLE_MOCK_FALLBACK = 'true';
    expect(shouldAllowMockFallback()).toBe(false);

    process.env.USE_MOCK_DATA = 'true';
    expect(shouldAllowMockFallback()).toBe(false);
  });

  it('reports the effective dataset and config status', () => {
    setNodeEnv('production');
    expect(getSanityDataset()).toBe('production');

    process.env.NEXT_PUBLIC_SANITY_DATASET = 'staging';
    expect(getSanityDataset()).toBe('staging');

    const status = getSanityConfigStatus();
    expect(status.production).toBe(true);
    expect(status.sanityConfigured).toBe(false);
    expect(status.dataset).toBe('staging');
    expect(status.valid).toBe(false);
  });
});
