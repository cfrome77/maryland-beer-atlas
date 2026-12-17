/* eslint-disable @typescript-eslint/no-explicit-any */
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { slugifyCounty } from '@/app/breweries/county/[slug]/page';
import { canonicalBreweries } from '@/lib/data/mock-data';
import {
  ALL_BREWERIES_QUERY,
  BREWERY_BY_ID_QUERY,
  BREWERY_BY_SLUG_QUERY,
  FEATURED_BREWERIES_QUERY,
  MAP_BREWERIES_QUERY,
} from '@/lib/repositories/sanity/brewery';
import { generateSanitySeedDocuments } from '@/lib/sanity/seed';
import { sanityClient } from '@/lib/sanity/client';
import { ContentService } from '@/lib/services/content.service';

const originalEnv = { ...process.env };

function projectBreweryDocument(document: any) {
  return {
    id: document.breweryId,
    breweryId: document.breweryId,
    slug: document.slug?.current ?? document.slug,
    name: document.name,
    postalCode: document.postalCode,
    latitude: document.latitude,
    longitude: document.longitude,
    description: document.description,
    highlights: document.highlights,
    atmosphere: document.atmosphere,
    editorialRecommendations: document.editorialRecommendations,
    curatedContent: document.curatedContent,
    hours: document.hours,
    structuredHours: document.structuredHours,
    socialLinks: document.socialLinks,
    amenities: document.amenities,
    featured: document.featured,
  };
}

describe('production read path with seeded Sanity documents', () => {
  const seedDocuments = generateSanitySeedDocuments({ mode: 'production' });
  const breweryDocuments = seedDocuments.filter((document) => document._type === 'brewery');
  const projectedBreweries = breweryDocuments.map(projectBreweryDocument);

  let service: ContentService;

  beforeAll(() => {
    process.env.USE_MOCK_DATA = 'false';
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'test-sanity-project';
    process.env.NEXT_PUBLIC_SANITY_DATASET = 'production';
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';

    vi.spyOn(sanityClient, 'fetch').mockImplementation(async (query: string, params?: any) => {
      if (query === MAP_BREWERIES_QUERY) {
        return projectedBreweries.map((brewery) => ({ ...brewery, image: undefined })) as any;
      }
      if (query === BREWERY_BY_SLUG_QUERY) {
        return projectedBreweries.filter((brewery) => brewery.slug === params?.slug) as any;
      }
      if (query === BREWERY_BY_ID_QUERY) {
        return projectedBreweries.filter(
          (brewery) => brewery.id === params?.id || brewery.breweryId === params?.id
        ) as any;
      }
      if (query === FEATURED_BREWERIES_QUERY) {
        return projectedBreweries.filter((brewery) => brewery.featured) as any;
      }
      if (query === ALL_BREWERIES_QUERY) {
        return projectedBreweries as any;
      }
      return [] as any;
    });

    service = new ContentService();
  });

  afterAll(() => {
    vi.restoreAllMocks();
    process.env = originalEnv;
  });

  it('returns every canonical brewery from seed-shaped Sanity documents', async () => {
    const breweries = await service.breweries.getAll();

    expect(breweries).toHaveLength(canonicalBreweries.length);
    expect(breweries.length).toBeGreaterThan(0);
  });

  it('verifies a known brewery by slug', async () => {
    const brewery = await service.breweries.getBySlug('flying-dog-brewery');

    expect(brewery).not.toBeNull();
    expect(brewery).toMatchObject({
      id: 'flying-dog',
      name: 'Flying Dog Brewery',
      address: '4607 Wedgewood Blvd',
      city: 'Frederick',
      county: 'Frederick',
      status: 'Open',
    });
    expect(brewery?.lastVerified).toBeTruthy();
    expect(brewery?.verificationStatus).toBeTruthy();
  });

  it('resolves every canonical brewery slug without a placeholder or 404', async () => {
    for (const canonical of canonicalBreweries) {
      const brewery = await service.breweries.getBySlug(canonical.slug);

      expect(brewery, `missing detail page for ${canonical.slug}`).not.toBeNull();
      expect(brewery?.id).toBe(canonical.id);
    }
  });

  it('resolves the Baltimore City county page dataset', async () => {
    const breweries = await service.breweries.getAll();
    const baltimoreCity = breweries.filter(
      (brewery) => slugifyCounty(brewery.county) === 'baltimore-city'
    );

    expect(baltimoreCity.length).toBeGreaterThan(0);
    expect(baltimoreCity.every((brewery) => brewery.county === 'Baltimore City')).toBe(true);
  });

  it('resolves a county page dataset for a known county', async () => {
    const breweries = await service.breweries.getAll();
    const knownBrewery = breweries.find((brewery) => brewery.slug === 'flying-dog-brewery');

    expect(knownBrewery?.county).toBe('Frederick');

    const countySlug = slugifyCounty(knownBrewery!.county);
    const countyBreweries = breweries.filter(
      (brewery) => slugifyCounty(brewery.county) === countySlug
    );

    expect(countySlug).toBe('frederick');
    expect(countyBreweries.length).toBeGreaterThan(0);
    expect(countyBreweries.every((brewery) => brewery.county === knownBrewery!.county)).toBe(true);
  });
});
