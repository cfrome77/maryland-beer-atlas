import { canonicalBreweries } from '../data/mock-data';
import type { Brewery } from '../types';
import { getSanityDataset, getSanityVerificationClient, isSanityConfigured } from './client';
import { buildCountySeedDocuments, slugify } from './seed';

export interface SanityBrewerySeedDocument {
  _id: string;
  breweryId?: string | null;
  slug?: string | null;
  name?: string | null;
  countyRef?: string | null;
}

export interface SanityCountySeedDocument {
  _id: string;
  name?: string | null;
  slug?: string | null;
}

export interface SanitySeedSummary {
  breweries: SanityBrewerySeedDocument[];
  counties: SanityCountySeedDocument[];
}

export interface DuplicateBrewery {
  breweryId: string;
  documentIds: string[];
}

export interface DuplicateCounty {
  county: string;
  documentIds: string[];
}

export interface UnexpectedDocument {
  documentId: string;
  label: string;
}

export interface UnknownCountyReference {
  breweryId: string;
  countyRef: string;
}

export interface StaleBrewerySlug {
  breweryId: string;
  expected: string;
  actual: string | null;
}

export interface SanitySeedVerificationReport {
  expectedBreweryCount: number;
  actualBreweryCount: number;
  expectedCountyCount: number;
  actualCountyCount: number;
  missingBreweries: string[];
  duplicateBreweries: DuplicateBrewery[];
  unexpectedBreweries: UnexpectedDocument[];
  missingCounties: string[];
  duplicateCounties: DuplicateCounty[];
  unexpectedCounties: UnexpectedDocument[];
  breweriesWithoutCounty: string[];
  breweriesWithUnknownCounty: UnknownCountyReference[];
  breweriesWithStaleSlug: StaleBrewerySlug[];
  warnings: string[];
  issues: string[];
  ok: boolean;
}

export const SANITY_SEED_SUMMARY_QUERY = `{
  "breweries": *[_type == "brewery"] {
    _id,
    breweryId,
    "slug": slug.current,
    name,
    "countyRef": county._ref
  },
  "counties": *[_type == "county"] {
    _id,
    name,
    "slug": slug.current
  }
}`;

export type SanitySeedSummaryFetcher = () => Promise<SanitySeedSummary>;

export async function fetchSanitySeedSummary(): Promise<SanitySeedSummary> {
  const summary = await getSanityVerificationClient().fetch<Partial<SanitySeedSummary>>(
    SANITY_SEED_SUMMARY_QUERY
  );
  return {
    breweries: summary?.breweries ?? [],
    counties: summary?.counties ?? [],
  };
}

function resolveCanonicalBreweryId(
  document: SanityBrewerySeedDocument,
  byId: Map<string, Brewery>,
  bySlug: Map<string, Brewery>
): string | null {
  const candidates = [
    document.breweryId,
    document._id.startsWith('brewery-') ? document._id.slice('brewery-'.length) : null,
    document.slug,
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    if (byId.has(candidate)) return candidate;
    if (bySlug.has(candidate)) return bySlug.get(candidate)!.id;
  }

  return null;
}

function countyDocumentKey(document: SanityCountySeedDocument): string {
  if (document.slug) return slugify(document.slug);
  if (document.name) return slugify(document.name);
  return document._id.replace(/^county-/, '');
}

/**
 * Compares production Sanity documents with the canonical directory and the
 * county documents the seed creates. The check fails on missing records,
 * duplicate breweries or counties, and broken county references.
 */
