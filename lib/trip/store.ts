import {
  TRIP_STORAGE_KEY,
  TripWaypoint,
  addTripWaypoint,
  parseTripWaypoints,
  removeTripWaypoint,
  toggleTripWaypoint,
  writeTripWaypoints,
} from './trip';

const EMPTY_TRIP: TripWaypoint[] = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined;
let cachedSnapshot: TripWaypoint[] = EMPTY_TRIP;

function notify(): void {
  listeners.forEach((listener) => listener());
}

function handleStorageEvent(event: StorageEvent): void {
  if (event.key === TRIP_STORAGE_KEY || event.key === null) notify();
}

function readRawTrip(): string | null {
  try {
    return window.localStorage.getItem(TRIP_STORAGE_KEY);
  } catch {
    return null;
  }
}

function commit(waypoints: TripWaypoint[]): void {
  if (typeof window === 'undefined') return;

  writeTripWaypoints(window.localStorage, waypoints);
  notify();
}

export function subscribeToTrip(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window !== 'undefined' && listeners.size === 1) {
    window.addEventListener('storage', handleStorageEvent);
  }

  return () => {
    listeners.delete(listener);

    if (typeof window !== 'undefined' && listeners.size === 0) {
      window.removeEventListener('storage', handleStorageEvent);
    }
  };
}

/**
 * Returns a referentially stable snapshot so useSyncExternalStore does not loop.
 */
export function getTripSnapshot(): TripWaypoint[] {
  if (typeof window === 'undefined') return EMPTY_TRIP;

  const raw = readRawTrip();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSnapshot = parseTripWaypoints(raw);
  }

  return cachedSnapshot;
}

export function getTripServerSnapshot(): TripWaypoint[] {
  return EMPTY_TRIP;
}

export function setTripWaypoints(waypoints: TripWaypoint[]): void {
  commit(waypoints);
}

export function addWaypoint(waypoint: TripWaypoint): void {
  commit(addTripWaypoint(getTripSnapshot(), waypoint));
}

export function removeWaypoint(id: string): void {
  commit(removeTripWaypoint(getTripSnapshot(), id));
}

export function toggleWaypoint(waypoint: TripWaypoint): void {
  commit(toggleTripWaypoint(getTripSnapshot(), waypoint));
}

export function clearTrip(): void {
  commit([]);
}

export function addWaypoints(waypoints: TripWaypoint[]): void {
  commit(waypoints.reduce(addTripWaypoint, getTripSnapshot()));
}

export function removeWaypoints(ids: string[]): void {
  const removed = new Set(ids);
  commit(getTripSnapshot().filter((waypoint) => !removed.has(waypoint.id)));
}

export function moveWaypoint(id: string, direction: 'up' | 'down'): void {
  const current = getTripSnapshot();
  const index = current.findIndex((waypoint) => waypoint.id === id);
  if (index === -1) return;

  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= current.length) return;

  const next = [...current];
  [next[index], next[target]] = [next[target], next[index]];
  commit(next);
}
