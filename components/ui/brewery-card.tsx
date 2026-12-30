import React from 'react';
import { SafeImage } from '@/components/ui/safe-image';
import Link from 'next/link';
import { MapPin, Clock, ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { BreweryDirectoryEntry } from '@/lib/utils/directory-brewery';
import { BreweryStatusBadge } from '@/components/ui/brewery-status-badge';
import { BreweryDirectionsAction } from '@/components/ui/brewery-directions-action';
import { AmenityBadges } from '@/components/ui/amenity-badges';
import { AddToTripButton } from '@/components/trip/add-to-trip-button';
import { toTripWaypoint } from '@/lib/trip/trip';
import { getTodayHoursSummary } from '@/lib/utils/hours';

interface BreweryCardProps {
  brewery: BreweryDirectoryEntry;
}

export function BreweryCard({ brewery }: BreweryCardProps) {
  return (
    <Card className="group overflow-hidden rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 hover:shadow-lg transition-all flex flex-col h-full">
      <div className="relative aspect-video w-full bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
        <Link
          href={`/breweries/${brewery.slug}`}
          aria-hidden="true"
          tabIndex={-1}
          className="absolute inset-0 block"
        >
          <SafeImage
            src={brewery.image}
            alt={brewery.imageAlt ?? brewery.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        </Link>
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
          <Badge variant="secondary" className="bg-zinc-900/85 hover:bg-zinc-900/85 text-white backdrop-blur-sm border-none text-[11px] font-semibold py-0.5 px-2.5">
            {brewery.type}
          </Badge>
          {brewery.featured && (
            <Badge className="bg-amber-500 hover:bg-amber-500 text-zinc-950 font-bold border-none text-[11px] py-0.5 px-2.5 shadow-sm">
              Featured
            </Badge>
          )}
        </div>
      </div>

      <CardContent className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-amber-500 transition-colors leading-snug">
              <Link
                href={`/breweries/${brewery.slug}`}
                className="rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                {brewery.name}
              </Link>
            </h3>
            <BreweryStatusBadge brewery={brewery} size="sm" />
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-300 font-medium">
            <span className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate">{brewery.city}</span>
            </span>
            <span className="flex items-center gap-1.5 min-w-0">
              <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate">{getTodayHoursSummary(brewery)}</span>
            </span>
          </div>

          <AmenityBadges amenities={brewery.amenities} max={3} />
        </div>

        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-850 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <AddToTripButton waypoint={toTripWaypoint(brewery)} variant="compact" label="Add to Trail" selectedLabel="In Trail" />
            <BreweryDirectionsAction brewery={brewery} variant="compact" size="sm" label="Directions" />
          </div>
          <Link
            href={`/breweries/${brewery.slug}`}
            className="font-bold text-amber-800 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 transition-colors inline-flex items-center gap-1 shrink-0 text-xs"
            aria-label={`View Taproom details for ${brewery.name}`}
          >
            Details
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
