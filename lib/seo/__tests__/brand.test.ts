/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const originalEnv = process.env;

function collectJsonLdScripts(node: any): string[] {
  if (!node || typeof node !== 'object') {
    return [];
  }

  if (Array.isArray(node)) {
    return node.flatMap(collectJsonLdScripts);
  }

  const html = node.props?.dangerouslySetInnerHTML?.__html;
  if (node.type === 'script' && typeof html === 'string') {
    return [html];
  }

  return collectJsonLdScripts(node.props?.children);
}

describe('Site URL configuration (lib/seo/brand.ts)', () => {
  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
    delete process.env.NEXT_PUBLIC_SITE_URL;
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.resetModules();
  });

  it('defaults to the production domain when NEXT_PUBLIC_SITE_URL is unset', async () => {
    const { DEFAULT_SITE_URL, SITE_HOST, SITE_URL } = await import('@/lib/seo/brand');

    expect(SITE_URL).toBe(DEFAULT_SITE_URL);
    expect(SITE_URL).toBe('https://marylandbeeratlas.com');
    expect(SITE_HOST).toBe('marylandbeeratlas.com');
  });

  it('uses NEXT_PUBLIC_SITE_URL when provided', async () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://staging.marylandbeeratlas.com';

    const { LOGO_URL, OG_IMAGE_URL, SITE_HOST, SITE_URL } = await import(
      '@/lib/seo/brand'
    );

    expect(SITE_URL).toBe('https://staging.marylandbeeratlas.com');
    expect(SITE_HOST).toBe('staging.marylandbeeratlas.com');
    expect(OG_IMAGE_URL).toBe('https://staging.marylandbeeratlas.com/images/og-default.png');
    expect(LOGO_URL).toBe('https://staging.marylandbeeratlas.com/icons/icon-512.png');
  });

  it('normalizes trailing slashes and missing protocols', async () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'staging.example.com/';

    const { SITE_URL } = await import('@/lib/seo/brand');

    expect(SITE_URL).toBe('https://staging.example.com');
  });

  it('falls back to the default for invalid values', async () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'not a valid url';

    const { DEFAULT_SITE_URL, SITE_URL } = await import('@/lib/seo/brand');

    expect(SITE_URL).toBe(DEFAULT_SITE_URL);
  });

  it('builds absolute URLs from site-relative paths', async () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://staging.example.com/';

    const { absoluteUrl } = await import('@/lib/seo/brand');

    expect(absoluteUrl()).toBe('https://staging.example.com');
    expect(absoluteUrl('/breweries')).toBe('https://staging.example.com/breweries');
    expect(absoluteUrl('breweries')).toBe('https://staging.example.com/breweries');
    expect(absoluteUrl('https://other.example.com/path')).toBe(
      'https://other.example.com/path'
    );
  });
});

describe('Configured site URL propagation', () => {
  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
    process.env.NEXT_PUBLIC_SITE_URL = 'https://staging.example.com';
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.resetModules();
  });

  it('updates sitemap, robots, and the default OG image', async () => {
    const { default: sitemap } = await import('@/app/sitemap');
    const { default: robots } = await import('@/app/robots');
    const { DEFAULT_OG_IMAGE } = await import('@/lib/utils/og-image');

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toContain('https://staging.example.com');
    expect(urls).toContain('https://staging.example.com/breweries');
    expect(urls).toContain('https://staging.example.com/about');
    expect(robots().sitemap).toBe('https://staging.example.com/sitemap.xml');
    expect(DEFAULT_OG_IMAGE).toBe('https://staging.example.com/images/og-default.png');
  });

  it('updates canonical, Open Graph, and JSON-LD URLs', async () => {
    const { default: Home } = await import('@/app/(site)/page');
    const { generateMetadata } = await import('@/app/(site)/breweries/[slug]/page');

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: 'flying-dog-brewery' }),
    });

    expect((metadata.openGraph as { url?: string })?.url).toBe(
      'https://staging.example.com/breweries/flying-dog-brewery'
    );

    const homeElement = await Home();
    const schemas = collectJsonLdScripts(homeElement).map(
      (json) => JSON.parse(json) as { url?: string; potentialAction?: { target?: string } }
    );

    expect(schemas.some((schema) => schema.url === 'https://staging.example.com')).toBe(
      true
    );
    expect(
      schemas.some(
        (schema) =>
          schema.potentialAction?.target ===
          'https://staging.example.com/breweries?search={search_term_string}'
      )
    ).toBe(true);
  });
});
