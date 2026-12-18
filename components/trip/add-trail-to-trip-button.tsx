'use client';

import React, { useSyncExternalStore } from 'react';
import { Check, Route } from 'lucide-react';
import { TripWaypoint } from '@/lib/trip/trip';
import {
  addWaypoints,
  getTripServerSnapshot,
  getTripSnapshot,
  removeWaypoints,
  subscribeToTrip,
} from '@/lib/trip/store';
import { cn } from '@/lib/utils';

export interface AddTrailToTripButtonProps {
  trailName: string;
  waypoints: TripWaypoint[];
  className?: string;
}

export function AddTrailToTripButton({
  trailName,
  waypoints,
  className,
}: AddTrailToTripButtonProps) {
  const trip = useSyncExternalStore(
    subscribeToTrip,
    getTripSnapshot,
    getTripServerSnapshot
  );

  const selectedIds = new Set(trip.map((waypoint) => waypoint.id));
  const allSelected =
    waypoints.length > 0 && waypoints.every((waypoint) => selectedIds.has(waypoint.id));

  // WCAG 2.5.3: keep the visible label ("Add all stops" / "All stops added") in the name.
  const actionLabel = `${allSelected ? 'All stops added' : 'Add all stops'}: ${trailName}`;

  const handleClick = () => {
    if (allSelected) {
      removeWaypoints(waypoints.map((waypoint) => waypoint.id));
      return;
    }

    addWaypoints(waypoints);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={waypoints.length === 0}
      aria-pressed={allSelected}
      aria-label={actionLabel}
      className={cn(
        'inline-flex min-h-[36px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-bold shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-50',
        allSelected
          ? 'border-emerald-600/40 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-900/50'
          : 'border-amber-500/40 bg-white text-amber-800 hover:border-amber-500 hover:bg-amber-50 dark:border-amber-500/30 dark:bg-zinc-950 dark:text-amber-300 dark:hover:bg-amber-950/40',
        className
      )}
    >
      {allSelected ? (
        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <Route className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{allSelected ? 'All stops added' : 'Add all stops'}</span>
    </button>
  );
}