export function verifySanitySeedDocuments(
  summary: SanitySeedSummary,
  canonical: Brewery[] = canonicalBreweries
): SanitySeedVerificationReport {
  const expectedBreweryIds = canonical.map((brewery) => brewery.id);
  const canonicalById = new Map(canonical.map((brewery) => [brewery.id, brewery]));
  const canonicalBySlug = new Map(canonical.map((brewery) => [brewery.slug, brewery]));

  const matches = new Map<string, SanityBrewerySeedDocument[]>();
  const unexpectedBreweries: UnexpectedDocument[] = [];

  for (const document of summary.breweries) {
    const canonicalId = resolveCanonicalBreweryId(document, canonicalById, canonicalBySlug);
    if (!canonicalId) {
      unexpectedBreweries.push({
        documentId: document._id,
        label: document.name || document.slug || document.breweryId || document._id,
      });
      continue;
    }

    const existing = matches.get(canonicalId) ?? [];
    existing.push(document);
    matches.set(canonicalId, existing);
  }

  const missingBreweries = expectedBreweryIds.filter((id) => !matches.has(id));
  const duplicateBreweries = Array.from(matches.entries())
    .filter(([, documents]) => documents.length > 1)
    .map(([breweryId, documents]) => ({
      breweryId,
      documentIds: documents.map((document) => document._id),
    }));

  const expectedCountyDocuments = buildCountySeedDocuments(canonical);
  const expectedCounties = new Map(
    expectedCountyDocuments.map((document) => [slugify(document.name), document.name])
  );

  const countiesByName = new Map<string, SanityCountySeedDocument[]>();
  const unexpectedCounties: UnexpectedDocument[] = [];

  for (const document of summary.counties) {
    const key = countyDocumentKey(document);
    if (!expectedCounties.has(key)) {
      unexpectedCounties.push({
        documentId: document._id,
        label: document.name || document.slug || document._id,
      });
      continue;
    }

    const existing = countiesByName.get(key) ?? [];
    existing.push(document);
    countiesByName.set(key, existing);
  }

  const missingCounties = Array.from(expectedCounties.entries())
    .filter(([key]) => !countiesByName.has(key))
    .map(([, name]) => name);

  const duplicateCounties = Array.from(countiesByName.entries())
    .filter(([, documents]) => documents.length > 1)
    .map(([key, documents]) => ({
      county: expectedCounties.get(key) ?? key,
      documentIds: documents.map((document) => document._id),
    }));

  const countyDocumentIds = new Set(summary.counties.map((document) => document._id));
  const breweriesWithoutCounty: string[] = [];
  const breweriesWithUnknownCounty: UnknownCountyReference[] = [];
  const breweriesWithStaleSlug: StaleBrewerySlug[] = [];

  for (const document of summary.breweries) {
    const canonicalId = resolveCanonicalBreweryId(document, canonicalById, canonicalBySlug);
    if (!canonicalId) continue;

    const canonicalBrewery = canonicalById.get(canonicalId);
    if (!canonicalBrewery) continue;

    if (document.slug !== canonicalBrewery.slug) {
      breweriesWithStaleSlug.push({
        breweryId: canonicalId,
        expected: canonicalBrewery.slug,
        actual: document.slug ?? null,
      });
    }

    if (!canonicalBrewery.county) continue;

    if (!document.countyRef) {
      breweriesWithoutCounty.push(canonicalId);
      continue;
    }

    if (!countyDocumentIds.has(document.countyRef)) {
      breweriesWithUnknownCounty.push({
        breweryId: canonicalId,
        countyRef: document.countyRef,
      });
    }
  }

  const issues: string[] = [];
  if (missingBreweries.length > 0) {
    issues.push(`${missingBreweries.length} canonical brewer${missingBreweries.length === 1 ? 'y is' : 'ies are'} missing from Sanity.`);
  }
  if (duplicateBreweries.length > 0) {
    issues.push(`${duplicateBreweries.length} brewer${duplicateBreweries.length === 1 ? 'y has' : 'ies have'} duplicate Sanity documents.`);
  }
  if (missingCounties.length > 0) {
    issues.push(`${missingCounties.length} expected count${missingCounties.length === 1 ? 'y is' : 'ies are'} missing from Sanity.`);
  }
  if (duplicateCounties.length > 0) {
    issues.push(`${duplicateCounties.length} count${duplicateCounties.length === 1 ? 'y has' : 'ies have'} duplicate Sanity documents.`);
  }
  if (breweriesWithoutCounty.length > 0) {
    issues.push(`${breweriesWithoutCounty.length} brewer${breweriesWithoutCounty.length === 1 ? 'y is' : 'ies are'} missing a county reference.`);
  }
  if (breweriesWithUnknownCounty.length > 0) {
    issues.push(`${breweriesWithUnknownCounty.length} brewer${breweriesWithUnknownCounty.length === 1 ? 'y references' : 'ies reference'} a county document that does not exist.`);
  }
  if (breweriesWithStaleSlug.length > 0) {
    issues.push(`${breweriesWithStaleSlug.length} brewer${breweriesWithStaleSlug.length === 1 ? 'y has' : 'ies have'} a slug that does not match the canonical directory and would 404 on its detail page.`);
  }

  const warnings: string[] = [];
  if (unexpectedBreweries.length > 0) {
    warnings.push(`${unexpectedBreweries.length} Sanity brewer${unexpectedBreweries.length === 1 ? 'y has' : 'ies have'} no matching canonical record and will be skipped at read time.`);
  }
  if (unexpectedCounties.length > 0) {
    warnings.push(`${unexpectedCounties.length} Sanity count${unexpectedCounties.length === 1 ? 'y is' : 'ies are'} not expected from the canonical directory.`);
  }

  return {
    expectedBreweryCount: canonical.length,
    actualBreweryCount: summary.breweries.length,
    expectedCountyCount: expectedCountyDocuments.length,
    actualCountyCount: summary.counties.length,
    missingBreweries,
    duplicateBreweries,
    unexpectedBreweries,
    missingCounties,
    duplicateCounties,
    unexpectedCounties,
    breweriesWithoutCounty,
    breweriesWithUnknownCounty,
    breweriesWithStaleSlug,
    warnings,
    issues,
    ok: issues.length === 0,
  };
}

export interface SanitySeedVerificationOptions {
  fetcher?: SanitySeedSummaryFetcher;
  canonical?: Brewery[];
}

export async function verifySanitySeed(
  options: SanitySeedVerificationOptions = {}
): Promise<SanitySeedVerificationReport> {
  if (!isSanityConfigured()) {
    throw new Error(
      `Sanity is not configured for dataset "${getSanityDataset()}". Set NEXT_PUBLIC_SANITY_PROJECT_ID before verifying production.`
    );
  }

  const summary = await (options.fetcher ?? fetchSanitySeedSummary)();
  return verifySanitySeedDocuments(summary, options.canonical ?? canonicalBreweries);
}
