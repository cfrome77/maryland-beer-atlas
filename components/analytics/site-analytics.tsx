'use client';

import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

/**
 * Vercel's cookieless telemetry: pageviews plus real-user Core Web Vitals.
 * Neither sets a cookie, so there is nothing to consent to. `enabled` is
 * decided on the server from `VERCEL`, which keeps both scripts out of local
 * development and tests where `/_vercel/*` routes do not exist.
 */
export function SiteAnalytics({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;

  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
