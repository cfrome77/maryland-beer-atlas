import { timingSafeEqual } from 'node:crypto';

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * `key` exists so the dashboard can be opened from a browser address bar;
 * Basic auth is the quieter option because it keeps the secret out of the URL.
 */
export function isDashboardAuthorized({
  authorization,
  key,
}: {
  authorization?: string | null;
  key?: string | null;
}): boolean {
  const password = process.env.ANALYTICS_DASHBOARD_PASSWORD?.trim();
  if (!password) return false;

  if (key && safeEqual(key, password)) return true;

  if (!authorization?.startsWith('Basic ')) return false;
  const decoded = Buffer.from(authorization.slice('Basic '.length), 'base64').toString('utf8');
  const separator = decoded.indexOf(':');
  if (separator < 0) return false;

  return safeEqual(decoded.slice(separator + 1), password);
}

export function isReportAuthorized(authorization: string | null): boolean {
  const token = process.env.ANALYTICS_REPORT_TOKEN?.trim();
  if (!token || !authorization?.startsWith('Bearer ')) return false;
  return safeEqual(authorization.slice('Bearer '.length), token);
}
