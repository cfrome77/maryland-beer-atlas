/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ContentService } from '../content.service';
import { MockBreweryRepository, MockTrailRepository, MockGuideRepository } from '../../repositories/mock';
import { SanityBreweryRepository } from '../../repositories/sanity/brewery';
import { SanityTrailRepository } from '../../repositories/sanity/trail';
import { SanityGuideRepository } from '../../repositories/sanity/guide';
import { sanityClient } from '../../sanity/client';

const seedShapedBrewery = {
  _id: 'brewery-flying-dog',
  _type: 'brewery',
  breweryId: 'flying-dog',
  slug: 'flying-dog-brewery',
  name: 'Flying Dog Brewery',
  postalCode: '21703',
  latitude: 39.3621,
  longitude: -77.4245,
  description: 'Editorial description from Sanity.',
  highlights: ['Iconic label art'],
  atmosphere: ['Lively taproom'],
  hours: [{ day: 'Mon-Sun', hours: '12pm-8pm' }],
  socialLinks: { instagram: 'https://instagram.com/flyingdogbrewery' },
  amenities: ['Taproom', 'Beer Garden'],
  featured: true,
};

describe('ContentService Repository Selection & Production Safety', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('selects Sanity repositories in production mode (when USE_MOCK_DATA is not true)', () => {
    delete process.env.USE_MOCK_DATA;
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'real-sanity-project-id';

    const service = new ContentService();

    expect(service.breweries).toBeInstanceOf(SanityBreweryRepository);
    expect(service.breweries).not.toBeInstanceOf(MockBreweryRepository);

    expect(service.trails).toBeInstanceOf(SanityTrailRepository);
    expect(service.trails).not.toBeInstanceOf(MockTrailRepository);

    expect(service.guides).toBeInstanceOf(SanityGuideRepository);
    expect(service.guides).not.toBeInstanceOf(MockGuideRepository);
  });

  it('gracefully falls back to mock data when Sanity is unconfigured in production mode', async () => {
    delete process.env.USE_MOCK_DATA;
    delete process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;

    const service = new ContentService();

    expect(service.breweries).toBeInstanceOf(SanityBreweryRepository);

    const breweries = await service.breweries.getAll();
    expect(breweries.length).toBeGreaterThan(0);

    const trails = await service.trails.getAll();
    expect(trails.length).toBeGreaterThan(0);

    const guides = await service.guides.getAll();
    expect(guides.length).toBeGreaterThan(0);
  });

  it('selects Mock repositories ONLY when USE_MOCK_DATA is explicitly set to true', () => {
    process.env.USE_MOCK_DATA = 'true';

    const service = new ContentService();

    expect(service.breweries).toBeInstanceOf(MockBreweryRepository);
    expect(service.trails).toBeInstanceOf(MockTrailRepository);
    expect(service.guides).toBeInstanceOf(MockGuideRepository);
  });

  it('merges canonical facts into seed-shaped Sanity documents across every brewery read path', async () => {
    delete process.env.USE_MOCK_DATA;
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'real-sanity-project-id';

    const fetchSpy = vi
      .spyOn(sanityClient, 'fetch')
      .mockResolvedValue([seedShapedBrewery] as any);

    const service = new ContentService();

    const all = await service.breweries.getAll();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({
      id: 'flying-dog',
      type: 'Production',
      region: 'Central',
      status: 'Open',
      address: '4607 Wedgewood Blvd',
      city: 'Frederick',
      county: 'Frederick',
      zipCode: '21703',
      coordinates: { lat: 39.3621, lng: -77.4245 },
      beerStyles: expect.arrayContaining(['IPA']),
      lastVerified: expect.any(String),
      verificationStatus: expect.any(String),
    });
    expect(all[0].description).toBe('Editorial description from Sanity.');
    expect(all[0].highlights).toEqual(['Iconic label art']);
    expect(all[0].hours).toEqual([{ day: 'Mon-Sun', hours: '12pm-8pm' }]);
    expect(all[0].socialLinks?.instagram).toBe('https://instagram.com/flyingdogbrewery');
    expect(all[0].amenities).toEqual(['Taproom', 'Beer Garden']);

    const mapMarkers = await service.breweries.getMapBreweries?.();
    expect(mapMarkers).toHaveLength(1);
    expect(mapMarkers?.[0]).toMatchObject({
      id: 'flying-dog',
      slug: 'flying-dog-brewery',
      latitude: 39.3621,
      longitude: -77.4245,
      postalCode: '21703',
    });

    const bySlug = await service.breweries.getBySlug('flying-dog-brewery');
    expect(bySlug?.id).toBe('flying-dog');
    expect(bySlug?.county).toBe('Frederick');

    const byId = await service.breweries.getById('flying-dog');
    expect(byId?.slug).toBe('flying-dog-brewery');
    expect(byId?.website).toBe('https://www.flyingdogbrewery.com');

    const featured = await service.breweries.getFeatured();
    expect(featured).toHaveLength(1);
    expect(featured[0].id).toBe('flying-dog');

    expect(fetchSpy).toHaveBeenCalled();
  });

  it('passes the canonical dataset to trail and guide repositories', async () => {
    delete process.env.USE_MOCK_DATA;
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'real-sanity-project-id';

    vi.spyOn(sanityClient, 'fetch').mockImplementation(async (query: string) => {
      if (query.includes('_type == "trail"')) {
        return [
          {
            id: 'frederick-trail',
            _id: 'trail-frederick-trail',
            slug: 'frederick-trail',
            name: 'Frederick Trail',
            description: 'A walkable Frederick trail.',
            region: 'Central',
            trailType: 'walkable_loop',
            distance: '2 miles',
            duration: 'Half Day',
            image: '/images/trail-placeholder.svg',
            highlight: 'Historic downtown',
            nearbyAttractions: ['Baker Park'],
            difficulty: 'Easy',
            breweries: [seedShapedBrewery],
          },
        ] as any;
      }
      if (query.includes('_type == "guide"')) {
        return [
          {
            slug: 'flying-dog-guide',
            title: 'Flying Dog Guide',
            guideType: 'brewery_guide',
            description: 'A guide to Flying Dog.',
            author: 'Editorial Staff',
            publishDate: '2026-01-01',
            region: 'Central',
            content: 'Guide content',
            image: '/images/guide-placeholder.svg',
            tips: [],
            recommendedStops: [seedShapedBrewery],
          },
        ] as any;
      }
      return [];
    });

    const service = new ContentService();

    const trails = await service.trails.getAll();
    expect(trails).toHaveLength(1);
    expect(trails[0].breweries[0].id).toBe('flying-dog');
    expect(trails[0].stops[0].brewery.address).toBe('4607 Wedgewood Blvd');

    const guides = await service.guides.getAll();
    expect(guides).toHaveLength(1);
    expect(guides[0].recommendedStops[0].id).toBe('flying-dog');
    expect(guides[0].recommendedStops[0].county).toBe('Frederick');
  });
});
