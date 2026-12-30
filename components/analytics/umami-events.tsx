'use client';

import { useEffect } from 'react';
import Script from 'next/script';
import { outboundHost } from '@/lib/analytics/outbound';
import { trackEvent } from '@/lib/analytics/umami';

export const UMAMI_CLOUD_SCRIPT_URL = 'https://cloud.umami.is/script.js';

export function umamiScript(websiteId?: string, scriptUrl?: string) {
  const id = websiteId?.trim();
  if (!id) return null;

  return { src: scriptUrl?.trim() || UMAMI_CLOUD_SCRIPT_URL, websiteId: id };
}

/**
 * Events only: `data-auto-track="false"` stops Umami counting pageviews, which
 * Vercel Web Analytics already does. Unset the website ID and this renders
 * nothing, so local development and tests never load the script.
 */
export function UmamiEvents({ websiteId, scriptUrl }: { websiteId?: string; scriptUrl?: string }) {
  const config = umamiScript(websiteId, scriptUrl);
  const src = config?.src;
  const id = config?.websiteId;

  useEffect(() => {
    if (!src || !id) return;

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest('a[href]');
      if (!anchor) return;

      const host = outboundHost(anchor.getAttribute('href') ?? '', window.location.origin);
      if (!host) return;

      trackEvent('outbound', { host, from: window.location.pathname });
    };

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [src, id]);

  if (!src || !id) return null;

  return (
    <Script src={src} data-website-id={id} data-auto-track="false" strategy="afterInteractive" />
  );
}
