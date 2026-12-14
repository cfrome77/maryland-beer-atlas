'use client';

import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import {
  getAnalyticsConsentServerSnapshot,
  getAnalyticsConsentSnapshot,
  getAnalyticsDomain,
  getAnalyticsScriptUrl,
  setAnalyticsConsent,
  shouldLoadAnalytics,
  subscribeToAnalyticsConsent,
} from '@/lib/analytics/consent';

declare global {
  interface Window {
    plausible?: (event: string) => void;
  }
}

const subscribeToHydration = () => () => {};

export function PrivacyAnalytics() {
  const domain = getAnalyticsDomain();
  const scriptUrl = getAnalyticsScriptUrl();
  const pathname = usePathname();
  const lastPathname = useRef<string | null>(null);
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false
  );
  const consent = useSyncExternalStore(
    subscribeToAnalyticsConsent,
    getAnalyticsConsentSnapshot,
    getAnalyticsConsentServerSnapshot
  );

  useEffect(() => {
    if (!shouldLoadAnalytics(domain, consent)) return;

    // Plausible tracks the initial load itself; only report App Router navigations.
    if (lastPathname.current === null) {
      lastPathname.current = pathname;
      return;
    }

    if (lastPathname.current !== pathname) {
      lastPathname.current = pathname;
      window.plausible?.('pageview');
    }
  }, [consent, domain, pathname]);

  const decide = (nextConsent: 'granted' | 'denied') => {
    setAnalyticsConsent(nextConsent);
  };

  if (!domain || !isHydrated) {
    return null;
  }

  return (
    <>
      {consent === 'granted' && (
        <Script
          src={scriptUrl}
          data-domain={domain}
          strategy="afterInteractive"
          defer
        />
      )}

      {consent === null && (
        <div
          role="dialog"
          aria-live="polite"
          aria-label="Analytics consent"
          className="fixed bottom-4 left-4 right-4 z-[60] mx-auto max-w-3xl rounded-2xl border border-emerald-900/20 bg-white/98 p-4 shadow-2xl backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/98 sm:bottom-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              We use privacy-friendly, cookie-free analytics to understand how the atlas is used.
              No personal data is collected.{' '}
              <Link
                href="/privacy"
                className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-700 dark:text-amber-400 dark:hover:text-amber-300"
              >
                Privacy Policy
              </Link>
            </p>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => decide('denied')}
                className="cursor-pointer rounded-xl border border-zinc-300 px-4 py-2 text-sm font-bold text-zinc-700 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-amber-500 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={() => decide('granted')}
                className="cursor-pointer rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-600 focus-visible:outline-2 focus-visible:outline-amber-500"
              >
                Accept analytics
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
