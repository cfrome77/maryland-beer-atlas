// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { canonicalBreweries } from '@/lib/data/mock-data';
import { MockBreweryRepository, MockGuideRepository, MockTrailRepository } from '@/lib/repositories/mock';
import { SanityBreweryRepository } from '@/lib/repositories/sanity/brewery';
import { SanityGuideRepository } from '@/lib/repositories/sanity/guide';
import { SanityTrailRepository } from '@/lib/repositories/sanity/trail';
import { isSanityConfigured, sanityClient } from '@/lib/sanity/client';
import type { BeerTrail, Brewery, TravelGuide } from '@/lib/types';
import {
  safeValidateBeerTrail,
  safeValidateBrewery,
  safeValidateTravelGuide,
} from '@/lib/validations/schemas';

const hasStagingCredentials = Boolean(
  process.env.SANITY_STAGING_PROJECT_ID && process.env.SANITY_STAGING_API_TOKEN
);

const stagingDataset = process.env.SANITY_STAGING_DATASET || 'staging';

function minimumCount(name: 'BREWERIES' | 'TRAILS' | 'GUIDES', fallback: number): number {
  const parsed = Number.parseInt(process.env[`SANITY_STAGING_MIN_${name}`] ?? '', 10);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

interface StagingSlugs {
  breweries: Array<string | null>;
  trails: Array<string | null>;
  guides: Array<string | null>;
}

function missingSlugs(rawSlugs: Array<string | null>, resolved: Array<{ slug: string }>): string[] {
  const resolvedSlugs = new Set(resolved.map((item) => item.slug));
  return rawSlugs
    .filter((slug): slug is string => Boolean(slug))
    .filter((slug) => !resolvedSlugs.has(slug));
}

function collectBreweryErrors(breweries: Brewery[]): string[] {
  return breweries.flatMap((brewery) => {
    const result = safeValidateBrewery(brewery);
    return result.success ? [] : [`${brewery.slug}: ${result.formattedError}`];
  });
}

function collectTrailErrors(trails: BeerTrail[]): string[] {
  return trails.flatMap((trail) => {
    const result = safeValidateBeerTrail(trail);
    return result.success ? [] : [`${trail.slug}: ${result.formattedError}`];
  });
}

function collectGuideErrors(guides: TravelGuide[]): string[] {
  return guides.flatMap((guide) => {
    const result = safeValidateTravelGuide(guide);
    return result.success ? [] : [`${guide.slug}: ${result.formattedError}`];
  });
}

describe.skipIf(!hasStagingCredentials)('Sanity staging integration smoke test', () => {
  const expectedBreweries = minimumCount('BREWERIES', 5);
  const expectedTrails = minimumCount('TRAILS', 3);
  const expectedGuides = minimumCount('GUIDES', 4);

  let stagingSlugs!: StagingSlugs;
  let breweryRepository!: SanityBreweryRepository;
  let trailRepository!: SanityTrailRepository;
  let guideRepository!: SanityGuideRepository;

  beforeAll(async () => {
    const fallbackError =
      'Sanity repositories must not fall back to mock data during the staging smoke test';
    vi.spyOn(MockBreweryRepository.prototype, 'getAll').mockRejectedValue(new Error(fallbackError));
    vi.spyOn(MockTrailRepository.prototype, 'getAll').mockRejectedValue(new Error(fallbackError));
    vi.spyOn(MockGuideRepository.prototype, 'getAll').mockRejectedValue(new Error(fallbackError));

    breweryRepository = new SanityBreweryRepository(canonicalBreweries);
    trailRepository = new SanityTrailRepository(canonicalBreweries);
    guideRepository = new SanityGuideRepository(canonicalBreweries);

    const slugs = await sanityClient.fetch<Partial<StagingSlugs>>(`{
      "breweries": *[_type == "brewery"].slug.current,
      "trails": *[_type == "trail"].slug.current,
      "guides": *[_type == "guide"].slug.current
    }`);

    stagingSlugs = {
      breweries: slugs?.breweries ?? [],
      trails: slugs?.trails ?? [],
      guides: slugs?.guides ?? [],
    };
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  it('targets a configured staging dataset', () => {
    expect(isSanityConfigured()).toBe(true);
    expect(process.env.NEXT_PUBLIC_SANITY_DATASET).toBe(stagingDataset);
  });

  it('fetches and validates breweries from staging', async () => {
    expect(stagingSlugs.breweries.length).toBeGreaterThanOrEqual(expectedBreweries);
    expect(stagingSlugs.breweries.filter((slug) => !slug)).toEqual([]);

    const breweries = await breweryRepository.getAll();

    expect(breweries.length).toBeGreaterThanOrEqual(expectedBreweries);
    expect(missingSlugs(stagingSlugs.breweries, breweries)).toEqual([]);
    expect(collectBreweryErrors(breweries)).toEqual([]);
  });

  it('resolves a known brewery by slug with canonical facts', async () => {
    const brewery = await breweryRepository.getBySlug('flying-dog-brewery');

    expect(brewery).not.toBeNull();
    expect(brewery).toMatchObject({
      id: 'flying-dog',
      name: 'Flying Dog Brewery',
      city: 'Frederick',
      county: 'Frederick',
    });
    expect(brewery?.address).toBeTruthy();
    expect(brewery?.lastVerified).toBeTruthy();
  });

  it('resolves the county page dataset for a known brewery county', async () => {
    const breweries = await breweryRepository.getAll();
    const knownBrewery = breweries.find((brewery) => brewery.slug === 'flying-dog-brewery');

    expect(knownBrewery?.county).toBe('Frederick');

    const countyBreweries = breweries.filter(
      (brewery) => brewery.county === knownBrewery?.county
    );

    expect(countyBreweries.length).toBeGreaterThan(0);
  });

  it('fetches and validates trails from staging', async () => {
    expect(stagingSlugs.trails.length).toBeGreaterThanOrEqual(expectedTrails);
    expect(stagingSlugs.trails.filter((slug) => !slug)).toEqual([]);

    const trails = await trailRepository.getAll();

    expect(trails.length).toBeGreaterThanOrEqual(expectedTrails);
    expect(missingSlugs(stagingSlugs.trails, trails)).toEqual([]);
    expect(collectTrailErrors(trails)).toEqual([]);
  });

  it('fetches and validates guides from staging', async () => {
    expect(stagingSlugs.guides.length).toBeGreaterThanOrEqual(expectedGuides);
    expect(stagingSlugs.guides.filter((slug) => !slug)).toEqual([]);

    const guides = await guideRepository.getAll();

    expect(guides.length).toBeGreaterThanOrEqual(expectedGuides);
    expect(missingSlugs(stagingSlugs.guides, guides)).toEqual([]);
    expect(collectGuideErrors(guides)).toEqual([]);
  });
});
