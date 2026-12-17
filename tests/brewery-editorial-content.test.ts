import fs from 'node:fs';
import path from 'node:path';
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
const editorialBreweries = directory.filter((brewery) => brewery.image !== PLACEHOLDER_IMAGE);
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

const completeEditorial = {
  description:
    'Example Brewing is a microbrewery on Main Street in Annapolis, a short walk from the city dock. Its taproom pours small-batch beer in a converted storefront with room for groups. Tip: confirm current hours on the brewery website before visiting.',
  image: '/images/breweries/example-brewing.jpg',
  imageAlt: 'Brewery taproom with wooden tables and a bar',
  imageCredit: 'Example Photographer',
  imageLicense: 'CC BY 4.0' as const,
  imageLicenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:Example_brewery.jpg',
  imageIsRepresentative: true,
};

function isJpeg(filePath: string): boolean {
  const buffer = fs.readFileSync(filePath);
  return buffer.length > 1024 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
}

describe('editorial content for the prioritized directory breweries', () => {
  it('gives every brewery on the first directory page a real image and a unique description', () => {
    expect(firstDirectoryPage).toHaveLength(24);

    const descriptions = new Set<string>();

    for (const brewery of firstDirectoryPage) {
      const description = brewery.description.trim();

      expect(brewery.image, brewery.slug).not.toBe(PLACEHOLDER_IMAGE);
      expect(description, brewery.slug).not.toMatch(
        /^.+ is a (microbrewery|brewpub|production brewery|farm brewery) located in .+, Maryland\.$/
      );
      expect(description.length, brewery.slug).toBeGreaterThanOrEqual(140);
      expect(description.match(/[.!?](?:\s|$)/g)?.length ?? 0, brewery.slug).toBeGreaterThanOrEqual(2);
      expect(descriptions.has(description), `duplicate description for ${brewery.slug}`).toBe(false);

      descriptions.add(description);
    }
  });

  it('records a credit and compatible license for every editorial image', () => {
    expect(editorialBreweries.length).toBeGreaterThanOrEqual(24);

    for (const brewery of editorialBreweries) {
      expect(brewery.imageAlt?.trim().length ?? 0, brewery.slug).toBeGreaterThanOrEqual(10);
      expect(brewery.imageCredit?.trim(), brewery.slug).toBeTruthy();
      expect(brewery.imageLicense, brewery.slug).toBeTruthy();
      expect(EDITORIAL_IMAGE_LICENSES, brewery.slug).toContain(brewery.imageLicense);
      expect(brewery.imageLicenseUrl, brewery.slug).toMatch(/^https:\/\//);
      expect(brewery.imageSourceUrl, brewery.slug).toMatch(/^https:\/\//);
      expect(brewery.imageIsRepresentative, brewery.slug).toBe(true);
    }
  });

  it('keeps editorial descriptions and images unique', () => {
    const descriptions = new Set<string>();
    const images = new Set<string>();

    for (const brewery of editorialBreweries) {
      expect(descriptions.has(brewery.description), `duplicate description for ${brewery.slug}`).toBe(false);
      expect(images.has(brewery.image), `duplicate image for ${brewery.slug}`).toBe(false);

      descriptions.add(brewery.description);
      images.add(brewery.image);
    }
  });

  it('gives the first brewery on every county page a real image and a full description', () => {
    expect(firstBreweryByCounty.length).toBeGreaterThan(0);

    for (const brewery of firstBreweryByCounty) {
      const description = brewery.description.trim();

      expect(brewery.image, `${brewery.county}: ${brewery.slug}`).not.toBe(PLACEHOLDER_IMAGE);
      expect(description.length, `${brewery.county}: ${brewery.slug}`).toBeGreaterThanOrEqual(140);
      expect(
        description.match(/[.!?](?:\s|$)/g)?.length ?? 0,
        `${brewery.county}: ${brewery.slug}`
      ).toBeGreaterThanOrEqual(2);
    }
  });

  it('ships a local JPEG for every editorial image', () => {
    for (const brewery of editorialBreweries) {
      expect(brewery.image.startsWith('/images/breweries/'), brewery.slug).toBe(true);

      const filePath = path.join(
        process.cwd(),
        'public',
        brewery.image.replace(/^\//, '')
      );

      expect(fs.existsSync(filePath), `missing image file for ${brewery.slug}`).toBe(true);
      expect(isJpeg(filePath), `${brewery.slug} is not a valid JPEG`).toBe(true);
    }
  });

  it('gives every home page and trail brewery a real image and a unique description', () => {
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
      expect(brewery.image, brewery.slug).not.toBe(PLACEHOLDER_IMAGE);
      expect(brewery.description.trim().length, brewery.slug).toBeGreaterThanOrEqual(80);
      expect(descriptions.has(brewery.description), `duplicate description for ${brewery.slug}`).toBe(false);

      descriptions.add(brewery.description);
    }
  });
});

describe('editorial content validation', () => {
  it('accepts a complete editorial record', () => {
    expect(validateBrewerySourceRecords([makeRecord(completeEditorial)])).toEqual([]);
  });

  it('requires attribution fields for editorial images', () => {
    const errors = validateBrewerySourceRecords([
      makeRecord({
        description: completeEditorial.description,
        image: completeEditorial.image,
      }),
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

  it('rejects descriptions that are not paired with a non-placeholder image', () => {
    const errors = validateBrewerySourceRecords([
      makeRecord({ description: completeEditorial.description }),
    ]);

    expect(errors).toContain('Example Brewing: editorial descriptions require a non-placeholder image');
  });

  it('rejects images that are not paired with a description', () => {
    const errors = validateBrewerySourceRecords([
      makeRecord({ ...completeEditorial, description: undefined }),
    ]);

    expect(errors).toContain('Example Brewing: editorial images require a description');
  });

  it('rejects duplicate descriptions and duplicate images', () => {
    const errors = validateBrewerySourceRecords([
      makeRecord({ ...completeEditorial }),
      makeRecord({ id: 'second-brewing', slug: 'second-brewing', name: 'Second Brewing', ...completeEditorial }),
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
      makeRecord({
        ...completeEditorial,
        description: 'Example Brewing is a small taproom.',
      }),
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
        ...completeEditorial,
        imageLicense: 'All rights reserved' as BrewerySourceRecord['imageLicense'],
      }),
    ]);

    expect(errors).toContain('Example Brewing: editorial images require a compatible license');
  });
});
