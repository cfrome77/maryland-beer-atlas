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
    expect(shouldLoadAnalytics('marylandbeeratlas.com', 'granted')).toBe(true);
    expect(shouldLoadAnalytics('marylandbeeratlas.com', 'denied')).toBe(false);
    expect(shouldLoadAnalytics('marylandbeeratlas.com', null)).toBe(false);
    expect(shouldLoadAnalytics(undefined, 'granted')).toBe(false);
  });
});
