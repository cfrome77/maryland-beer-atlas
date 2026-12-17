export interface CountyCoverageGap {
  county: string;
  summary: string;
  checkedAt: string;
  sources: string[];
}

/**
 * Maryland's 23 counties plus Baltimore City, using the county labels stored on brewery records.
 */
export const MARYLAND_COUNTY_JURISDICTIONS = [
  'Allegany',
  'Anne Arundel',
  'Baltimore City',
  'Baltimore County',
  'Calvert',
  'Caroline',
  'Carroll',
  'Cecil',
  'Charles',
  'Dorchester',
  'Frederick',
  'Garrett',
  'Harford',
  'Howard',
  'Kent',
  'Montgomery',
  "Prince George's",
  "Queen Anne's",
  'Somerset',
  "St. Mary's",
  'Talbot',
  'Washington',
  'Wicomico',
  'Worcester',
] as const;

export type MarylandCountyJurisdiction = (typeof MARYLAND_COUNTY_JURISDICTIONS)[number];

/**
 * Jurisdictions with no operating brewery in the directory. Each entry explains why the
 * county page is missing so the gap reads as a checked finding rather than an oversight.
 */
export const COUNTY_COVERAGE_GAPS: CountyCoverageGap[] = [
  {
    county: 'Charles',
    summary:
      'Patuxent Brewing in Waldorf closed and its brewery license lapsed in 2023. No other brewery or taproom in the county holds a current state brewery license.',
    checkedAt: '2026-12-17',
    sources: [
      'Maryland Alcohol, Tobacco, and Cannabis Commission license database',
      'Maryland Brewers Association current member directory',
      'Open Brewery DB',
    ],
  },
  {
    county: 'Somerset',
    summary:
      'The only active brewery license in the county belongs to Noble Landing in Eden, a farm winery with no brewery taproom or published brewery hours. The former Chesapeake Brewing beer garden in Crisfield appears to be closed, so no public brewery or taproom is available to list.',
    checkedAt: '2026-12-17',
    sources: [
      'Maryland Alcohol, Tobacco, and Cannabis Commission license database',
      'Maryland Brewers Association current member directory',
      'OpenStreetMap',
    ],
  },
];

/** Jurisdictions with neither a brewery record nor a documented gap. */
export function findUndocumentedCountyGaps(countiesWithBreweries: Iterable<string>): string[] {
  const covered = new Set(countiesWithBreweries);
  const documented = new Set(COUNTY_COVERAGE_GAPS.map((gap) => gap.county));

  return MARYLAND_COUNTY_JURISDICTIONS.filter(
    (county) => !covered.has(county) && !documented.has(county)
  );
}

/** Documented gaps that now have brewery records and should be removed from the list. */
export function findResolvedCountyGaps(countiesWithBreweries: Iterable<string>): string[] {
  const covered = new Set(countiesWithBreweries);

  return COUNTY_COVERAGE_GAPS.map((gap) => gap.county).filter((county) => covered.has(county));
}
