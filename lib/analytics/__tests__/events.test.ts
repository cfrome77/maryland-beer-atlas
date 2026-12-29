import { describe, expect, it } from 'vitest';
import {
  decodeKey,
  encodeKey,
  isBotUserAgent,
  isTrackablePath,
  normalizePath,
  normalizeReferrerHost,
  summarizeDays,
  type AnalyticsDay,
} from '../events';

describe('analytics events', () => {
  it('keeps only the normalized page path', () => {
    expect(normalizePath('/breweries?county=Howard')).toBe('/breweries');
    expect(normalizePath('/breweries/#results')).toBe('/breweries');
    expect(normalizePath('https://marylandbeeratlas.com/trails/ale-trail?utm=1')).toBe(
      '/trails/ale-trail'
    );
    expect(normalizePath('//breweries//')).toBe('/breweries');
    expect(normalizePath('/')).toBe('/');
    expect(normalizePath('breweries')).toBeNull();
    expect(normalizePath(42)).toBeNull();
    expect(normalizePath(`/${'a'.repeat(300)}`)).toBeNull();
  });

  it('excludes routes that are not visitor pages', () => {
    expect(isTrackablePath('/breweries')).toBe(true);
    expect(isTrackablePath('/api/reports')).toBe(false);
    expect(isTrackablePath('/studio')).toBe(false);
    expect(isTrackablePath('/admin/analytics')).toBe(false);
    expect(isTrackablePath('/_next/static/chunk.js')).toBe(false);
  });

  it('treats missing and automated user agents as bots', () => {
    expect(isBotUserAgent(null)).toBe(true);
    expect(isBotUserAgent('Googlebot/2.1')).toBe(true);
    expect(isBotUserAgent('Mozilla/5.0 (compatible; UptimeRobot)')).toBe(true);
    expect(isBotUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe(false);
  });

  it('stores referrer hostnames only', () => {
    expect(normalizeReferrerHost('https://www.google.com/search?q=x')).toBe('www.google.com');
    expect(normalizeReferrerHost('')).toBeUndefined();
    expect(normalizeReferrerHost('null')).toBeUndefined();
    expect(normalizeReferrerHost('javascript:alert(1)')).toBeUndefined();
  });

  it('round-trips encoded keys', () => {
    expect(decodeKey(encodeKey('/breweries/foo'))).toBe('/breweries/foo');
    expect(encodeKey('/breweries/foo')).not.toContain('.');
  });

  it('aggregates daily counters with per-day visitor uniqueness', () => {
    const days: AnalyticsDay[] = [
      {
        date: '2026-12-01',
        pageviews: { [encodeKey('/breweries')]: 3 },
        visitors: { aaa: true, bbb: true },
        referrers: { [encodeKey('google.com')]: 2 },
      },
      {
        date: '2026-12-02',
        pageviews: { [encodeKey('/breweries')]: 2, [encodeKey('/trails')]: 1 },
        visitors: { aaa: true },
        referrers: {},
      },
    ];

    const summary = summarizeDays(days);

    expect(summary.pageviews).toBe(6);
    expect(summary.visitors).toBe(3);
    expect(summary.topPaths[0]).toEqual({ path: '/breweries', pageviews: 5 });
    expect(summary.topReferrers[0]).toEqual({ host: 'google.com', pageviews: 2 });
  });
});
