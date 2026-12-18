import { describe, expect, it } from 'vitest';
import sourceRecords from '../data/brewery-directory.source.json';
import {
  buildDirectoryBreweries,
  EDITORIAL_IMAGE_LICENSES,
  PLACEHOLDER_IMAGE,
  validateBrewerySourceRecords,
  type BrewerySourceRecord,
} from '../lib/data/breweries/build-directory';
import { canonicalBreweries, mockTrails } from '../lib/data/mock-data';

const records = sourceRecords as BrewerySourceRecord[];
const directory = buildDirectoryBreweries(records);
const firstDirectoryPage = directory.slice(0, 24);
const firstBreweryByCounty = Array.from(
  directory.reduce((counties, brewery) => {
    if (!counties.has(brewery.county)) counties.set(brewery.county, brewery);
    return counties;
  }, new Map<string, (typeof directory)[number]>())
).map(([, brewery]) => brewery);

function makeRecord(overrides: Partial<BrewerySourceRecord> = {}): BrewerySourceRecord {
  return {
    id: 'example-brewing',
    slug: 'example-brewing',
    name: 'Example Brewing',
    type: 'Microbrewery',
    address: '123 Main St',
    city: 'Annapolis',
    county: 'Anne Arundel',
    zipCode: '21401',
    phone: '410-555-0100',
    website: 'https://examplebrewing.com',
    lat: 38.9784,
    lng: -76.4922,
    member: false,
    verifiedAt: '2026-12-17',
    verificationNotes: 'Official website confirms the taproom is operating.',
    ...overrides,
  };
}

const editorialDescription =
  'Example Brewing is a microbrewery on Main Street in Annapolis, a short walk from the city dock. Its taproom pours small-batch beer in a converted storefront with room for groups. Tip: confirm current hours on the brewery website before visiting.';

const completeImage = {
  image: 'https://example.com/brewery.jpg',
  imageAlt: 'Brewery taproom with wooden tables and a bar',
  imageCredit: 'Example Photographer',
  imageLicense: 'CC BY 4.0' as const,
  imageLicenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:Example_brewery.jpg',
  imageIsRepresentative: true,
};

function hasFullDescription(brewery: (typeof directory)[number]): boolean {
  const description = brewery.description.trim();
  const sentenceCount = description.match(/[.!?](?:\s|$)/g)?.length ?? 0;

  return description.length >= 140 && sentenceCount >= 2;
}

describe('editorial content for the prioritized directory breweries', () => {
  it('gives every brewery on the first directory page a unique description', () => {
    expect(firstDirectoryPage).toHaveLength(24);

    const descriptions = new Set<string>();

    for (const brewery of firstDirectoryPage) {
      const description = brewery.description.trim();

      expect(description, brewery.slug).not.toMatch(
        /^.+ is a (microbrewery|brewpub|production brewery|farm brewery) located in .+, Maryland\.$/
      );
      expect(hasFullDescription(brewery), brewery.slug).toBe(true);
      expect(descriptions.has(description), `duplicate description for ${brewery.slug}`).toBe(false);

      descriptions.add(description);
    }
  });

  it('gives the first brewery on every county page a full description', () => {
    expect(firstBreweryByCounty.length).toBeGreaterThan(0);

    for (const brewery of firstBreweryByCounty) {
      expect(hasFullDescription(brewery), `${brewery.county}: ${brewery.slug}`).toBe(true);
    }
  });

  it('gives every home page and trail brewery a unique description', () => {
    const required = new Map<string, (typeof canonicalBreweries)[number]>();

    for (const brewery of canonicalBreweries.filter((candidate) => candidate.featured)) {
      required.set(brewery.id, brewery);
    }
    for (const trail of mockTrails) {
      for (const brewery of trail.breweries) {
        required.set(brewery.id, brewery);
      }
    }

    expect(required.size).toBeGreaterThan(0);

    const descriptions = new Set<string>();

    for (const brewery of required.values()) {
      expect(brewery.image?.trim(), brewery.slug).toBeTruthy();
      expect(brewery.description.trim().length, brewery.slug).toBeGreaterThanOrEqual(80);
      expect(descriptions.has(brewery.description), `duplicate description for ${brewery.slug}`).toBe(false);

      descriptions.add(brewery.description);
    }
  });

  it('keeps placeholders only for directory breweries, never for curated home page or trail picks', () => {
    const directorySlugs = new Set(directory.map((brewery) => brewery.slug));
    const required = new Map<string, (typeof canonicalBreweries)[number]>();

    for (const brewery of canonicalBreweries.filter((candidate) => candidate.featured)) {
      required.set(brewery.id, brewery);
    }
    for (const trail of mockTrails) {
      for (const brewery of trail.breweries) {
        required.set(brewery.id, brewery);
      }
    }

    for (const brewery of required.values()) {
      if (!directorySlugs.has(brewery.slug)) {
        expect(brewery.image, brewery.slug).not.toBe(PLACEHOLDER_IMAGE);
      }
    }
  });

  it('keeps the placeholder when no licensed image is assigned', () => {
    const [brewery] = buildDirectoryBreweries([makeRecord({ description: editorialDescription })]);

    expect(brewery.image).toBe(PLACEHOLDER_IMAGE);
    expect(brewery.description).toBe(editorialDescription);
  });
});

