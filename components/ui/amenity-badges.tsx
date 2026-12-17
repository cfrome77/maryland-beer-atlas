import React from 'react';
import { getAmenityGroups, type AmenityGroupId } from '@/lib/constants/amenity-groups';
import { AMENITY_GROUP_ICONS } from '@/components/ui/amenity-icons';
import { cn } from '@/lib/utils';

export interface AmenityBadgesProps {
  amenities: readonly string[];
  max?: number;
  className?: string;
  size?: 'sm' | 'md';
}

export function AmenityBadges({
  amenities,
  max = 3,
  className,
  size = 'sm',
}: AmenityBadgesProps) {
  const groups = getAmenityGroups(amenities);
  if (groups.length === 0) return null;

  const shown = groups.slice(0, max);
  const remaining = groups.length - shown.length;

  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {shown.map((group) => {
        const Icon = AMENITY_GROUP_ICONS[group.id as AmenityGroupId];
        return (
          <span
            key={group.id}
            className={cn(
              'inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300',
              size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-xs'
            )}
            title={group.description}
          >
            <Icon className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            {group.label}
          </span>
        );
      })}
      {remaining > 0 && (
        <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">
          +{remaining} more
        </span>
      )}
    </div>
  );
}
