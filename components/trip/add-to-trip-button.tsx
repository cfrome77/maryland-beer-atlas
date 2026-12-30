'use client';

import React, { useSyncExternalStore } from 'react';
import { Check, Plus } from 'lucide-react';
import { MAX_TRIP_WAYPOINTS, TripWaypoint } from '@/lib/trip/trip';
import {
  getTripServerSnapshot,
  getTripSnapshot,
  subscribeToTrip,
  toggleWaypoint,
} from '@/lib/trip/store';
import { trackEvent } from '@/lib/analytics/umami';
import { cn } from '@/lib/utils';

export type AddToTripVariant = 'default' | 'compact';

export interface AddToTripButtonProps {
  waypoint: TripWaypoint;
  variant?: AddToTripVariant;
  label?: string;
  selectedLabel?: string;
  className?: string;
}

export function AddToTripButton({
  waypoint,
  variant = 'default',
  label = 'Add to Trail',
  selectedLabel = 'In Trail',
  className,
}: AddToTripButtonProps) {
  const trip = useSyncExternalStore(
    subscribeToTrip,
    getTripSnapshot,
    getTripServerSnapshot
  );

  const selected = trip.some((stop) => stop.id === waypoint.id);
  const full = !selected && trip.length >= MAX_TRIP_WAYPOINTS;
  // WCAG 2.5.3: keep the visible label ("Add to Trail" / "In Trail") in the name.
  const actionLabel = `${selected ? selectedLabel : label}: ${waypoint.name}`;

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={actionLabel}
      title={
        full
          ? `Your trail already has ${MAX_TRIP_WAYPOINTS} stops`
          : actionLabel
      }
      disabled={full}
      onClick={() => {
        if (!selected) trackEvent('trail-add', { brewery: waypoint.name });
        toggleWaypoint(waypoint);
      }}
      className={cn(
        'inline-flex min-h-[32px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg border font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'compact'
          ? 'px-2.5 py-1 text-[11px]'
          : 'px-3 py-1.5 text-xs',
        selected
          ? 'border-emerald-600/40 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-900/50'
          : 'border-amber-500/40 bg-white text-amber-800 hover:border-amber-500 hover:bg-amber-50 dark:border-amber-500/30 dark:bg-zinc-950 dark:text-amber-300 dark:hover:bg-amber-950/40',
        className
      )}
    >
      {selected ? (
        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{selected ? selectedLabel : label}</span>
    </button>
  );
}
