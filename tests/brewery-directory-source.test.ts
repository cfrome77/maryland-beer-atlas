import { describe, expect, it } from 'vitest';
import sourceRecords from '../data/brewery-directory.source.json';
import {
  buildDirectoryBreweries,
  resolveVerificationStatus,
  validateBrewerySourceRecords,
  type BrewerySourceRecord,
} from '../lib/data/breweries/build-directory';
import { canonicalBreweries, mockTrails } from '../lib/data/mock-data';

const records = sourceRecords as BrewerySourceRecord[];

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

describe('brewery directory source', () => {
  it('passes validation', () => {
    expect(validateBrewerySourceRecords(records)).toEqual([]);
  });

  it('documents verification for every imported record', () => {
    const imported = records.filter((record) => !record.member);

    expect(imported.length).toBeGreaterThan(0);
    for (const record of imported) {
      expect(record.verificationNotes?.trim()).toBeTruthy();
      expect(resolveVerificationStatus(record)).toBe('Verified');
    }
  });

  it('documents a reason for any record that still needs review', () => {
    const needsReview = buildDirectoryBreweries(records).filter(
      (brewery) => brewery.verificationStatus === 'Needs Review'
    );

    for (const brewery of needsReview) {
      expect(brewery.verification?.general.notes?.trim()).toBeTruthy();
    }
  });

  it('records closures with a status note and update date', () => {
    const closed = buildDirectoryBreweries(records).filter(
      (brewery) => brewery.status === 'Permanently closed'
    );

    expect(closed.length).toBeGreaterThan(0);
    for (const brewery of closed) {
      expect(brewery.statusNotes?.trim()).toBeTruthy();
      expect(brewery.statusUpdatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('reflects known closures and temporary status changes in the generated directory', () => {
    const byId = new Map(buildDirectoryBreweries(records).map((brewery) => [brewery.id, brewery]));

    for (const id of [
      'the-brewers-art',
      'johanssons-dining-house',
      'tall-tales-brewing-co-llc',
      'rubber-soul-brewing',
      'guinness-open-gate-brewery-and-barrel-house',
      'wico-street-beer-company',
      'jubilee-farm-fermentations',
    ]) {
      expect(byId.get(id)?.status).toBe('Permanently closed');
    }

    expect(byId.get('landmade-brewery')?.status).toBe('Temporarily closed');
    expect(byId.get('battery-island-brewing-company')?.status).toBe('Relocating');
    expect(byId.get('susky-river-beverage-co')?.status).toBe('Seasonal');
  });

  it('keeps member records verified against the association directory', () => {
    const member = makeRecord({ member: true, verificationNotes: undefined });
    const [brewery] = buildDirectoryBreweries([member]);

    expect(brewery.verificationStatus).toBe('Verified');
    expect(brewery.verificationSource).toBe('Maryland Brewers Association current member directory');
    expect(brewery.verification?.general.confidence).toBe('High');
    expect(brewery.verification?.general.notes).toContain('Maryland Brewers Association');
  });

  it('uses a documented imported-record reason when no explicit note is supplied', () => {
    const [brewery] = buildDirectoryBreweries([makeRecord({ verificationNotes: undefined })]);

    expect(brewery.verificationStatus).toBe('Needs Review');
    expect(brewery.verification?.general.notes).toContain('has not been independently confirmed');
    expect(brewery.statusNotes).toContain('confirm hours and status');
  });

  it('applies explicit verification metadata and status dates', () => {
    const [brewery] = buildDirectoryBreweries([
      makeRecord({
        status: 'Permanently closed',
        statusUpdatedAt: '2026-01-15',
        statusNotes: 'Closed after a fire.',
        verificationStatus: 'Verified',
        verificationSource: 'Local news',
        verificationSourceType: 'Other',
        verificationSourceUrl: 'https://example.com/closure',
        verificationConfidence: 'High',
      }),
    ]);

    expect(brewery.status).toBe('Permanently closed');
    expect(brewery.statusUpdatedAt).toBe('2026-01-15');
    expect(brewery.statusNotes).toBe('Closed after a fire.');
    expect(brewery.verificationStatus).toBe('Verified');
    expect(brewery.verificationSource).toBe('Local news');
    expect(brewery.verification?.general.sourceType).toBe('Other');
    expect(brewery.verification?.general.sourceUrl).toBe('https://example.com/closure');
    expect(brewery.verification?.general.confidence).toBe('High');
    expect(brewery.lastVerified).toBe('2026-12-17');
  });

  it('marks only official-website hours as verified', () => {
    const hours = [
      {
        day: 'Friday' as const,
        isClosed: false,
        periods: [{ opens: '16:00', closes: '21:00' }],
      },
    ];

    const [official] = buildDirectoryBreweries([
      makeRecord({ hours, hoursSource: 'https://examplebrewing.com' }),
    ]);
    expect(official.verification?.hours?.verified).toBe(true);
    expect(official.verification?.hours?.sourceType).toBe('Official Website');

    const [openStreetMap] = buildDirectoryBreweries([
      makeRecord({ hours, hoursSource: 'https://www.openstreetmap.org' }),
    ]);
    expect(openStreetMap.verification?.hours?.verified).toBe(false);
    expect(openStreetMap.verification?.hours?.notes).toContain('not independently verified');

    const [unknownSource] = buildDirectoryBreweries([makeRecord({ hours })]);
    expect(unknownSource.verification?.hours?.verified).toBe(false);
  });

  it('formats structured hours for the directory', () => {
    const [brewery] = buildDirectoryBreweries([
      makeRecord({
        hours: [
          {
            day: 'Friday',
            isClosed: false,
            periods: [{ opens: '16:00', closes: '21:00' }],
          },
          { day: 'Monday', isClosed: true, periods: [] },
        ],
      }),
    ]);

    expect(brewery.hours).toEqual([{ day: 'Friday', hours: '4:00 PM - 9:00 PM' }]);
  });

  it('passes amenities and beer styles through to generated records', () => {
    const [brewery] = buildDirectoryBreweries([
      makeRecord({
        amenities: ['Outdoor Seating', 'Dog Friendly'],
        beerStyles: ['IPA', 'Pilsner'],
      }),
    ]);

    expect(brewery.amenities).toEqual(['Outdoor Seating', 'Dog Friendly']);
    expect(brewery.beerStyles).toEqual(['IPA', 'Pilsner']);
  });

  it('defaults amenities and beer styles to empty arrays when omitted', () => {
    const [brewery] = buildDirectoryBreweries([makeRecord()]);

    expect(brewery.amenities).toEqual([]);
    expect(brewery.beerStyles).toEqual([]);
  });

  it('keeps hours coverage at or above 80% of source records', () => {
    const withHours = records.filter((record) => (record.hours?.length ?? 0) > 0);

    expect(withHours.length / records.length).toBeGreaterThanOrEqual(0.8);
  });

  it('gives every featured brewery and trail stop hours and at least two amenities', () => {
    const featured = canonicalBreweries.filter((brewery) => brewery.featured);
    expect(featured.length).toBeGreaterThan(0);

    for (const brewery of featured) {
      expect(brewery.structuredHours?.length ?? 0).toBeGreaterThan(0);
      expect(brewery.amenities.length).toBeGreaterThanOrEqual(2);
    }

    for (const trail of mockTrails) {
      for (const stop of trail.stops) {
        expect(stop.brewery.structuredHours?.length ?? 0).toBeGreaterThan(0);
        expect(stop.brewery.amenities.length).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

describe('brewery source validation', () => {
  it('rejects an empty source', () => {
    expect(validateBrewerySourceRecords([])).toEqual([
      'Brewery directory source must be a non-empty array.',
    ]);
  });

  it('reports missing fields, invalid values, and duplicates', () => {
    const invalid = makeRecord({
      name: '',
      type: 'Unknown' as BrewerySourceRecord['type'],
      county: 'Atlantis',
      zipCode: '123',
      lat: Number.NaN,
      status: 'Open',
      verificationStatus: 'Verified',
      verificationNotes: '',
    });

    const errors = validateBrewerySourceRecords([invalid, invalid]);

    expect(errors).toEqual(
      expect.arrayContaining([
        'example-brewing: missing name',
        'example-brewing: invalid ZIP code 123',
        'example-brewing: missing coordinates',
        'example-brewing: unknown brewery type Unknown',
        'example-brewing: no region mapping for county Atlantis',
        'example-brewing: duplicate id example-brewing',
        'example-brewing: duplicate slug example-brewing',
        'example-brewing: verified imported records require verificationNotes',
      ])
    );
  });

  it('requires notes when a record needs review or is permanently closed', () => {
    const errors = validateBrewerySourceRecords([
      makeRecord({
        verificationStatus: 'Needs Review',
        verificationNotes: '',
        status: 'Permanently closed',
        statusNotes: '',
      }),
    ]);

    expect(errors).toEqual(
      expect.arrayContaining([
        'Example Brewing: Needs Review records require verificationNotes',
        'Example Brewing: closed records require statusNotes',
      ])
    );
  });

  it('rejects unknown status and verification metadata values', () => {
    const errors = validateBrewerySourceRecords([
      makeRecord({
        status: 'Gone' as BrewerySourceRecord['status'],
        verificationStatus: 'Checked' as BrewerySourceRecord['verificationStatus'],
        verificationSourceType: 'Blog' as BrewerySourceRecord['verificationSourceType'],
        verificationConfidence: 'Certain' as BrewerySourceRecord['verificationConfidence'],
      }),
    ]);

    expect(errors).toEqual(
      expect.arrayContaining([
        'Example Brewing: unknown operating status Gone',
        'Example Brewing: unknown verification status Checked',
        'Example Brewing: unknown verification source type Blog',
        'Example Brewing: unknown verification confidence Certain',
      ])
    );
  });

  it('rejects unknown amenities and beer styles', () => {
    const errors = validateBrewerySourceRecords([
      makeRecord({
        amenities: ['Not An Amenity' as never],
        beerStyles: ['Not A Style' as never],
      }),
    ]);

    expect(errors).toEqual(
      expect.arrayContaining([
        'Example Brewing: unknown amenity Not An Amenity',
        'Example Brewing: unknown beer style Not A Style',
      ])
    );
  });
});
