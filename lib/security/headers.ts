import { getMapTileConfig } from '../utils/map-tiles';

export interface SecurityHeader {
  key: string;
  value: string;
}

interface CspOptions {
  isProduction?: boolean;
  /** The Studio bundle relies on eval for schema tooling, so only relax it on /studio. */
  allowEval?: boolean;
}

const SANITY_SCRIPT_SOURCES = [
  'https://cdn.sanity.io',
  'https://*.sanity-cdn.com',
  'https://core.sanity-cdn.com',
];

const SANITY_CONNECT_SOURCES = [
  'https://*.api.sanity.io',
  'https://*.apicdn.sanity.io',
  'https://cdn.sanity.io',
  'https://*.sanity.io',
  'https://*.sanity-cdn.com',
  'wss://*.api.sanity.io',
];

const SANITY_IMAGE_SOURCES = [
  'https://cdn.sanity.io',
  'https://*.sanity.io',
  'https://*.sanity-cdn.com',
];

function getOrigin(value: string | undefined): string | undefined {
  if (!value) return undefined;

  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

/** Umami sends events to the origin that served the tracker unless `data-host-url` overrides it. */
function getAnalyticsOrigin(): string {
  return getOrigin(process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL) ?? 'https://cloud.umami.is';
}

const SENTRY_CONNECT_SOURCES = [
  'https://*.ingest.sentry.io',
  'https://*.ingest.us.sentry.io',
  getOrigin(process.env.NEXT_PUBLIC_SENTRY_DSN),
  getOrigin(process.env.SENTRY_DSN),
].filter((origin): origin is string => Boolean(origin));

export function buildContentSecurityPolicy({
  isProduction = false,
  allowEval = false,
}: CspOptions = {}): string {
  const analyticsOrigin = getAnalyticsOrigin();
  const scriptSources = [
    "'self'",
    "'unsafe-inline'",
    analyticsOrigin,
    ...SANITY_SCRIPT_SOURCES,
  ];
  if (allowEval || !isProduction) scriptSources.push("'unsafe-eval'");

  const mapTileOrigin = getOrigin(getMapTileConfig().tileUrl);
  const mapTileSources = mapTileOrigin ? [mapTileOrigin] : [];

  const connectSources = [
    "'self'",
    analyticsOrigin,
    ...SENTRY_CONNECT_SOURCES,
    ...SANITY_CONNECT_SOURCES,
    ...mapTileSources,
  ];
  if (!isProduction) connectSources.push('ws:', 'wss:');

  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': scriptSources,
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': [
      "'self'",
      'data:',
      'blob:',
      'https://images.unsplash.com',
      ...mapTileSources,
      ...SANITY_IMAGE_SOURCES,
    ],
    'font-src': [
      "'self'",
      'data:',
      'https://cdn.sanity.io',
      'https://studio-static.sanity.io',
    ],
    'connect-src': connectSources,
    'media-src': ["'self'", 'https://cdn.sanity.io'],
    'worker-src': ["'self'", 'blob:'],
    'child-src': ["'self'", 'blob:'],
    'frame-src': ["'self'", 'https://*.sanity.io'],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  };

  const policy = Object.entries(directives).map(
    ([directive, sources]) => `${directive} ${sources.join(' ')}`
  );

  if (isProduction) policy.push('upgrade-insecure-requests');

  return policy.join('; ');
}

export function buildSecurityHeaders({ isProduction = false }: CspOptions = {}): SecurityHeader[] {
  return [
    {
      key: 'Content-Security-Policy',
      value: buildContentSecurityPolicy({ isProduction }),
    },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
      key: 'Permissions-Policy',
      value: 'geolocation=(self), camera=(), microphone=(), payment=(), usb=()',
    },
    {
      key: 'Strict-Transport-Security',
      value: 'max-age=63072000; includeSubDomains; preload',
    },
  ];
}
