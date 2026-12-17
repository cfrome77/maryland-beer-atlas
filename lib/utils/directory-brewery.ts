import type { BeerTrail, Brewery } from '../types';

/**
 * Minimal brewery shape serialized to the directory client component.
 *
 * The directory cards and filters only need identity, location, card copy,
 * hours, and amenity/style data. Editorial and audit metadata (verification
 * sources, field notes, highlights, social links, and so on) stays on the
 * server, which keeps the `/breweries` RSC payload small.
 */
export type BreweryDirectoryEntry = Pick<
  Brewery,
  | 'id'
  | 'slug'
  | 'name'
  | 'type'
  | 'region'
  | 'status'
  | 'address'
  | 'city'
  | 'county'
  | 'zipCode'
  | 'coordinates'
  | 'beerStyles'
  | 'amenities'
  | 'featured'
  | 'lastVerified'
  | 'description'
  | 'image'
  | 'imageAlt'
  | 'imageCredit'
  | 'imageLicense'
  | 'imageLicenseUrl'
  | 'imageSourceUrl'
  | 'imageIsRepresentative'
  | 'structuredHours'
  | 'holidayExceptions'
>;

export function toDirectoryEntry(brewery: Brewery): BreweryDirectoryEntry {
  return {
    id: brewery.id,
    slug: brewery.slug,
    name: brewery.name,
    type: brewery.type,
    region: brewery.region,
    status: brewery.status,
    address: brewery.address,
    city: brewery.city,
    county: brewery.county,
    zipCode: brewery.zipCode,
    coordinates: brewery.coordinates,
    beerStyles: brewery.beerStyles,
    amenities: brewery.amenities,
    featured: brewery.featured,
    lastVerified: brewery.lastVerified,
    description: brewery.description,
    image: brewery.image,
    imageAlt: brewery.imageAlt ?? null,
    imageCredit: brewery.imageCredit ?? null,
    imageLicense: brewery.imageLicense ?? null,
    imageLicenseUrl: brewery.imageLicenseUrl ?? null,
    imageSourceUrl: brewery.imageSourceUrl ?? null,
    imageIsRepresentative: brewery.imageIsRepresentative ?? null,
    structuredHours: brewery.structuredHours ?? null,
    holidayExceptions: brewery.holidayExceptions ?? null,
  };
}

export function toDirectoryEntries(breweries: Brewery[]): BreweryDirectoryEntry[] {
  return breweries.map(toDirectoryEntry);
}

/**
 * Trail identity plus the brewery keys used by the directory's trail filter.
 * Avoids serializing full brewery and stop objects for every trail.
 */
export interface DirectoryTrail {
  id: string;
  slug: string;
  name: string;
  stopCount: number;
  breweryKeys: string[];
}

export function toDirectoryTrail(trail: BeerTrail): DirectoryTrail {
  const keys = new Set<string>();
  const stops = Array.isArray(trail.stops) ? trail.stops.map((stop) => stop.brewery) : [];
  const breweries = Array.isArray(trail.breweries) ? trail.breweries : [];

  for (const brewery of [...stops, ...breweries]) {
    if (brewery?.id) keys.add(brewery.id);
    if (brewery?.slug) keys.add(brewery.slug);
  }

  return {
    id: trail.id,
    slug: trail.slug,
    name: trail.name,
    stopCount: trail.stops?.length || trail.breweries?.length || 0,
    breweryKeys: Array.from(keys),
  };
}

export function toDirectoryTrails(trails: BeerTrail[]): DirectoryTrail[] {
  return trails.map(toDirectoryTrail);
}
