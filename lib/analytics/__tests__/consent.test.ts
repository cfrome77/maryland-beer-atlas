import { describe, expect, it } from 'vitest';
import {
  ANALYTICS_CONSENT_STORAGE_KEY,
  readAnalyticsConsent,
  shouldLoadAnalytics,
  writeAnalyticsConsent,
} from '../consent';

function createStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    values,
  };
}

describe('analytics consent', () => {
  it('returns null when no consent decision has been stored', () => {
    expect(readAnalyticsConsent(createStorage())).toBeNull();
  });

  it('reads a stored grant or denial', () => {
    expect(
      readAnalyticsConsent(createStorage({ [ANALYTICS_CONSENT_STORAGE_KEY]: 'granted' }))
    ).toBe('granted');
    expect(
      readAnalyticsConsent(createStorage({ [ANALYTICS_CONSENT_STORAGE_KEY]: 'denied' }))
    ).toBe('denied');
  });

  it('ignores malformed consent values', () => {
    expect(
      readAnalyticsConsent(createStorage({ [ANALYTICS_CONSENT_STORAGE_KEY]: 'maybe' }))
    ).toBeNull();
  });

  it('persists consent decisions', () => {
    const storage = createStorage();
    writeAnalyticsConsent(storage, 'granted');
    expect(storage.values.get(ANALYTICS_CONSENT_STORAGE_KEY)).toBe('granted');
  });

  it('only loads analytics when a domain is configured and consent is granted', () => {
    expect(shouldLoadAnalytics('5c9b0e5c-1f4b-4a2e-9c3d-6f1a2b3c4d5e', 'granted')).toBe(true);
    expect(shouldLoadAnalytics('5c9b0e5c-1f4b-4a2e-9c3d-6f1a2b3c4d5e', 'denied')).toBe(false);
    expect(shouldLoadAnalytics('5c9b0e5c-1f4b-4a2e-9c3d-6f1a2b3c4d5e', null)).toBe(false);
    expect(shouldLoadAnalytics(undefined, 'granted')).toBe(false);
  });
});
