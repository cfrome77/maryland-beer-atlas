import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import robots from '../../robots';
import manifest from '../../manifest';
import { metadata as homeMetadata } from '../page';
import { metadata as studioMetadata } from '@/app/(studio)/studio/[[...tool]]/page';
import * as CategoryPage from '../breweries/category/[slug]/page';
import * as CountyPage from '../breweries/county/[slug]/page';
import { DEFAULT_OG_IMAGE } from '@/lib/utils/og-image';
import {
  BACKGROUND_COLOR,
  LOGO_PATH,
  OG_IMAGE_PATH,
  OG_IMAGE_URL,
  SITE_URL,
  THEME_COLOR,
} from '@/lib/seo/brand';

const publicPath = (urlPath: string) =>
  path.join(process.cwd(), 'public', urlPath.replace(/^\//, ''));

function readPngDimensions(filePath: string) {
  const buffer = fs.readFileSync(filePath);
  expect(buffer.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

describe('SEO crawl controls', () => {
  it('disallows /studio and /api/ in robots.txt', () => {
    const result = robots();
    const rules = result.rules as {
      userAgent: string;
      allow: string;
      disallow: string[];
    };

    expect(rules.userAgent).toBe('*');
    expect(rules.allow).toBe('/');
    expect(rules.disallow).toContain('/api/');
    expect(rules.disallow).toContain('/studio');
  });

  it('marks the Sanity studio route as explicitly non-indexable', () => {
    expect(studioMetadata.robots).toEqual({ index: false, follow: false });
    expect(studioMetadata.referrer).toBe('same-origin');
  });
});

describe('Self-hosted brand assets', () => {
  it('ships a 1200x630 Open Graph image in public/', () => {
    const filePath = publicPath(OG_IMAGE_PATH);
    expect(fs.existsSync(filePath)).toBe(true);
    expect(readPngDimensions(filePath)).toEqual({ width: 1200, height: 630 });
    expect(OG_IMAGE_URL).toBe(`${SITE_URL}${OG_IMAGE_PATH}`);
    expect(DEFAULT_OG_IMAGE).toBe(OG_IMAGE_URL);
    expect(DEFAULT_OG_IMAGE).not.toContain('unsplash.com');
  });

  it('ships a logo/icon asset in public/', () => {
    const filePath = publicPath(LOGO_PATH);
    expect(fs.existsSync(filePath)).toBe(true);
    expect(readPngDimensions(filePath)).toEqual({ width: 512, height: 512 });
  });

  it('uses self-hosted Open Graph and Twitter images on the home page', () => {
    const openGraph = homeMetadata.openGraph as {
      url?: string;
      images?: Array<{ url: string }>;
    };
    const twitter = homeMetadata.twitter as { images?: string[] };

    expect(openGraph.url).toBe(SITE_URL);
    expect(openGraph.images?.[0]?.url).toBe(OG_IMAGE_PATH);
    expect(twitter.images).toEqual([OG_IMAGE_PATH]);
    expect(JSON.stringify(homeMetadata)).not.toContain('images.unsplash.com');
  });

  it('does not hotlink Unsplash assets in home or guide structured data', () => {
    for (const file of ['app/(site)/page.tsx', 'app/(site)/guides/[slug]/page.tsx']) {
      const source = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
      expect(source).not.toContain('images.unsplash.com');
    }
  });
});

describe('Web app manifest', () => {
  it('exposes the expected app metadata and theme color', () => {
    const result = manifest();

    expect(result.name).toContain('Maryland Beer Atlas');
    expect(result.short_name).toBe('Maryland Beer Atlas');
    expect(result.start_url).toBe('/');
    expect(result.display).toBe('standalone');
    expect(result.theme_color).toBe(THEME_COLOR);
    expect(result.background_color).toBe(BACKGROUND_COLOR);
  });

  it('serves valid 192, 512, maskable, and apple-touch icons', () => {
    const result = manifest();
    const icons = result.icons ?? [];

    const expectedIcons = [
      { src: '/icons/icon-192.png', sizes: '192x192', width: 192, height: 192 },
      { src: '/icons/icon-512.png', sizes: '512x512', width: 512, height: 512 },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        width: 512,
        height: 512,
      },
      {
        src: '/icons/apple-touch-icon.png',
        sizes: '180x180',
        width: 180,
        height: 180,
      },
    ];

    for (const expected of expectedIcons) {
      const icon = icons.find((candidate) => candidate.src === expected.src);
      expect(icon).toBeDefined();
      expect(icon?.sizes).toBe(expected.sizes);
      expect(icon?.type).toBe('image/png');

      const filePath = publicPath(expected.src);
      expect(fs.existsSync(filePath)).toBe(true);
      expect(readPngDimensions(filePath)).toEqual({
        width: expected.width,
        height: expected.height,
      });
    }

    expect(icons.some((icon) => icon.purpose === 'maskable')).toBe(true);
  });
});

describe('County and category canonical / Open Graph metadata', () => {
  it('sets canonical and absolute Open Graph metadata on category pages', async () => {
    const metadata = await CategoryPage.generateMetadata({
      params: Promise.resolve({ slug: 'dog-friendly' }),
    });

    expect(metadata.alternates?.canonical).toBe('/breweries/category/dog-friendly');
    expect(metadata.openGraph?.url).toBe(
      `${SITE_URL}/breweries/category/dog-friendly`
    );
    expect((metadata.twitter as { card?: string })?.card).toBe(
      'summary_large_image'
    );

    const images = metadata.openGraph?.images as Array<{ url: string }>;
    expect(images.length).toBeGreaterThan(0);
    expect(images[0].url).toBeTruthy();
  });

  it('sets canonical and absolute Open Graph metadata on county pages', async () => {
    const staticParams = await CountyPage.generateStaticParams();
    const slug = staticParams[0].slug;

    const metadata = await CountyPage.generateMetadata({
      params: Promise.resolve({ slug }),
    });

    expect(metadata.alternates?.canonical).toBe(`/breweries/county/${slug}`);
    expect(metadata.openGraph?.url).toBe(
      `${SITE_URL}/breweries/county/${slug}`
    );
    expect((metadata.twitter as { card?: string })?.card).toBe(
      'summary_large_image'
    );

    const images = metadata.openGraph?.images as Array<{ url: string }>;
    expect(images.length).toBeGreaterThan(0);
    expect(images[0].url).toBeTruthy();
  });
});
