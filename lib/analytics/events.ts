export interface PageviewRecord {
  path: string;
  referrerHost?: string;
  visitorHash: string;
  timestamp: string;
}

/** Aggregated counters for one UTC day, keyed by encoded path or host. */
export interface AnalyticsDay {
  date: string;
  pageviews: Record<string, number>;
  visitors: Record<string, true>;
  referrers: Record<string, number>;
}

export interface AnalyticsSummary {
  days: number;
  pageviews: number;
  visitors: number;
  topPaths: Array<{ path: string; pageviews: number }>;
  topReferrers: Array<{ host: string; pageviews: number }>;
}

const EXCLUDED_PREFIXES = ['/api/', '/studio', '/_next/', '/admin/'];
const MAX_PATH_LENGTH = 200;
const BOT_PATTERN =
  /bot|crawler|spider|crawl|slurp|bingpreview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python-requests|go-http-client|axios|facebookexternalhit|embedly|quora link preview|whatsapp|slackbot|discordbot|telegrambot/i;

export function toUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Keeps the page path only: no query string, no hash, no duplicates. */
export function normalizePath(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;

  let candidate = raw.trim();
  if (!candidate) return null;

  candidate = candidate.split('#')[0].split('?')[0];

  if (/^https?:\/\//i.test(candidate)) {
    try {
      candidate = new URL(candidate).pathname;
    } catch {
      return null;
    }
  }

  if (!candidate.startsWith('/')) return null;
  if (candidate.length > MAX_PATH_LENGTH) return null;
  if (/[\u0000-\u001f<>"\\]/.test(candidate)) return null;

  const collapsed = candidate.replace(/\/{2,}/g, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/$/, '') : '/';
}

export function isTrackablePath(path: string): boolean {
  return !EXCLUDED_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent) return true;
  return BOT_PATTERN.test(userAgent);
}

export function normalizeReferrerHost(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim() || raw === 'null') return undefined;

  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
    return url.hostname.toLowerCase().slice(0, 120);
  } catch {
    return undefined;
  }
}

/**
 * Sanity `inc`/`setIfMissing` treat dots as path separators, so paths and hosts
 * are stored under opaque keys and decoded when read.
 */
export function encodeKey(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64url');
}

export function decodeKey(key: string): string {
  try {
    return Buffer.from(key, 'base64url').toString('utf8');
  } catch {
    return key;
  }
}

export function emptyDay(date: string): AnalyticsDay {
  return { date, pageviews: {}, visitors: {}, referrers: {} };
}

export function summarizeDays(days: AnalyticsDay[]): AnalyticsSummary {
  const pageviews: Record<string, number> = {};
  const visitors = new Set<string>();
  const referrers: Record<string, number> = {};
  let totalPageviews = 0;

  for (const day of days) {
    for (const [key, count] of Object.entries(day.pageviews ?? {})) {
      const path = decodeKey(key);
      pageviews[path] = (pageviews[path] ?? 0) + count;
      totalPageviews += count;
    }
    for (const hash of Object.keys(day.visitors ?? {})) {
      visitors.add(`${day.date}:${hash}`);
    }
    for (const [key, count] of Object.entries(day.referrers ?? {})) {
      const host = decodeKey(key);
      referrers[host] = (referrers[host] ?? 0) + count;
    }
  }

  return {
    days: days.length,
    pageviews: totalPageviews,
    visitors: visitors.size,
    topPaths: Object.entries(pageviews)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([path, count]) => ({ path, pageviews: count })),
    topReferrers: Object.entries(referrers)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([host, count]) => ({ host, pageviews: count })),
  };
}
