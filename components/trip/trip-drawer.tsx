'use client';

import React, { useEffect, useId, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  MapPin,
  Navigation,
  Plus,
  Route,
  Trash2,
  X,
} from 'lucide-react';
import { buildTripMapsUrl, MAX_TRIP_WAYPOINTS } from '@/lib/trip/trip';
import { TRIP_DRAWER_OPEN_EVENT } from '@/lib/trip/drawer';
import {
  clearTrip,
  getTripServerSnapshot,
  getTripSnapshot,
  moveWaypoint,
  removeWaypoint,
  subscribeToTrip,
} from '@/lib/trip/store';

export function TripDrawer() {
  const trip = useSyncExternalStore(
    subscribeToTrip,
    getTripSnapshot,
    getTripServerSnapshot
  );
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    const handleOpen = () => setOpen(true);
    window.addEventListener(TRIP_DRAWER_OPEN_EVENT, handleOpen);
    return () => window.removeEventListener(TRIP_DRAWER_OPEN_EVENT, handleOpen);
  }, []);

  if (trip.length === 0 && !open) return null;

  const mapsUrl = buildTripMapsUrl(trip);
  const stopLabel = trip.length === 1 ? 'stop' : 'stops';
  const atCapacity = trip.length >= MAX_TRIP_WAYPOINTS;

  return (
    <div
      className="fixed inset-x-4 bottom-4 z-40 flex flex-col items-end gap-3 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-96"
      data-testid="trip-drawer"
    >
      {open && (
        <section
          id={panelId}
          aria-label="Custom trail planner"
          className="flex max-h-[75vh] w-full flex-col gap-4 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl dark:border-zinc-800 dark:bg-zinc-950"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                <Route className="h-4 w-4 text-amber-500" aria-hidden="true" />
                My Custom Trail
              </h2>
              <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                {trip.length} of {MAX_TRIP_WAYPOINTS} stops selected
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close trail planner"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {trip.length === 0 ? (
            <div className="space-y-3 rounded-xl border border-dashed border-zinc-300 p-4 text-center dark:border-zinc-700">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Your trail is empty. Add breweries from the directory, the map, a
                curated trail, or a guide.
              </p>
              <Link
                href="/breweries"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-zinc-950 transition-colors hover:bg-amber-600"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Find breweries
              </Link>
            </div>
          ) : (
            <ol className="space-y-2 overflow-y-auto pr-1">
              {trip.map((waypoint, index) => (
                <li
                  key={waypoint.id}
                  className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 text-[11px] font-extrabold text-zinc-950"
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {waypoint.name}
                    </p>
                    {waypoint.city && (
                      <p className="flex items-center gap-1 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                        <MapPin className="h-3 w-3 shrink-0 text-amber-500" aria-hidden="true" />
                        {waypoint.city}, MD
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => moveWaypoint(waypoint.id, 'up')}
                      disabled={index === 0}
                      aria-label={`Move ${waypoint.name} earlier in the trail`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-200 hover:text-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveWaypoint(waypoint.id, 'down')}
                      disabled={index === trip.length - 1}
                      aria-label={`Move ${waypoint.name} later in the trail`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-200 hover:text-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeWaypoint(waypoint.id)}
                      aria-label={`Remove ${waypoint.name} from trail`}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {atCapacity && (
            <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
              Google Maps supports up to {MAX_TRIP_WAYPOINTS} stops per route.
            </p>
          )}

          <div className="flex flex-col gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
            {mapsUrl ? (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${trip.length}-stop trail in Google Maps`}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-extrabold text-zinc-950 shadow-sm transition-colors hover:bg-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                Export to Maps
              </a>
            ) : (
              <span className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-dashed border-zinc-300 px-4 py-2 text-sm font-bold text-zinc-400 dark:border-zinc-700">
                Add a stop to export
              </span>
            )}
            <button
              type="button"
              onClick={clearTrip}
              className="inline-flex min-h-[32px] cursor-pointer items-center justify-center rounded-lg text-xs font-bold text-zinc-500 transition-colors hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-zinc-400 dark:hover:text-red-400"
            >
              Clear trail
            </button>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        title={`My Trail ${trip.length} ${stopLabel} — ${open ? 'hide' : 'open'} trail planner`}
        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-zinc-900 px-4 py-2 text-sm font-extrabold text-white shadow-lg transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 md:hidden dark:bg-amber-500 dark:text-zinc-950 dark:hover:bg-amber-400"
      >
        <Route className="h-4 w-4" aria-hidden="true" />
        My Trail{' '}
        <span
          aria-hidden="true"
          className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-extrabold text-zinc-950 dark:bg-zinc-950 dark:text-amber-400"
        >
          {trip.length}
        </span>
        <span className="sr-only">
          {' '}
          {trip.length} {stopLabel} saved — {open ? 'hide' : 'open'} trail planner
        </span>
      </button>
    </div>
  );
}
