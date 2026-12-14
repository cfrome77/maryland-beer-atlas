export const ANALYTICS_CONSENT_STORAGE_KEY = 'mba-analytics-consent';

export type AnalyticsConsent = 'granted' | 'denied';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const consentListeners = new Set<() => void>();

export function readAnalyticsConsent(storage?: StorageLike | null): AnalyticsConsent | null {
  if (!storage) return null;

  try {
    const value = storage.getItem(ANALYTICS_CONSENT_STORAGE_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

export function writeAnalyticsConsent(storage: StorageLike | null | undefined, consent: AnalyticsConsent): void {
  if (!storage) return;

  try {
    storage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, consent);
  } catch {
    // Storage can be unavailable in private browsing or when blocked by the browser.
  }
}

export function shouldLoadAnalytics(
  domain: string | undefined,
  consent: AnalyticsConsent | null
): boolean {
  return Boolean(domain && consent === 'granted');
}

export function subscribeToAnalyticsConsent(listener: () => void): () => void {
  consentListeners.add(listener);
  return () => {
    consentListeners.delete(listener);
  };
}

export function getAnalyticsConsentSnapshot(): AnalyticsConsent | null {
  return typeof window === 'undefined' ? null : readAnalyticsConsent(window.localStorage);
}

export function getAnalyticsConsentServerSnapshot(): AnalyticsConsent | null {
  return null;
}

export function setAnalyticsConsent(consent: AnalyticsConsent): void {
  if (typeof window === 'undefined') return;

  writeAnalyticsConsent(window.localStorage, consent);
  consentListeners.forEach((listener) => listener());
}

export function getAnalyticsDomain(): string | undefined {
  return process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN?.trim() || undefined;
}

export function getAnalyticsScriptUrl(): string {
  return (
    process.env.NEXT_PUBLIC_ANALYTICS_SCRIPT_URL?.trim() ||
    'https://plausible.io/js/script.js'
  );
}
