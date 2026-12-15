export const DEFAULT_SITE_URL = 'https://marylandbeeratlas.com';

function normalizeSiteUrl(value?: string): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    return DEFAULT_SITE_URL;
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    return new URL(withProtocol).origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/**
 * Canonical public site URL, configured via NEXT_PUBLIC_SITE_URL.
 */
export function getSiteUrl(): string {
  return normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
}

/**
 * Single source of truth for the site's canonical origin. Changing
 * NEXT_PUBLIC_SITE_URL updates canonicals, sitemap, robots, Open Graph,
 * and JSON-LD across the app.
 */
export const SITE_URL = getSiteUrl();
export const SITE_HOST = new URL(SITE_URL).host;

export function absoluteUrl(path = ''): string {
  if (!path) {
    return SITE_URL;
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export const SITE_NAME = 'Maryland Beer Atlas';
export const SITE_DESCRIPTION =
  'Discover Maryland craft breweries, curated beer trails, interactive maps, and expert travel guides.';

export const OG_IMAGE_PATH = '/images/og-default.png';
export const OG_IMAGE_URL = `${SITE_URL}${OG_IMAGE_PATH}`;

export const LOGO_PATH = '/icons/icon-512.png';
export const LOGO_URL = `${SITE_URL}${LOGO_PATH}`;

export const THEME_COLOR = '#065f46';
export const BACKGROUND_COLOR = '#09090b';
