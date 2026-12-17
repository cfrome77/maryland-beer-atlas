import { describe, expect, it, vi } from 'vitest';
import {
  MAX_TRIP_WAYPOINTS,
  TRIP_STORAGE_KEY,
  TripWaypoint,
  addTripWaypoint,
  buildTripMapsUrl,
  formatWaypointLocation,
  isTripWaypointSelected,
  normalizeTripWaypoints,
  parseTripWaypoints,
  readTripWaypoints,
  removeTripWaypoint,
  toTripWaypoint,
  toggleTripWaypoint,
  writeTripWaypoints,
} from '@/lib/trip/trip';

function makeWaypoint(overrides: Partial<TripWaypoint> = {}): TripWaypoint {
  return {
    id: 'flying-dog',
    slug: 'flying-dog-brewery',
    name: 'Flying Dog Brewery',
    address: '4607 Wedgewood Blvd',
    city: 'Frederick',
    zipCode: '21703',
    coordinates: { lat: 39.3621, lng: -77.4245 },
    ...overrides,
  };
}

function makeWaypoints(count: number): TripWaypoint[] {
  return Array.from({ length: count }, (_, index) =>
    makeWaypoint({
      id: `brewery-${index}`,
      slug: `brewery-${index}`,
      name: `Brewery ${index}`,
      coordinates: {
        lat: Number((39.3 + index / 100).toFixed(2)),
        lng: Number((-77.4 - index / 100).toFixed(2)),
      },
    })
  );
}

describe('trip waypoint normalization', () => {
  it('rejects non-array payloads', () => {
    expect(normalizeTripWaypoints(null)).toEqual([]);
    expect(normalizeTripWaypoints(undefined)).toEqual([]);
    expect(normalizeTripWaypoints('not-a-trip')).toEqual([]);
    expect(normalizeTripWaypoints({ id: 'one' })).toEqual([]);
  });

  it('drops malformed entries and de-duplicates by id', () => {
    const normalized = normalizeTripWaypoints([
      null,
      'nope',
      {},
      { id: 'missing-slug', name: 'No Slug' },
      { id: 'missing-name', slug: 'no-name' },
      makeWaypoint(),
      makeWaypoint({ name: 'Duplicate Flying Dog' }),
    ]);

    expect(normalized).toEqual([makeWaypoint()]);
  });

  it('keeps only verified fields and valid coordinates', () => {
    const normalized = normalizeTripWaypoints([
      {
        id: '  flying-dog  ',
        slug: ' flying-dog-brewery ',
        name: ' Flying Dog Brewery ',
        address: '   ',
        city: 'Frederick',
        zipCode: '',
        coordinates: { lat: 'nope', lng: -77.4 },
      },
    ]);

    expect(normalized).toEqual([
      { id: 'flying-dog', slug: 'flying-dog-brewery', name: 'Flying Dog Brewery', city: 'Frederick' },
    ]);
  });

  it(`caps the trip at ${MAX_TRIP_WAYPOINTS} waypoints`, () => {
    expect(normalizeTripWaypoints(makeWaypoints(15))).toHaveLength(MAX_TRIP_WAYPOINTS);
  });
});

describe('trip storage', () => {
  it('returns an empty trip for missing or corrupt data', () => {
    expect(parseTripWaypoints(null)).toEqual([]);
    expect(parseTripWaypoints('')).toEqual([]);
    expect(parseTripWaypoints('{not-json')).toEqual([]);
    expect(readTripWaypoints(undefined)).toEqual([]);
  });

  it('reads and writes waypoints through storage', () => {
    const storage = new Map<string, string>();
    const storageLike = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
    };

    writeTripWaypoints(storageLike, [makeWaypoint()]);

    expect(JSON.parse(storage.get(TRIP_STORAGE_KEY) ?? '[]')).toEqual([makeWaypoint()]);
    expect(readTripWaypoints(storageLike)).toEqual([makeWaypoint()]);
  });

  it('swallows storage failures', () => {
    const failingStorage = {
      getItem: vi.fn(() => {
        throw new Error('blocked');
      }),
      setItem: vi.fn(() => {
        throw new Error('blocked');
      }),
    };

    expect(readTripWaypoints(failingStorage)).toEqual([]);
    expect(() => writeTripWaypoints(failingStorage, [makeWaypoint()])).not.toThrow();
    expect(() => writeTripWaypoints(null, [makeWaypoint()])).not.toThrow();
  });
});