describe('editorial content validation', () => {
  it('accepts a description without an image', () => {
    expect(validateBrewerySourceRecords([makeRecord({ description: editorialDescription })])).toEqual([]);
  });

  it('accepts a complete image with attribution', () => {
    expect(
      validateBrewerySourceRecords([
        makeRecord({ description: editorialDescription, ...completeImage }),
      ])
    ).toEqual([]);
  });

  it('requires attribution fields for editorial images', () => {
    const errors = validateBrewerySourceRecords([
      makeRecord({ description: editorialDescription, image: completeImage.image }),
    ]);

    expect(errors).toEqual(
      expect.arrayContaining([
        'Example Brewing: editorial images require descriptive alt text',
        'Example Brewing: editorial images require a credit',
        'Example Brewing: editorial images require a compatible license',
        'Example Brewing: editorial images require a license URL',
        'Example Brewing: editorial images require a source URL',
      ])
    );
  });

  it('rejects images that are not paired with a description', () => {
    const errors = validateBrewerySourceRecords([makeRecord({ ...completeImage })]);

    expect(errors).toContain('Example Brewing: editorial images require a description');
  });

  it('rejects duplicate descriptions and duplicate images', () => {
    const errors = validateBrewerySourceRecords([
      makeRecord({ description: editorialDescription, ...completeImage }),
      makeRecord({
        id: 'second-brewing',
        slug: 'second-brewing',
        name: 'Second Brewing',
        description: editorialDescription,
        ...completeImage,
      }),
    ]);

    expect(errors).toEqual(
      expect.arrayContaining([
        'Second Brewing: duplicate editorial description',
        'Second Brewing: duplicate editorial image',
      ])
    );
  });

  it('rejects short, single-sentence descriptions', () => {
    const errors = validateBrewerySourceRecords([
      makeRecord({ description: 'Example Brewing is a small taproom.' }),
    ]);

    expect(errors).toEqual(
      expect.arrayContaining([
        'Example Brewing: editorial description must be at least 140 characters',
        'Example Brewing: editorial description must contain at least two sentences',
      ])
    );
  });

  it('rejects licenses that are not on the compatible list', () => {
    const errors = validateBrewerySourceRecords([
      makeRecord({
        description: editorialDescription,
        ...completeImage,
        imageLicense: 'All rights reserved' as BrewerySourceRecord['imageLicense'],
      }),
    ]);

    expect(errors).toContain('Example Brewing: editorial images require a compatible license');
  });

  it('lists the licenses the atlas can republish', () => {
    expect(EDITORIAL_IMAGE_LICENSES).toEqual(
      expect.arrayContaining(['CC0', 'CC BY 4.0', 'CC BY-SA 4.0', 'Public domain'])
    );
  });
});
