import { describe, it, expect } from 'vitest';
import { clusterBreweries } from '../map-view';
import { Brewery } from '@/lib/types';

const testBreweries: Brewery[] = [
  {
    id: 'b1',
    slug: 'brewery-1',
    name: 'Brewery One',
    type: 'Microbrewery',
    region: 'Central',
    status: 'Open',
    address: '100 Main St',
    city: 'Baltimore',
    county: 'Baltimore City',
    state: 'MD',
    zipCode: '21201',
    phone: '410-555-0001',
    website: 'https://b1.com',
    socialLinks: {},
    coordinates: { lat: 39.2900, lng: -76.6100 },
    description: 'Test brewery 1',
    image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
    hours: [],
    structuredHours: [],
    beerStyles: ['IPA'],
    amenities: [],
    featured: false,
    lastVerified: '2025-05-01',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
  },
  {
    id: 'b2',
    slug: 'brewery-2',
    name: 'Brewery Two',
    type: 'Brewpub',
    region: 'Central',
    status: 'Seasonal',
    address: '102 Main St',
    city: 'Baltimore',
    county: 'Baltimore City',
    state: 'MD',
    zipCode: '21201',
    phone: '410-555-0002',
    website: 'https://b2.com',
    socialLinks: {},
    coordinates: { lat: 39.2905, lng: -76.6105 }, // Very close to b1
    description: 'Test brewery 2',
    image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
    hours: [],
    structuredHours: [],
    beerStyles: ['Stout'],
    amenities: [],
    featured: false,
    lastVerified: '2025-05-01',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
  },
  {
    id: 'b3',
    slug: 'brewery-3',
    name: 'Brewery Three',
    type: 'Production',
    region: 'Western',
    status: 'Permanently closed',
    address: '100 Hill Rd',
    city: 'Cumberland',
    county: 'Allegany',
    state: 'MD',
    zipCode: '21502',
    phone: '301-555-0003',
    website: 'https://b3.com',
    socialLinks: {},
    coordinates: { lat: 39.6500, lng: -78.7600 }, // Far away in Cumberland
    description: 'Test brewery 3',
    image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
    hours: [],
    structuredHours: [],
    beerStyles: ['Lager'],
    amenities: [],
    featured: false,
    lastVerified: '2025-05-01',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
  },
];