describe('trip mutations', () => {
  it('adds a waypoint once and reports selection', () => {
    const once = addTripWaypoint([], makeWaypoint());
    const twice = addTripWaypoint(once, makeWaypoint());

    expect(once).toEqual([makeWaypoint()]);
    expect(twice).toEqual([makeWaypoint()]);
    expect(isTripWaypointSelected(once, 'flying-dog')).toBe(true);
    expect(isTripWaypointSelected(once, 'other')).toBe(false);
  });

  it('ignores invalid and excess waypoints', () => {
    expect(addTripWaypoint([], { id: '', slug: '', name: '' })).toEqual([]);

    const fullTrip = makeWaypoints(MAX_TRIP_WAYPOINTS);
    expect(addTripWaypoint(fullTrip, makeWaypoint({ id: 'overflow' }))).toHaveLength(
      MAX_TRIP_WAYPOINTS
    );
  });

  it('removes and toggles waypoints', () => {
    const trip = [makeWaypoint(), makeWaypoint({ id: 'monocacy', slug: 'monocacy', name: 'Monocacy' })];

    expect(removeTripWaypoint(trip, 'flying-dog')).toEqual([trip[1]]);
    expect(toggleTripWaypoint(trip, trip[0])).toEqual([trip[1]]);
    expect(toggleTripWaypoint([trip[1]], trip[0])).toEqual([trip[1], trip[0]]);
  });

  it('builds a trip waypoint from a brewery, preferring valid coordinates', () => {
    expect(
      toTripWaypoint({
        id: 'flying-dog',
        slug: 'flying-dog-brewery',
        name: 'Flying Dog Brewery',
        address: '4607 Wedgewood Blvd',
        city: 'Frederick',
        zipCode: '21703',
        coordinates: { lat: 39.3621, lng: -77.4245 },
      })
    ).toEqual(makeWaypoint());

    expect(
      toTripWaypoint({
        id: 'no-coords',
        slug: 'no-coords',
        name: 'No Coordinates Brewery',
        coordinates: { lat: Number.NaN, lng: Number.NaN },
      })
    ).toEqual({ id: 'no-coords', slug: 'no-coords', name: 'No Coordinates Brewery' });
  });
});

describe('formatWaypointLocation', () => {
  it('prefers exact coordinates', () => {
    expect(formatWaypointLocation(makeWaypoint())).toBe('39.3621,-77.4245');
  });

  it('falls back to the verified address', () => {
    expect(
      formatWaypointLocation(makeWaypoint({ coordinates: null }))
    ).toBe('Flying Dog Brewery, 4607 Wedgewood Blvd, Frederick, MD 21703');

    expect(
      formatWaypointLocation(
        makeWaypoint({ coordinates: null, zipCode: undefined, city: undefined, address: undefined })
      )
    ).toBe('Flying Dog Brewery, MD');
  });
});

describe('buildTripMapsUrl', () => {
  it('returns null when the trip is empty', () => {
    expect(buildTripMapsUrl([])).toBeNull();
  });

  it('builds a single-stop destination link', () => {
    expect(buildTripMapsUrl([makeWaypoint()])).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=39.3621%2C-77.4245&travelmode=driving'
    );
  });

  it('builds an origin, destination, and intermediate waypoints link', () => {
    const trip = makeWaypoints(3);
    const url = buildTripMapsUrl(trip);

    expect(url).toBe(
      'https://www.google.com/maps/dir/?api=1&origin=39.3%2C-77.4&destination=39.32%2C-77.42&waypoints=39.31%2C-77.41&travelmode=driving'
    );
  });

  it('encodes address-based stops and honors the travel mode', () => {
    const url = buildTripMapsUrl(
      [
        makeWaypoint({ coordinates: null }),
        makeWaypoint({ id: 'monocacy', slug: 'monocacy', name: 'Monocacy Brewing', coordinates: null }),
      ],
      'walking'
    );

    expect(url).toBe(
      'https://www.google.com/maps/dir/?api=1&origin=Flying%20Dog%20Brewery%2C%204607%20Wedgewood%20Blvd%2C%20Frederick%2C%20MD%2021703&destination=Monocacy%20Brewing%2C%204607%20Wedgewood%20Blvd%2C%20Frederick%2C%20MD%2021703&travelmode=walking'
    );
  });

  it('caps exported stops at the Maps limit', () => {
    const url = buildTripMapsUrl(makeWaypoints(15));
    expect(url).not.toBeNull();

    const params = new URL(url!).searchParams;
    expect(params.get('origin')).toBe('39.3,-77.4');
    expect(params.get('destination')).toBe('39.39,-77.49');
    expect(params.get('waypoints')?.split('|')).toHaveLength(MAX_TRIP_WAYPOINTS - 2);
  });
});
