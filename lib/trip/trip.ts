import { Brewery, Coordinates } from '../types';
import { hasValidCoordinates } from '../utils/directions';

export const TRIP_STORAGE_KEY = 'mba-trip-waypoints';

// Google Maps accepts an origin, a destination, and up to nine intermediate waypoints.
export const MAX_TRIP_WAYPOINTS = 10;

export type TripTravelMode = 'driving' | 'walking' | 'bicycling' | 'transit';

export interface TripWaypoint {
  id: string;
  slug: string;
  name: string;
  address?: string;
  city?: string;
  zipCode?: string;
  coordinates?: Coordinates | null;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function readCoordinates(value: unknown): Coordinates | undefined {
  if (!isRecord(value)) return undefined;

  const candidate: Coordinates = {
    lat: typeof value.lat === 'number' ? value.lat : Number.NaN,
    lng: typeof value.lng === 'number' ? value.lng : Number.NaN,
  };

  return hasValidCoordinates(candidate) ? candidate : undefined;
}

/**
 * Validates and de-duplicates untrusted waypoint data (for example, localStorage
 * contents written by an older app version) into a bounded, safe list.
 */
export function normalizeTripWaypoints(value: unknown): TripWaypoint[] {
  if (!Array.isArray(value)) return [];

  const waypoints: TripWaypoint[] = [];
  const seen = new Set<string>();

  for (const entry of value) {
    if (!isRecord(entry)) continue;

    const id = readString(entry.id);
    const slug = readString(entry.slug);
    const name = readString(entry.name);
    if (!id || !slug || !name || seen.has(id)) continue;

    const waypoint: TripWaypoint = { id, slug, name };
    const address = readString(entry.address);
    const city = readString(entry.city);
    const zipCode = readString(entry.zipCode);
    const coordinates = readCoordinates(entry.coordinates);

    if (address) waypoint.address = address;
    if (city) waypoint.city = city;
    if (zipCode) waypoint.zipCode = zipCode;
    if (coordinates) waypoint.coordinates = coordinates;

    waypoints.push(waypoint);
    seen.add(id);

    if (waypoints.length >= MAX_TRIP_WAYPOINTS) break;
  }

  return waypoints;
}

export function parseTripWaypoints(raw: string | null | undefined): TripWaypoint[] {
  if (!raw) return [];

  try {
    return normalizeTripWaypoints(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function readTripWaypoints(storage?: StorageLike | null): TripWaypoint[] {
  if (!storage) return [];

  try {
    return parseTripWaypoints(storage.getItem(TRIP_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function writeTripWaypoints(
  storage: StorageLike | null | undefined,
  waypoints: TripWaypoint[]
): void {
  if (!storage) return;

  try {
    storage.setItem(TRIP_STORAGE_KEY, JSON.stringify(normalizeTripWaypoints(waypoints)));
  } catch {
    // Storage can be unavailable in private browsing or when blocked by the browser.
  }
}

export function toTripWaypoint(
  brewery: Partial<Brewery> & { id: string; slug: string; name: string }
): TripWaypoint {
  const waypoint: TripWaypoint = {
    id: brewery.id,
    slug: brewery.slug,
    name: brewery.name,
  };

  if (brewery.address) waypoint.address = brewery.address;
  if (brewery.city) waypoint.city = brewery.city;
  if (brewery.zipCode) waypoint.zipCode = brewery.zipCode;
  if (hasValidCoordinates(brewery.coordinates)) {
    waypoint.coordinates = {
      lat: brewery.coordinates.lat,
      lng: brewery.coordinates.lng,
    };
  }

  return waypoint;
}

export function isTripWaypointSelected(
  waypoints: TripWaypoint[],
  id: string
): boolean {
  return normalizeTripWaypoints(waypoints).some((waypoint) => waypoint.id === id);
}

export function addTripWaypoint(
  waypoints: TripWaypoint[],
  waypoint: TripWaypoint
): TripWaypoint[] {
  const current = normalizeTripWaypoints(waypoints);
  const [next] = normalizeTripWaypoints([waypoint]);

  if (!next || current.some((existing) => existing.id === next.id)) return current;
  if (current.length >= MAX_TRIP_WAYPOINTS) return current;

  return [...current, next];
}

export function removeTripWaypoint(
  waypoints: TripWaypoint[],
  id: string
): TripWaypoint[] {
  return normalizeTripWaypoints(waypoints).filter((waypoint) => waypoint.id !== id);
}

export function toggleTripWaypoint(
  waypoints: TripWaypoint[],
  waypoint: TripWaypoint
): TripWaypoint[] {
  return isTripWaypointSelected(waypoints, waypoint.id)
    ? removeTripWaypoint(waypoints, waypoint.id)
    : addTripWaypoint(waypoints, waypoint);
}

/**
 * Formats a waypoint for the Google Maps directions URL, preferring exact
 * coordinates and falling back to the verified street address.
 */
export function formatWaypointLocation(waypoint: TripWaypoint): string {
  if (hasValidCoordinates(waypoint.coordinates)) {
    return `${waypoint.coordinates.lat},${waypoint.coordinates.lng}`;
  }

  return [
    waypoint.name,
    waypoint.address,
    waypoint.city,
    waypoint.zipCode ? `MD ${waypoint.zipCode}` : 'MD',
  ]
    .filter(Boolean)
    .join(', ');
}

/**
 * Builds a multi-stop Google Maps directions URL from the trip waypoints.
 * Returns null when there is nothing to navigate to.
 */
export function buildTripMapsUrl(
  waypoints: TripWaypoint[],
  travelMode: TripTravelMode = 'driving'
): string | null {
  const stops = normalizeTripWaypoints(waypoints).map(formatWaypointLocation);
  if (stops.length === 0) return null;

  const params = ['api=1'];

  if (stops.length === 1) {
    params.push(`destination=${encodeURIComponent(stops[0])}`);
  } else {
    params.push(`origin=${encodeURIComponent(stops[0])}`);
    params.push(`destination=${encodeURIComponent(stops[stops.length - 1])}`);

    const intermediateStops = stops.slice(1, -1);
    if (intermediateStops.length > 0) {
      params.push(
        `waypoints=${intermediateStops.map((stop) => encodeURIComponent(stop)).join('|')}`
      );
    }
  }

  params.push(`travelmode=${travelMode}`);

  return `https://www.google.com/maps/dir/?${params.join('&')}`;
}
