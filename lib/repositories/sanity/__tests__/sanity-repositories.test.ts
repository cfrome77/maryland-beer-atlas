/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  SanityBreweryRepository,
  MAP_BREWERY_PROJECTION,
  FULL_BREWERY_PROJECTION,
  MAP_BREWERIES_QUERY,
} from '../brewery';
import { SanityTrailRepository } from '../trail';
import { SanityGuideRepository } from '../guide';
import { sanityClient } from '../../../sanity/client';
import { Brewery } from '../../../types';

const canonicalBrewery: Brewery = {
  id: 'guinness-open-gate',
  slug: 'guinness-open-gate-brewery',
  name: 'Guinness Open Gate Brewery',
  type: 'Production',
  region: 'Central',
  status: 'Open',
  address: '5001 Washington Blvd',
  city: 'Halethorpe',
  county: 'Baltimore County',
  state: 'MD',
  zipCode: '21227',
  phone: '800-521-1859',
  website: 'https://www.guinnessbrewerybaltimore.com',
  socialLinks: {},
  coordinates: { lat: 39.2082, lng: -76.7118 },
  hours: [{ day: 'Thu-Sun', hours: '11am-10pm' }],
  beerStyles: ['Stout', 'Lager'],
  amenities: ['Outdoor Seating', 'Restaurant'],
  featured: true,
  lastVerified: '2025-05-10',
  verificationSource: 'Official Website',
  verificationStatus: 'Verified',
  description: 'Canonical description of Guinness Open Gate.',
  image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
};

