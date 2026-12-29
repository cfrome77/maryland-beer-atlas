'use client';

import { Analytics } from '@vercel/analytics/next';

/**
 * Vercel Web Analytics is cookieless, so there is nothing to consent to.
 * `enabled` is decided on the server from `VERCEL`, which keeps the script out
 * of local development and tests where `/_vercel/insights` does not exist.
 */
export function SiteAnalytics({ enabled }: { enabled: boolean }) {
  return enabled ? <Analytics /> : null;
}
