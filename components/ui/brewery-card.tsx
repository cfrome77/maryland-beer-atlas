import React from 'react';
import { SafeImage } from '@/components/ui/safe-image';
import Link from 'next/link';
import { MapPin, ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Brewery } from '@/lib/types';
import { BreweryStatusBadge, BreweryFreshnessBadge } from '@/components/ui/brewery-status-badge';
import { BreweryDirectionsAction } from '@/components/ui/brewery-directions-action';
import { AddToTripButton } from '@/components/trip/add-to-trip-button';
import { toTripWaypoint } from '@/lib/trip/trip';

interface BreweryCardProps {
  brewery: Brewery;
}

export function BreweryCard({ brewery }: BreweryCardProps) {
  return (
    <Card className="group overflow-hidden rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 hover:shadow-lg transition-all flex flex-col h-full">
      {/* Image container */}
      <div className="relative aspect-video w-full bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
        <SafeImage
          src={brewery.image}
          alt={brewery.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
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
        <div className="absolute top-3 right-3 z-10">
          <BreweryStatusBadge brewery={brewery} size="sm" />
        </div>
      </div>

      {/* Content wrapper */}
      <CardContent className="p-6 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              {brewery.region} Region
            </span>
            <BreweryFreshnessBadge brewery={brewery} size="sm" />
          </div>

          <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-amber-500 transition-colors leading-snug">
            {brewery.name}
          </h3>

          <div className="pt-0.5">
            <BreweryStatusBadge brewery={brewery} size="sm" showDetail={true} />
          </div>

          <p className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed line-clamp-2">
            {brewery.description}
          </p>
        </div>

        {/* Footer info within CardContent */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-850 flex flex-wrap items-center justify-between text-xs mt-auto gap-2">
          <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300 font-medium min-w-0">
            <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate">{brewery.city}</span>
          </span>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            <AddToTripButton waypoint={toTripWaypoint(brewery)} variant="compact" />
            <BreweryDirectionsAction brewery={brewery} variant="compact" size="sm" label="Directions" />
            <Link
              href={`/breweries/${brewery.slug}`}
              className="font-bold text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 transition-colors inline-flex items-center gap-1 shrink-0"
              aria-label={`View Taproom details for ${brewery.name}`}
            >
              View Taproom
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