describe('Sanity Repositories with Canonical Dataset Injection', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'test-sanity-project-id';
  });

  describe('SanityBreweryRepository', () => {
    it('should map Sanity records and merge with provided canonical dataset including hours, socialLinks, and amenities', async () => {
      (vi.spyOn(sanityClient, 'fetch') as any).mockResolvedValueOnce([
        {
          id: 'guinness-open-gate',
          breweryId: 'guinness-open-gate',
          slug: 'guinness-open-gate-brewery',
          name: 'Guinness Open Gate Brewery',
          description: 'Editorial description from Sanity.',
          highlights: ['Lawn Games', 'Historic Barrel Room'],
          atmosphere: ['Spacious'],
          featured: true,
          hours: [{ day: 'Mon-Sun', hours: '10am-10pm' }],
          socialLinks: { instagram: 'https://instagram.com/guinnessus' },
          amenities: ['Beer Garden', 'Taproom', 'Guided Tours'],
        },
      ]);

      const repo = new SanityBreweryRepository([canonicalBrewery]);
      const results = await repo.getAll();

      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('guinness-open-gate');
      expect(results[0].description).toBe('Editorial description from Sanity.');
      expect(results[0].highlights).toEqual(['Lawn Games', 'Historic Barrel Room']);
      expect(results[0].hours).toEqual([{ day: 'Mon-Sun', hours: '10am-10pm' }]);
      expect(results[0].socialLinks?.instagram).toBe('https://instagram.com/guinnessus');
      expect(results[0].amenities).toEqual(['Beer Garden', 'Taproom', 'Guided Tours']);
      expect(results[0].address).toBe('5001 Washington Blvd');
    });

    it('should fetch lightweight map view markers via getMapBreweries() using MAP_BREWERIES_QUERY', async () => {
      const fetchSpy = (vi.spyOn(sanityClient, 'fetch') as any).mockResolvedValueOnce([
        {
          id: 'guinness-open-gate',
          breweryId: 'guinness-open-gate',
          slug: 'guinness-open-gate-brewery',
          name: 'Guinness Open Gate Brewery',
          latitude: 39.2082,
          longitude: -76.7118,
          postalCode: '21227',
          featured: true,
          amenities: ['Outdoor Seating'],
          image: 'https://cdn.sanity.io/images/proj/dataset/img.jpg?auto=format&q=80',
        },
      ]);

      const repo = new SanityBreweryRepository([canonicalBrewery]);
      const mapMarkers = await repo.getMapBreweries();

      expect(fetchSpy).toHaveBeenCalledWith(MAP_BREWERIES_QUERY);
      expect(mapMarkers).toHaveLength(1);
      expect(mapMarkers[0].id).toBe('guinness-open-gate');
      expect(mapMarkers[0].latitude).toBe(39.2082);
      expect(mapMarkers[0].longitude).toBe(-76.7118);
      expect(mapMarkers[0].image).toContain('auto=format');
    });

    it('should optimize image asset delivery in GROQ projections', () => {
      expect(MAP_BREWERY_PROJECTION).toContain('auto=format');
      expect(FULL_BREWERY_PROJECTION).toContain('auto=format');
    });

    it('should filter out incomplete Sanity brewery records that do not match canonical dataset', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      (vi.spyOn(sanityClient, 'fetch') as any).mockResolvedValueOnce([
        {
          id: 'unmatched-id',
          breweryId: 'unmatched-id',
          slug: 'unmatched-brewery',
          name: 'Unmatched Brewery',
          description: 'No matching canonical facts',
        },
      ]);

      const repo = new SanityBreweryRepository([canonicalBrewery]);
      const results = await repo.getAll();

      expect(results).toHaveLength(0);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('no matching canonical brewery')
      );
    });

    it('should resolve a seed-shaped Sanity document when the canonical dataset is provided', async () => {
      (vi.spyOn(sanityClient, 'fetch') as any).mockResolvedValueOnce([
        {
          _id: 'brewery-guinness-open-gate',
          _type: 'brewery',
          breweryId: 'guinness-open-gate',
          slug: 'guinness-open-gate-brewery',
          name: 'Guinness Open Gate Brewery',
          postalCode: '21227',
          latitude: 39.2082,
          longitude: -76.7118,
          description: 'Editorial description from Sanity.',
          image: 'https://cdn.sanity.io/images/test/production/guinness.jpg?auto=format&q=80',
          highlights: ['Lawn Games', 'Historic Barrel Room'],
          atmosphere: ['Spacious'],
          hours: [{ day: 'Mon-Sun', hours: '10am-10pm' }],
          structuredHours: [{ day: 'Monday', isClosed: false, periods: [{ opens: '10:00', closes: '22:00' }] }],
          socialLinks: { instagram: 'https://instagram.com/guinnessus' },
          amenities: ['Beer Garden', 'Taproom'],
          featured: true,
          editorialRecommendations: [
            { category: 'Beer', title: 'Try the stout', notes: 'Barrel-aged selection.' },
          ],
          curatedContent: { editorNotes: 'A destination taproom.', curatedTags: ['Destination'] },
        },
      ]);

      const repo = new SanityBreweryRepository([canonicalBrewery]);
      const results = await repo.getAll();

      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        id: 'guinness-open-gate',
        type: 'Production',
        region: 'Central',
        status: 'Open',
        address: '5001 Washington Blvd',
        city: 'Halethorpe',
        county: 'Baltimore County',
        phone: '800-521-1859',
        website: 'https://www.guinnessbrewerybaltimore.com',
        coordinates: { lat: 39.2082, lng: -76.7118 },
        beerStyles: ['Stout', 'Lager'],
        lastVerified: '2025-05-10',
        verificationSource: 'Official Website',
        verificationStatus: 'Verified',
      });
      expect(results[0].description).toBe('Editorial description from Sanity.');
      expect(results[0].image).toBe(
        'https://cdn.sanity.io/images/test/production/guinness.jpg?auto=format&q=80'
      );
      expect(results[0].highlights).toEqual(['Lawn Games', 'Historic Barrel Room']);
      expect(results[0].atmosphere).toEqual(['Spacious']);
      expect(results[0].hours).toEqual([{ day: 'Mon-Sun', hours: '10am-10pm' }]);
      expect(results[0].structuredHours).toEqual([
        { day: 'Monday', isClosed: false, periods: [{ opens: '10:00', closes: '22:00' }] },
      ]);
      expect(results[0].socialLinks?.instagram).toBe('https://instagram.com/guinnessus');
      expect(results[0].amenities).toEqual(['Beer Garden', 'Taproom']);
      expect(results[0].editorialRecommendations).toHaveLength(1);
      expect(results[0].curatedContent?.editorNotes).toBe('A destination taproom.');
    });

    it('should skip a seed-shaped Sanity document and warn when no canonical dataset is provided', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      (vi.spyOn(sanityClient, 'fetch') as any).mockResolvedValueOnce([
        {
          _id: 'brewery-guinness-open-gate',
          _type: 'brewery',
          breweryId: 'guinness-open-gate',
          slug: 'guinness-open-gate-brewery',
          name: 'Guinness Open Gate Brewery',
          postalCode: '21227',
          latitude: 39.2082,
          longitude: -76.7118,
          description: 'Editorial description from Sanity.',
        },
      ]);

      const repo = new SanityBreweryRepository();
      const results = await repo.getAll();

      expect(results).toHaveLength(0);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('no matching canonical brewery')
      );
    });

    it('should skip unmatched map records with a warning instead of returning partial markers', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      (vi.spyOn(sanityClient, 'fetch') as any).mockResolvedValueOnce([
        {
          id: 'guinness-open-gate',
          breweryId: 'guinness-open-gate',
          slug: 'guinness-open-gate-brewery',
          name: 'Guinness Open Gate Brewery',
          latitude: 39.2082,
          longitude: -76.7118,
        },
        {
          id: 'unmatched-id',
          breweryId: 'unmatched-id',
          slug: 'unmatched-brewery',
          name: 'Unmatched Brewery',
          latitude: 39.1,
          longitude: -76.5,
        },
      ]);

      const repo = new SanityBreweryRepository([canonicalBrewery]);
      const markers = await repo.getMapBreweries();

      expect(markers).toHaveLength(1);
      expect(markers[0].id).toBe('guinness-open-gate');
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Unmatched Brewery')
      );
    });

    it('should fetch single brewery by slug', async () => {
      (vi.spyOn(sanityClient, 'fetch') as any).mockResolvedValueOnce([
        {
          id: 'guinness-open-gate',
          breweryId: 'guinness-open-gate',
          slug: 'guinness-open-gate-brewery',
          name: 'Guinness Open Gate Brewery',
          description: 'Detailed description.',
        },
      ]);

      const repo = new SanityBreweryRepository([canonicalBrewery]);
      const result = await repo.getBySlug('guinness-open-gate-brewery');

      expect(result).not.toBeNull();
      expect(result?.slug).toBe('guinness-open-gate-brewery');
      expect(result?.city).toBe('Halethorpe');
    });

    it('should query breweries by id and featured flags', async () => {
      (vi.spyOn(sanityClient, 'fetch') as any).mockResolvedValue([
        {
          id: 'guinness-open-gate',
          breweryId: 'guinness-open-gate',
          slug: 'guinness-open-gate-brewery',
          name: 'Guinness Open Gate Brewery',
        },
      ]);

      const repo = new SanityBreweryRepository([canonicalBrewery]);

      const byId = await repo.getById('guinness-open-gate');
      expect(byId).not.toBeNull();
      expect(byId?.id).toBe('guinness-open-gate');

      const featured = await repo.getFeatured();
      expect(featured).toHaveLength(1);
    });
  });

  describe('SanityTrailRepository', () => {
    it('should map trail records and resolve referenced breweries from canonical dataset', async () => {
      (vi.spyOn(sanityClient, 'fetch') as any).mockResolvedValueOnce([
        {
          id: 'central-trail',
          _id: 'central-trail',
          slug: 'central-maryland-trail',
          name: 'Central Maryland Beer Trail',
          description: 'Scenic trail through Central MD.',
          region: 'Central',
          distance: '25 miles',
          duration: 'Full Day',
          image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
          highlight: 'Great scenic views',
          nearbyAttractions: ['B&O Railroad Museum'],
          difficulty: 'Easy',
          breweries: [
            {
              id: 'guinness-open-gate',
              breweryId: 'guinness-open-gate',
              slug: 'guinness-open-gate-brewery',
              name: 'Guinness Open Gate Brewery',
            },
          ],
        },
      ]);

      const repo = new SanityTrailRepository([canonicalBrewery]);
      const trails = await repo.getAll();

      expect(trails).toHaveLength(1);
      expect(trails[0].slug).toBe('central-maryland-trail');
      expect(trails[0].breweries).toHaveLength(1);
      expect(trails[0].breweries[0].id).toBe('guinness-open-gate');
    });
  });

  describe('SanityGuideRepository', () => {
    it('should map travel guide records and resolve recommended stops from canonical dataset', async () => {
      (vi.spyOn(sanityClient, 'fetch') as any).mockResolvedValueOnce([
        {
          slug: 'ultimate-baltimore-beer-guide',
          title: 'Ultimate Baltimore Beer Guide',
          guideType: 'regional_guide',
          description: 'Guide to Baltimore breweries',
          author: 'Editor Staff',
          publishDate: '2025-05-15',
          region: 'Central',
          content: [
            {
              _type: 'block',
              style: 'normal',
              children: [{ _type: 'span', text: 'Welcome to Baltimore beer scene.' }],
            },
          ],
          image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
          tips: ['Arrive early on weekends'],
          recommendedStops: [
            {
              id: 'guinness-open-gate',
              breweryId: 'guinness-open-gate',
              slug: 'guinness-open-gate-brewery',
              name: 'Guinness Open Gate Brewery',
            },
          ],
        },
      ]);

      const repo = new SanityGuideRepository([canonicalBrewery]);
      const guides = await repo.getAll();

      expect(guides).toHaveLength(1);
      expect(guides[0].slug).toBe('ultimate-baltimore-beer-guide');
      expect(guides[0].recommendedStops).toHaveLength(1);
      expect(guides[0].recommendedStops[0].id).toBe('guinness-open-gate');
      expect(guides[0].content).toContain('Welcome to Baltimore beer scene.');
    });
  });
});
