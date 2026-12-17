import { describe, expect, it } from 'vitest';
import { filterBreweries } from '../filter-breweries';
import type { Brewery } from '../../types';

function brewery(overrides: Partial<Brewery> & Pick<Brewery, 'id' | 'name'>): Brewery {
  return {
    slug: overrides.id,
    type: 'Microbrewery',
    region: 'Central',
    status: 'Open',
    address: '1 Main St',
    city: 'Frederick',
    county: 'Frederick',
    state: 'MD',
    zipCode: '21701',
    phone: '301-555-0100',
    website: 'https://example.com',
    socialLinks: {},
    coordinates: { lat: 39.41, lng: -77.41 },
    hours: [],
    beerStyles: ['IPA'],
    amenities: [],
    featured: false,
    lastVerified: '2026-12-01',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
    description: 'A Maryland brewery.',
    image: 'https://example.com/brewery.jpg',
    ...overrides,
  };
}

const breweries = [
  brewery({
    id: 'food-outdoor',
    name: 'Food and Patio',
    amenities: ['Food Trucks', 'Outdoor Patio', 'Dog Friendly'],
    city: 'Frederick',
  }),
  brewery({
    id: 'outdoor-only',
    name: 'Patio Only',
    amenities: ['Outdoor Seating'],
    city: 'Baltimore',
    county: 'Baltimore City',
    region: 'Capital',
  }),
  brewery({
    id: 'family-tours',
    name: 'Family Tours',
    amenities: ['Kid Friendly', 'Brewery Tours'],
    city: 'Berlin',
    county: 'Worcester',
    region: 'Eastern Shore',
  }),
];

describe('filterBreweries visitor needs and city', () => {
  it('matches every selected visitor need using consolidated amenity groups', () => {
    const result = filterBreweries(breweries, {
      amenityGroups: ['food', 'dog-friendly'],
    });

    expect(result.map((b) => b.id)).toEqual(['food-outdoor']);
  });

  it('matches a need when any raw amenity in the group is present', () => {
    const result = filterBreweries(breweries, { amenityGroups: ['outdoor'] });

    expect(result.map((b) => b.id)).toEqual(['food-outdoor', 'outdoor-only']);
  });

  it('supports multiple needs from different groups', () => {
    const result = filterBreweries(breweries, {
      amenityGroups: ['family-friendly', 'tours'],
    });

    expect(result.map((b) => b.id)).toEqual(['family-tours']);
  });

  it('falls back to an exact raw amenity for legacy bookmarked values', () => {
    const result = filterBreweries(breweries, {
      amenityGroups: ['Dog Friendly'],
    });

    expect(result.map((b) => b.id)).toEqual(['food-outdoor']);
  });

  it('filters by city case-insensitively', () => {
    const result = filterBreweries(breweries, { city: 'baltimore' });

    expect(result.map((b) => b.id)).toEqual(['outdoor-only']);
  });

  it('combines city and visitor need filters', () => {
    const result = filterBreweries(breweries, {
      city: 'Frederick',
      amenityGroups: ['outdoor'],
    });

    expect(result.map((b) => b.id)).toEqual(['food-outdoor']);
  });
});
