import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  TRIP_STORAGE_KEY,
  TripWaypoint,
} from '@/lib/trip/trip';
import {
  addWaypoint,
  addWaypoints,
  clearTrip,
  getTripServerSnapshot,
  getTripSnapshot,
  removeWaypoint,
  removeWaypoints,
  setTripWaypoints,
  subscribeToTrip,
  toggleWaypoint,
} from '@/lib/trip/store';

const flyingDog: TripWaypoint = {
  id: 'flying-dog',
  slug: 'flying-dog-brewery',
  name: 'Flying Dog Brewery',
  city: 'Frederick',
  coordinates: { lat: 39.3621, lng: -77.4245 },
};

const monocacy: TripWaypoint = {
  id: 'monocacy',
  slug: 'monocacy-brewing-company',
  name: 'Monocacy Brewing Company',
  city: 'Frederick',
  coordinates: { lat: 39.4105, lng: -77.4381 },
};

function readStoredTrip(): TripWaypoint[] {
  return JSON.parse(window.localStorage.getItem(TRIP_STORAGE_KEY) ?? '[]');
}

describe('trip client store', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns an empty trip on the server', () => {
    expect(getTripServerSnapshot()).toEqual([]);
  });

  it('returns a stable snapshot until storage changes', () => {
    setTripWaypoints([flyingDog]);
    const first = getTripSnapshot();

    expect(getTripSnapshot()).toBe(first);
    expect(first).toEqual([flyingDog]);

    setTripWaypoints([flyingDog, monocacy]);
    expect(getTripSnapshot()).not.toBe(first);
    expect(getTripSnapshot()).toEqual([flyingDog, monocacy]);
  });

  it('adds, toggles, and removes individual waypoints', () => {
    addWaypoint(flyingDog);
    expect(readStoredTrip()).toEqual([flyingDog]);

    toggleWaypoint(flyingDog);
    expect(readStoredTrip()).toEqual([]);

    toggleWaypoint(monocacy);
    expect(readStoredTrip()).toEqual([monocacy]);

    removeWaypoint('monocacy');
    expect(readStoredTrip()).toEqual([]);
  });

  it('adds and removes batches of waypoints', () => {
    addWaypoints([flyingDog, monocacy]);
    expect(readStoredTrip()).toEqual([flyingDog, monocacy]);

    removeWaypoints(['flying-dog']);
    expect(readStoredTrip()).toEqual([monocacy]);

    clearTrip();
    expect(readStoredTrip()).toEqual([]);
  });

  it('notifies subscribers and stops after unsubscribe', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToTrip(listener);

    addWaypoint(flyingDog);
    expect(listener).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new StorageEvent('storage', { key: TRIP_STORAGE_KEY }));
    expect(listener).toHaveBeenCalledTimes(2);

    window.dispatchEvent(new StorageEvent('storage', { key: 'unrelated-key' }));
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    addWaypoint(monocacy);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('survives localStorage read failures', () => {
    const getItem = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('blocked');
      });

    expect(() => getTripSnapshot()).not.toThrow();

    getItem.mockRestore();
  });
});