describe('clusterBreweries function', () => {
  it('clusters close breweries at zoom 7.5', () => {
    const clusters = clusterBreweries(testBreweries, 7.5);
    expect(clusters.length).toBe(2);

    const clusterOne = clusters.find((c) => c.isCluster);
    expect(clusterOne).toBeDefined();
    expect(clusterOne?.breweries.length).toBe(2);
    expect(clusterOne?.breweries.map((b) => b.id)).toEqual(['b1', 'b2']);
    expect(clusterOne?.bounds).toBeDefined();
    expect(clusterOne?.bounds?.minLat).toBe(39.2900);
    expect(clusterOne?.bounds?.maxLat).toBe(39.2905);

    const singleOne = clusters.find((c) => !c.isCluster);
    expect(singleOne).toBeDefined();
    expect(singleOne?.breweries[0].id).toBe('b3');
  });

  it('unclusters breweries at high zoom levels (>= 13) when not co-located', () => {
    const clusters = clusterBreweries(testBreweries, 13);
    expect(clusters.length).toBe(3);
    expect(clusters.every((c) => !c.isCluster)).toBe(true);
  });

  it('keeps co-located breweries as separate, fanned-out pins at high zoom', () => {
    const coLocatedBreweries: Brewery[] = [
      testBreweries[0],
      {
        ...testBreweries[1],
        id: 'co-1',
        coordinates: { lat: 39.290001, lng: -76.610001 },
      },
    ];

    const clustersAt14 = clusterBreweries(coLocatedBreweries, 14);
    expect(clustersAt14.length).toBe(2);
    expect(clustersAt14.every((cluster) => !cluster.isCluster)).toBe(true);
    expect(clustersAt14.map((cluster) => cluster.breweries[0].id)).toEqual(['b1', 'co-1']);

    // Both pins need distinct offsets, otherwise the top marker hides the other.
    const [firstOffset, secondOffset] = clustersAt14.map((cluster) => cluster.offset);
    expect(firstOffset).toBeDefined();
    expect(secondOffset).toBeDefined();
    expect(firstOffset).not.toEqual(secondOffset);

    // Offsets are visual only: the anchor stays on the brewery's real coordinates.
    expect(clustersAt14[0].center).toEqual({ lat: 39.29, lng: -76.61 });
    expect(clustersAt14[1].center).toEqual({ lat: 39.290001, lng: -76.610001 });
  });

  it('keeps Key Brewing and Monument City selectable at the 1 N Haven St shared building', () => {
    const sharedBuilding: Brewery[] = [
      {
        ...testBreweries[0],
        id: 'key-brewing-co',
        name: 'Key Brewing Co.',
        address: '1 N Haven St',
        coordinates: { lat: 39.292972, lng: -76.562202 },
      },
      {
        ...testBreweries[1],
        id: 'monument-city-brewing-co',
        name: 'Monument City Brewing Co',
        address: '1 N Haven St Ste A',
        coordinates: { lat: 39.292567, lng: -76.562127 },
      },
    ];

    // Below the uncluster zoom they collapse into a single cluster marker.
    const lowZoom = clusterBreweries(sharedBuilding, 12);
    expect(lowZoom).toHaveLength(1);
    expect(lowZoom[0].isCluster).toBe(true);

    // From MAX_CLUSTER_ZOOM up both breweries get their own pin.
    for (const zoom of [13, 15, 18]) {
      const clusters = clusterBreweries(sharedBuilding, zoom);
      expect(clusters).toHaveLength(2);
      expect(clusters.map((cluster) => cluster.breweries[0].id).sort()).toEqual([
        'key-brewing-co',
        'monument-city-brewing-co',
      ]);
      expect(clusters.every((cluster) => !cluster.isCluster)).toBe(true);
    }

    // While the pins would still overlap on screen they are fanned apart.
    for (const zoom of [13, 15]) {
      const clusters = clusterBreweries(sharedBuilding, zoom);
      expect(clusters[0].offset).toBeDefined();
      expect(clusters[1].offset).toBeDefined();
      expect(clusters[0].offset).not.toEqual(clusters[1].offset);
    }
  });

  it('fans out any overlapping same-building pair, such as RAK Brewing and Attaboy Beer', () => {
    const sagnerAve: Brewery[] = [
      {
        ...testBreweries[0],
        id: 'attaboy-beer',
        name: 'Attaboy Beer',
        address: '400 Sagner Ave Ste 400',
        coordinates: { lat: 39.412116, lng: -77.402445 },
      },
      {
        ...testBreweries[1],
        id: 'rak-brewing',
        name: 'RAK Brewing',
        address: '400 Sagner Ave Suite 200',
        coordinates: { lat: 39.412217, lng: -77.40337 },
      },
    ];

    // ~80 m apart: still only ~11 px at zoom 13 and ~22 px at zoom 14, so the
    // pins would overlap and need to be fanned out.
    for (const zoom of [13, 14]) {
      const clusters = clusterBreweries(sagnerAve, zoom);
      expect(clusters).toHaveLength(2);
      expect(clusters.every((cluster) => !cluster.isCluster)).toBe(true);
      expect(clusters[0].offset).toBeDefined();
      expect(clusters[1].offset).toBeDefined();
      expect(clusters[0].offset).not.toEqual(clusters[1].offset);
    }

    // By zoom 15 they are ~44 px apart and separate naturally without offsets.
    const at15 = clusterBreweries(sagnerAve, 15);
    expect(at15).toHaveLength(2);
    expect(at15.every((cluster) => cluster.offset === undefined)).toBe(true);
  });

  it('filters out invalid or missing coordinates before clustering', () => {
    const breweriesWithInvalid = [
      ...testBreweries,
      {
        ...testBreweries[0],
        id: 'bad-1',
        coordinates: { lat: NaN, lng: -76.61 },
      },
      {
        ...testBreweries[0],
        id: 'bad-2',
        coordinates: { lat: 100, lng: -76.61 }, // Out of bounds lat
      },
    ];

    const clusters = clusterBreweries(breweriesWithInvalid, 13);
    expect(clusters.length).toBe(3);
  });

  it('handles empty brewery arrays and single brewery arrays cleanly', () => {
    const emptyClusters = clusterBreweries([], 8);
    expect(emptyClusters).toEqual([]);

    const singleClusters = clusterBreweries([testBreweries[0]], 8);
    expect(singleClusters.length).toBe(1);
    expect(singleClusters[0].isCluster).toBe(false);
    expect(singleClusters[0].breweries[0].id).toBe('b1');
  });
});
