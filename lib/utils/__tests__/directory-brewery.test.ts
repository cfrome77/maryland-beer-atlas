import { describe, expect, it } from 'vitest';
import {
  toDirectoryEntries,
  toDirectoryEntry,
  toDirectoryTrail,
} from '../directory-brewery';
import { canonicalBreweries, mockTrails } from '@/lib/data/mock-data';
import type { Brewery } from '@/lib/types';

const heavyBrewery: Brewery = {
  id: 'heavy-brewing',
  slug: 'heavy-brewing',
  name: 'Heavy Brewing',
  type: 'Microbrewery',
  region: 'Central',
  status: 'Open',
  statusUpdatedAt: '2026-12-17',
  statusNotes: 'Verified against the Maryland Brewers Association current member directory.',
  address: '1 Main St',
  city: 'Baltimore',
  county: 'Baltimore City',
  state: 'MD',
  zipCode: '21201',
  phone: '410-555-0100',
  website: 'https://heavybrewing.com',
  socialLinks: { instagram: 'https://instagram.com/heavybrewing' },
  coordinates: { lat: 39.2904, lng: -76.6122 },
  hours: [{ day: 'Monday', hours: '4 PM - 10 PM' }],
  structuredHours: [
    { day: 'Monday', isClosed: false, periods: [{ opens: '16:00', closes: '22:00' }] },
  ],
  holidayExceptions: [],
  beerStyles: ['IPA', 'Stout'],
  amenities: ['Dog Friendly'],
  featured: true,
  lastVerified: '2026-12-17',
  verificationSource: 'Official Website',
  verificationStatus: 'Verified',
  verification: {
    general: {
      verified: true,
      sourceType: 'Official Website',
      checkedAt: '2026-12-17',
      confidence: 'High',
      sourceUrl: 'https://heavybrewing.com/about',
      notes: 'Long editorial audit note that should never reach the browser.',
    },
  },
  sourceInfo: 'Official Website audit trail',
  description: 'A neighbourhood brewery.',
  image: '/images/brewery-placeholder.svg',
  logo: 'https://heavybrewing.com/logo.png',
  highlights: ['Barrel-aged program'],
  atmosphere: ['Relaxed'],
  editorialRecommendations: [
    { category: 'Beer', title: 'Try the stout', notes: 'Editorial note' },
  ],
  curatedContent: { editorNotes: 'Editor notes', curatedTags: ['Hidden gem'] },
  relatedGuides: ['baltimore-guide'],
};

describe('directory brewery projection', () => {
  it('keeps only the fields the directory cards and filters need', () => {
    const entry = toDirectoryEntry(heavyBrewery);

    expect(Object.keys(entry).sort()).toEqual(
      [
        'address',
        'amenities',
        'beerStyles',
        'city',
        'coordinates',
        'county',
        'description',
        'featured',
        'holidayExceptions',
        'id',
        'image',
        'imageAlt',
        'imageCredit',
        'imageIsRepresentative',
        'imageLicense',
        'imageLicenseUrl',
        'imageSourceUrl',
        'lastVerified',
        'name',
        'region',
        'slug',
        'status',
        'structuredHours',
        'type',
        'zipCode',
      ].sort()
    );
  });

  it('drops audit and editorial metadata from the client payload', () => {
    const serialized = JSON.stringify(toDirectoryEntry(heavyBrewery));

    for (const excluded of [
      'verification',
      'verificationSource',
      'sourceInfo',
      'statusNotes',
      'statusUpdatedAt',
      'highlights',
      'atmosphere',
      'editorialRecommendations',
      'curatedContent',
      'relatedGuides',
      'phone',
      'website',
      'socialLinks',
    ]) {
      expect(serialized).not.toContain(excluded);
    }
  });

  it('preserves filter and card data', () => {
    const entry = toDirectoryEntry(heavyBrewery);

    expect(entry.name).toBe('Heavy Brewing');
    expect(entry.county).toBe('Baltimore City');
    expect(entry.region).toBe('Central');
    expect(entry.type).toBe('Microbrewery');
    expect(entry.status).toBe('Open');
    expect(entry.beerStyles).toEqual(['IPA', 'Stout']);
    expect(entry.amenities).toEqual(['Dog Friendly']);
    expect(entry.structuredHours).toEqual(heavyBrewery.structuredHours);
  });

  it('shrinks the canonical directory payload substantially', () => {
    const fullSize = JSON.stringify(canonicalBreweries).length;
    const directorySize = JSON.stringify(toDirectoryEntries(canonicalBreweries)).length;

    expect(directorySize).toBeLessThan(fullSize * 0.6);
  });

  it('projects trails down to brewery keys and stop counts', () => {
    const trail = mockTrails[0];
    const projected = toDirectoryTrail(trail);

    expect(projected.id).toBe(trail.id);
    expect(projected.slug).toBe(trail.slug);
    expect(projected.name).toBe(trail.name);
    expect(projected.stopCount).toBe(trail.stops.length);
    expect(projected.breweryKeys.length).toBeGreaterThan(0);
    expect(projected).not.toHaveProperty('stops');
    expect(projected).not.toHaveProperty('breweries');
  });
});
