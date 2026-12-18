import { describe, expect, it } from 'vitest';
import { canonicalBreweries, mockGuides, mockTrails } from '../lib/data/mock-data';
import { contentService } from '../lib/services/content.service';
import sitemap from '../app/sitemap';
import { htmlStringToPortableText } from '../lib/sanity/seed';
import { portableTextToHtml } from '../lib/repositories/sanity/guide';

const WESTERN_TRAIL = 'western-maryland-canal-mountain-trail';
const EASTERN_TRAIL = 'eastern-shore-farm-coast-trail';

const EXPANDED_BREWERY_SLUGS = new Set([
  'rar-brewing',
  'evolution-craft-brewing-company',
  'sinepuxent-brewing-company',
  'attaboy-beer',
  'denizens-brewing',
  'upper-stem-brewery',
]);

function breweryHrefs(guide: (typeof mockGuides)[number]): string[] {
  return Array.from(guide.content.matchAll(/href="\/breweries\/([^"]+)"/g)).map((match) => match[1]);
}

describe('expanded trail coverage', () => {
  it('keeps every trail to three to five sequentially ordered stops', () => {
    for (const trail of mockTrails) {
      expect(trail.stops.length, trail.slug).toBeGreaterThanOrEqual(3);
      expect(trail.stops.length, trail.slug).toBeLessThanOrEqual(5);
      expect(trail.stops.map((stop) => stop.order), trail.slug).toEqual(
        trail.stops.map((_, index) => index + 1)
      );
    }
  });

  it('adds a Western Maryland trail that covers Williamsport, Hagerstown, and Cumberland', () => {
    const trail = mockTrails.find((candidate) => candidate.slug === WESTERN_TRAIL);

    expect(trail).toBeDefined();
    expect(trail?.region).toBe('Western');
    expect(trail?.stops.map((stop) => stop.brewery.city)).toEqual(
      expect.arrayContaining(['Williamsport', 'Hagerstown', 'Cumberland'])
    );
  });

  it('adds an Eastern Shore trail that covers Cambridge, Salisbury, and Berlin', () => {
    const trail = mockTrails.find((candidate) => candidate.slug === EASTERN_TRAIL);

    expect(trail).toBeDefined();
    expect(trail?.region).toBe('Eastern Shore');
    expect(trail?.stops.map((stop) => stop.brewery.city)).toEqual(
      expect.arrayContaining(['Cambridge', 'Salisbury', 'Berlin'])
    );
  });

  it('resolves every trail stop to a live brewery detail page', async () => {
    const canonicalIds = new Set(canonicalBreweries.map((brewery) => brewery.id));

    for (const trail of mockTrails) {
      for (const stop of trail.stops) {
        expect(canonicalIds.has(stop.brewery.id), `${trail.slug}: ${stop.brewery.id}`).toBe(true);
        await expect(
          contentService.breweries.getBySlug(stop.brewery.slug),
          `${trail.slug}: ${stop.brewery.slug}`
        ).resolves.not.toBeNull();
      }
    }
  });

  it('lists the new trails in the sitemap', async () => {
    const urls = new Set((await sitemap()).map((entry) => entry.url));

    expect(urls.has(`https://marylandbeeratlas.com/trails/${WESTERN_TRAIL}`)).toBe(true);
    expect(urls.has(`https://marylandbeeratlas.com/trails/${EASTERN_TRAIL}`)).toBe(true);
  });
});

describe('guide links to the expanded brewery dataset', () => {
  it('points every recommended stop and inline brewery link at a real detail page', () => {
    const slugs = new Set(canonicalBreweries.map((brewery) => brewery.slug));

    for (const guide of mockGuides) {
      for (const stop of guide.recommendedStops) {
        expect(slugs.has(stop.slug), `${guide.slug}: ${stop.slug}`).toBe(true);
      }
      for (const slug of breweryHrefs(guide)) {
        expect(slugs.has(slug), `${guide.slug}: /breweries/${slug}`).toBe(true);
      }
    }
  });

  it('links every guide to at least one brewery from the expanded directory', () => {
    for (const guide of mockGuides) {
      const referenced = new Set([
        ...guide.recommendedStops.map((stop) => stop.slug),
        ...breweryHrefs(guide),
      ]);
      const expanded = [...referenced].filter((slug) => EXPANDED_BREWERY_SLUGS.has(slug));

      expect(expanded.length, guide.slug).toBeGreaterThan(0);
    }
  });
});

describe('guide link preservation during Sanity seeding', () => {
  it('converts inline brewery anchors into Portable Text link marks', () => {
    const blocks = htmlStringToPortableText(
      '<p>Visit <a href="/breweries/rar-brewing">RAR Brewing</a> today.</p>'
    );

    expect(blocks).toHaveLength(1);
    expect(blocks[0].markDefs).toEqual([
      { _key: 'block_1_link_0', _type: 'link', href: '/breweries/rar-brewing' },
    ]);
    expect(blocks[0].children).toEqual([
      { _type: 'span', _key: 'block_1_span_0', text: 'Visit ' },
      { _type: 'span', _key: 'block_1_span_1', text: 'RAR Brewing', marks: ['block_1_link_0'] },
      { _type: 'span', _key: 'block_1_span_2', text: ' today.' },
    ]);

    expect(portableTextToHtml(blocks)).toContain(
      '<a href="/breweries/rar-brewing" rel="noopener noreferrer">RAR Brewing</a>'
    );
  });

  it('drops anchors with unsafe URL schemes instead of seeding them', () => {
    const blocks = htmlStringToPortableText(
      '<p>Visit <a href="javascript:alert(1)">this page</a> today.</p>'
    );

    expect(blocks[0].markDefs).toEqual([]);
    expect(blocks[0].children).toEqual([
      { _type: 'span', _key: 'block_1_span_0', text: 'Visit ' },
      { _type: 'span', _key: 'block_1_span_1', text: 'this page' },
      { _type: 'span', _key: 'block_1_span_2', text: ' today.' },
    ]);
  });
});
