import { afterEach, describe, it, expect, vi } from 'vitest';
import nextConfig from '../next.config';
import {
  buildContentSecurityPolicy,
  buildSecurityHeaders,
} from '../lib/security/headers';

afterEach(() => {
  vi.unstubAllEnvs();
});

function parseCsp(policy: string): Record<string, string[]> {
  return Object.fromEntries(
    policy
      .split(';')
      .map((directive) => directive.trim())
      .filter(Boolean)
      .map((directive) => {
        const [name, ...sources] = directive.split(/\s+/);
        return [name, sources];
      })
  );
}

describe('HTTP security headers', () => {
  it('disables the X-Powered-By header', () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it('applies the hardening headers to every route', async () => {
    const rules = await nextConfig.headers!();
    const globalRule = rules.find((rule) => rule.source === '/:path*');

    expect(globalRule).toBeDefined();

    const headers = Object.fromEntries(
      globalRule!.headers.map((header) => [header.key, header.value])
    );

    expect(headers['Content-Security-Policy']).toBeDefined();
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['Permissions-Policy']).toContain('geolocation=(self)');
    expect(headers['Strict-Transport-Security']).toMatch(/max-age=\d+/);
    expect(headers['Strict-Transport-Security']).toContain('includeSubDomains');
  });

  it('allows MapLibre workers/blob and the configured tile provider in the CSP', () => {
    const directives = parseCsp(buildContentSecurityPolicy({ isProduction: true }));

    expect(directives['worker-src']).toContain("'self'");
    expect(directives['worker-src']).toContain('blob:');
    expect(directives['child-src']).toContain('blob:');
    expect(directives['img-src']).toContain('blob:');
    expect(directives['img-src']).toContain('https://tiles.stadiamaps.com');
    expect(directives['connect-src']).toContain('https://tiles.stadiamaps.com');
    expect(directives['frame-ancestors']).toEqual(["'none'"]);
    expect(directives['object-src']).toEqual(["'none'"]);
  });

  it('allows the origin of a custom tile provider in the CSP', () => {
    vi.stubEnv('NEXT_PUBLIC_MAP_TILE_URL', 'https://tiles.example.com/{z}/{x}/{y}.png');

    const directives = parseCsp(buildContentSecurityPolicy({ isProduction: true }));

    expect(directives['img-src']).toContain('https://tiles.example.com');
    expect(directives['connect-src']).toContain('https://tiles.example.com');
  });

  it('allows error monitoring origins without any third-party analytics origin', () => {
    const directives = parseCsp(buildContentSecurityPolicy({ isProduction: true }));

    expect(directives['connect-src']).toContain('https://*.ingest.sentry.io');
    expect(directives['connect-src']).toContain('https://*.ingest.us.sentry.io');
  });

  it('keeps the CSP closed to analytics origins until an event endpoint is configured', () => {
    const directives = parseCsp(buildContentSecurityPolicy({ isProduction: true }));

    expect(directives['script-src']).not.toContain('https://cloud.umami.is');
    expect(directives['connect-src']).not.toContain('https://cloud.umami.is');
  });

  it('opens the CSP for the Umami script only when a website ID is set', () => {
    vi.stubEnv('NEXT_PUBLIC_UMAMI_WEBSITE_ID', 'abc-123');

    const directives = parseCsp(buildContentSecurityPolicy({ isProduction: true }));

    expect(directives['script-src']).toContain('https://cloud.umami.is');
    expect(directives['connect-src']).toContain('https://cloud.umami.is');
  });

  it('follows a self-hosted Umami script origin', () => {
    vi.stubEnv('NEXT_PUBLIC_UMAMI_WEBSITE_ID', 'abc-123');
    vi.stubEnv('NEXT_PUBLIC_UMAMI_SCRIPT_URL', 'https://stats.example.com/script.js');

    const directives = parseCsp(buildContentSecurityPolicy({ isProduction: true }));

    expect(directives['script-src']).toContain('https://stats.example.com');
    expect(directives['script-src']).not.toContain('https://cloud.umami.is');
  });

  it('keeps unsafe-eval out of non-studio routes in production', () => {
    const directives = parseCsp(buildContentSecurityPolicy({ isProduction: true }));

    expect(directives['script-src']).not.toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy({ isProduction: true })).toContain(
      'upgrade-insecure-requests'
    );
  });

  it('allows the Sanity Studio to load its scripts, styles and APIs', async () => {
    const rules = await nextConfig.headers!();
    const globalIndex = rules.findIndex((rule) => rule.source === '/:path*');
    const studioIndex = rules.findIndex((rule) => rule.source === '/studio/:path*');

    expect(studioIndex).toBeGreaterThan(globalIndex);

    const studioRule = rules[studioIndex];
    const csp = studioRule.headers.find(
      (header) => header.key === 'Content-Security-Policy'
    )!.value;
    const directives = parseCsp(csp);

    expect(directives['script-src']).toContain("'unsafe-eval'");
    expect(directives['script-src']).toContain('https://cdn.sanity.io');
    expect(directives['connect-src']).toContain('https://*.api.sanity.io');
    expect(directives['connect-src']).toContain('wss://*.api.sanity.io');
    expect(directives['img-src']).toContain('https://cdn.sanity.io');
    expect(directives['font-src']).toContain('https://studio-static.sanity.io');
    expect(directives['worker-src']).toContain('blob:');
  });

  it('does not include development-only eval/websocket allowances in production headers', () => {
    const headers = buildSecurityHeaders({ isProduction: true });
    const csp = headers.find((header) => header.key === 'Content-Security-Policy')!.value;

    expect(csp).not.toContain('ws:');
    expect(csp).not.toContain("'unsafe-eval'");
  });
});
