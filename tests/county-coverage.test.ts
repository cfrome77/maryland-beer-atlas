import { describe, expect, it } from 'vitest';
import sourceRecords from '../data/brewery-directory.source.json';
import {
  COUNTY_COVERAGE_GAPS,
  MARYLAND_COUNTY_JURISDICTIONS,
  findResolvedCountyGaps,
  findUndocumentedCountyGaps,
} from '../lib/constants/county-coverage';
import {
  buildDirectoryBreweries,
  validateBrewerySourceRecords,
  type BrewerySourceRecord,
} from '../lib/data/breweries/build-directory';

const records = sourceRecords as BrewerySourceRecord[];
const directory = buildDirectoryBreweries(records);
const directoryCounties = directory.map((brewery) => brewery.county);

function countyProbe(county: string, index: number): BrewerySourceRecord {
  return {
    id: `county-probe-${index}`,
    slug: `county-probe-${index}`,
    name: 'County Probe Brewing',
    type: 'Microbrewery',
    address: '1 Main St',
    city: 'Annapolis',
    county,
    zipCode: '21401',
    phone: '',
    website: '',
    lat: 38.9784,
    lng: -76.4922,
    member: false,
    verifiedAt: '2026-12-17',
    verificationStatus: 'Verified',
    verificationNotes: 'Probe record used to check county coverage mappings.',
  };
}

describe('county coverage', () => {
  it('lists all 24 county-level jurisdictions once', () => {
    expect(MARYLAND_COUNTY_JURISDICTIONS).toHaveLength(24);
    expect(new Set(MARYLAND_COUNTY_JURISDICTIONS).size).toBe(24);
    expect(MARYLAND_COUNTY_JURISDICTIONS).toEqual(
      expect.arrayContaining([
        'Baltimore City',
        'Baltimore County',
        "Prince George's",
        "Queen Anne's",
        "St. Mary's",
      ])
    );
  });

  it('matches the county names the directory generator can place in a region', () => {
    const unmapped = MARYLAND_COUNTY_JURISDICTIONS.flatMap((county, index) =>
      validateBrewerySourceRecords([countyProbe(county, index)]).filter((error) =>
        error.includes('no region mapping')
      )
    );

    expect(unmapped).toEqual([]);
  });

  it('documents a reason, check date, and source for every gap', () => {
    expect(COUNTY_COVERAGE_GAPS.length).toBeGreaterThan(0);

    for (const gap of COUNTY_COVERAGE_GAPS) {
      expect(MARYLAND_COUNTY_JURISDICTIONS).toContain(gap.county);
      expect(gap.summary.trim().length).toBeGreaterThan(20);
      expect(gap.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(gap.sources.length).toBeGreaterThan(0);
    }
  });

  it('documents every jurisdiction that has no brewery record', () => {
    expect(findUndocumentedCountyGaps(directoryCounties)).toEqual([]);
  });

  it('drops documented gaps once a county gains a brewery', () => {
    expect(findResolvedCountyGaps(directoryCounties)).toEqual([]);
  });

  it('only uses jurisdictions that exist in Maryland', () => {
    for (const county of new Set(directoryCounties)) {
      expect(MARYLAND_COUNTY_JURISDICTIONS).toContain(county);
    }
  });

  it('covers Garrett County with the Brewery and the Beast record', () => {
    const brewery = directory.find((entry) => entry.county === 'Garrett');

    expect(brewery).toMatchObject({
      id: 'brewery-and-the-beast',
      name: 'Brewery and the Beast',
      type: 'Brewpub',
      city: 'Accident',
      region: 'Western',
      status: 'Open',
      verificationStatus: 'Verified',
    });
    expect(brewery?.hours.length).toBeGreaterThan(0);
    expect(brewery?.website).toBe('https://breweryandthebeastmd.com/');
  });
});
