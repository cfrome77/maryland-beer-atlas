// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { canonicalBreweries } from '../lib/data/mock-data';
import {
  buildCountySeedDocuments,
  generateSanitySeedDocuments,
} from '../lib/sanity/seed';
import {
  SanitySeedSummary,
  verifySanitySeed,
  verifySanitySeedDocuments,
} from '../lib/sanity/verification';

function buildProductionSummary(): SanitySeedSummary {
  const documents = generateSanitySeedDocuments({ mode: 'production' });

  return {
    breweries: documents
      .filter((document) => document._type === 'brewery')
      .map((document) => ({
        _id: document._id,
        breweryId: document.breweryId,
        slug: document.slug?.current ?? document.slug,
        name: document.name,
        countyRef: document.county?._ref ?? null,
      })),
    counties: documents
      .filter((document) => document._type === 'county')
      .map((document) => ({
        _id: document._id,
        name: document.name,
        slug: document.slug?.current ?? document.slug,
      })),
  };
}

const ORIGINAL_PROJECT_ID = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;

beforeEach(() => {
  delete process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
});

afterEach(() => {
  if (ORIGINAL_PROJECT_ID === undefined) {
    delete process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  } else {
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = ORIGINAL_PROJECT_ID;
  }
});

describe('verifySanitySeedDocuments', () => {
  it('passes when production contains every canonical brewery and expected county once', () => {
    const report = verifySanitySeedDocuments(buildProductionSummary());

    expect(report.ok).toBe(true);
    expect(report.issues).toEqual([]);
    expect(report.expectedBreweryCount).toBe(canonicalBreweries.length);
    expect(report.actualBreweryCount).toBe(canonicalBreweries.length);
    expect(report.expectedCountyCount).toBe(buildCountySeedDocuments(canonicalBreweries).length);
    expect(report.actualCountyCount).toBe(report.expectedCountyCount);
    expect(report.missingBreweries).toEqual([]);
    expect(report.duplicateBreweries).toEqual([]);
    expect(report.missingCounties).toEqual([]);
    expect(report.duplicateCounties).toEqual([]);
    expect(report.breweriesWithStaleSlug).toEqual([]);
  });

  it('includes Baltimore City, Baltimore County, and the expanded county coverage', () => {
    const summary = buildProductionSummary();
    const countyNames = summary.counties.map((county) => county.name);

    expect(countyNames).toEqual(
      expect.arrayContaining([
        'Baltimore City',
        'Baltimore County',
        'Allegany County',
        'Caroline County',
        'Cecil County',
        'Dorchester County',
        'Garrett County',
        'Harford County',
        'Howard County',
        "Queen Anne's County",
        'Talbot County',
        'Wicomico County',
      ])
    );
    expect(new Set(summary.counties.map((county) => county._id)).size).toBe(
      summary.counties.length
    );
  });

  it('reports a canonical brewery missing from Sanity', () => {
    const summary = buildProductionSummary();
    const removed = summary.breweries.pop()!;

    const report = verifySanitySeedDocuments(summary);

    expect(report.ok).toBe(false);
    expect(report.missingBreweries).toContain(removed.breweryId);
  });

  it('reports duplicate brewery documents', () => {
    const summary = buildProductionSummary();
    const duplicate = { ...summary.breweries[0], _id: `${summary.breweries[0]._id}-copy` };
    summary.breweries.push(duplicate);

    const report = verifySanitySeedDocuments(summary);

    expect(report.ok).toBe(false);
    expect(report.duplicateBreweries).toEqual([
      {
        breweryId: summary.breweries[0].breweryId,
        documentIds: [summary.breweries[0]._id, duplicate._id],
      },
    ]);
  });

  it('reports a missing county document', () => {
    const summary = buildProductionSummary();
    const removed = summary.counties.pop()!;

    const report = verifySanitySeedDocuments(summary);

    expect(report.ok).toBe(false);
    expect(report.missingCounties).toContain(removed.name);
  });

  it('reports duplicate county documents even when their IDs differ', () => {
    const summary = buildProductionSummary();
    const duplicate = { ...summary.counties[0], _id: `${summary.counties[0]._id}-copy` };
    summary.counties.push(duplicate);

    const report = verifySanitySeedDocuments(summary);

    expect(report.ok).toBe(false);
    expect(report.duplicateCounties).toEqual([
      {
        county: summary.counties[0].name,
        documentIds: [summary.counties[0]._id, duplicate._id],
      },
    ]);
  });

  it('reports a county whose slug does not match its canonical county name', () => {
    const summary = buildProductionSummary();
    const county = summary.counties.find((document) => document.name === 'Frederick County')!;
    county.slug = 'frederick';

    const report = verifySanitySeedDocuments(summary);

    expect(report.ok).toBe(false);
    expect(report.missingCounties).toContain('Frederick County');
    expect(report.unexpectedCounties.map((document) => document.documentId)).toContain(county._id);
  });

  it('reports breweries without a county reference or with a dangling reference', () => {
    const summary = buildProductionSummary();
    summary.breweries[0] = { ...summary.breweries[0], countyRef: null };
    summary.breweries[1] = { ...summary.breweries[1], countyRef: 'county-missing' };

    const report = verifySanitySeedDocuments(summary);

    expect(report.ok).toBe(false);
    expect(report.breweriesWithoutCounty).toContain(summary.breweries[0].breweryId);
    expect(report.breweriesWithUnknownCounty).toEqual([
      {
        breweryId: summary.breweries[1].breweryId,
        countyRef: 'county-missing',
      },
    ]);
  });

  it('reports a stale brewery slug that would 404 on its detail page', () => {
    const summary = buildProductionSummary();
    const brewery = summary.breweries[0];
    summary.breweries[0] = { ...brewery, slug: 'old-stale-slug' };

    const report = verifySanitySeedDocuments(summary);

    expect(report.ok).toBe(false);
    expect(report.breweriesWithStaleSlug).toEqual([
      {
        breweryId: brewery.breweryId,
        expected: canonicalBreweries.find((item) => item.id === brewery.breweryId)?.slug,
        actual: 'old-stale-slug',
      },
    ]);
  });

  it('warns about documents that have no canonical match without failing the check', () => {
    const summary = buildProductionSummary();
    summary.breweries.push({ _id: 'brewery-orphan', breweryId: 'orphan', name: 'Orphan' });
    summary.counties.push({ _id: 'county-atlantis', name: 'Atlantis County' });

    const report = verifySanitySeedDocuments(summary);

    expect(report.ok).toBe(true);
    expect(report.unexpectedBreweries.map((document) => document.documentId)).toEqual([
      'brewery-orphan',
    ]);
    expect(report.unexpectedCounties.map((document) => document.documentId)).toEqual([
      'county-atlantis',
    ]);
    expect(report.warnings).toHaveLength(2);
  });
});

describe('verifySanitySeed', () => {
  it('fails closed when Sanity is not configured', async () => {
    await expect(verifySanitySeed({ fetcher: async () => buildProductionSummary() })).rejects.toThrow(
      /Sanity is not configured/
    );
  });

  it('uses the injected fetcher and canonical dataset', async () => {
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'real-project-id';

    const report = await verifySanitySeed({ fetcher: async () => buildProductionSummary() });

    expect(report.ok).toBe(true);
    expect(report.expectedBreweryCount).toBe(canonicalBreweries.length);
  });
});
