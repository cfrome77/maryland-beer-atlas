import { describe, expect, it } from 'vitest';
import { checkLaunchEnvironment } from '../readiness';

const productionEnv = {
  NEXT_PUBLIC_SITE_URL: 'https://marylandbeeratlas.com',
  NEXT_PUBLIC_SANITY_PROJECT_ID: 'abc123xy',
  NEXT_PUBLIC_SANITY_DATASET: 'production',
  SANITY_API_WRITE_TOKEN: 'sk-abcdefghijklmnopqrstuvwxyz',
  NEXT_PUBLIC_MAP_TILE_KEY: 'map-key-123',
  SANITY_REVALIDATE_SECRET: 'a-long-revalidation-secret',
  NEXT_PUBLIC_SENTRY_DSN: 'https://key@sentry.io/1',
  NEXT_PUBLIC_ANALYTICS_ENABLED: 'true',
  ANALYTICS_DASHBOARD_PASSWORD: 'secret',
};

describe('checkLaunchEnvironment', () => {
  it('passes a complete production environment', () => {
    const result = checkLaunchEnvironment(productionEnv);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('rejects missing and placeholder credentials', () => {
    const result = checkLaunchEnvironment({
      ...productionEnv,
      NEXT_PUBLIC_SANITY_PROJECT_ID: 'your-project-id',
      SANITY_API_WRITE_TOKEN: '',
      NEXT_PUBLIC_MAP_TILE_KEY: 'short',
    });

    expect(result.errors.map((check) => check.key)).toEqual(
      expect.arrayContaining(['NEXT_PUBLIC_SANITY_PROJECT_ID', 'SANITY_API_WRITE_TOKEN', 'NEXT_PUBLIC_MAP_TILE_KEY'])
    );
  });

  it('requires an https public origin', () => {
    const result = checkLaunchEnvironment({
      ...productionEnv,
      NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    });

    expect(result.errors.some((check) => check.key === 'NEXT_PUBLIC_SITE_URL')).toBe(true);
  });

  it('rejects non-production Sanity datasets', () => {
    const result = checkLaunchEnvironment({ ...productionEnv, NEXT_PUBLIC_SANITY_DATASET: 'staging' });
    expect(result.errors.some((check) => check.key === 'NEXT_PUBLIC_SANITY_DATASET')).toBe(true);
  });

  it('rejects mock data unless the explicit escape hatch is set', () => {
    const rejected = checkLaunchEnvironment({ ...productionEnv, USE_MOCK_DATA: 'true' });
    expect(rejected.errors.some((check) => check.key === 'USE_MOCK_DATA')).toBe(true);

    const allowed = checkLaunchEnvironment({
      ...productionEnv,
      USE_MOCK_DATA: 'true',
      ALLOW_PRODUCTION_MOCK_DATA: 'true',
    });
    expect(allowed.errors).toEqual([]);
    expect(allowed.warnings.some((check) => check.key === 'USE_MOCK_DATA')).toBe(true);
  });

  it('warns when only one shared rate-limit variable is set', () => {
    const result = checkLaunchEnvironment({ ...productionEnv, UPSTASH_REDIS_REST_URL: 'https://example.upstash.io' });
    expect(result.errors).toEqual([]);
    expect(result.warnings.some((check) => check.key === 'UPSTASH_REDIS_REST_URL')).toBe(true);
  });

  it('warns about optional monitoring and revalidation features that are disabled', () => {
    const result = checkLaunchEnvironment({
      ...productionEnv,
      SANITY_REVALIDATE_SECRET: '',
      NEXT_PUBLIC_SENTRY_DSN: '',
      NEXT_PUBLIC_ANALYTICS_ENABLED: '',
    });

    expect(result.warnings.map((check) => check.key)).toEqual(
      expect.arrayContaining(['SANITY_REVALIDATE_SECRET', 'NEXT_PUBLIC_SENTRY_DSN'])
    );
    expect(result.checks.some((check) => check.key === 'NEXT_PUBLIC_ANALYTICS_ENABLED' && check.level === 'info')).toBe(true);
  });

  it('does not warn about the service worker flag because production registers it automatically', () => {
    const result = checkLaunchEnvironment({ ...productionEnv, NEXT_PUBLIC_ENABLE_SERVICE_WORKER: 'false' });
    expect(result.warnings.some((check) => check.key === 'NEXT_PUBLIC_ENABLE_SERVICE_WORKER')).toBe(false);
  });
});
