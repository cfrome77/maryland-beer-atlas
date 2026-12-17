'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { AMENITY_GROUPS, type AmenityGroupId } from '@/lib/constants/amenity-groups';
import { AMENITY_GROUP_ICONS } from '@/components/ui/amenity-icons';
import { cn } from '@/lib/utils';

export interface AmenityNeedChipsProps {
  selected: string[];
  onChange: (selected: string[]) => void;
  className?: string;
  compact?: boolean;
  showLabel?: boolean;
}

export function AmenityNeedChips({
  selected,
  onChange,
  className,
  compact = false,
  showLabel = true,
}: AmenityNeedChipsProps) {
  const toggle = (groupId: string) => {
    onChange(
      selected.includes(groupId)
        ? selected.filter((id) => id !== groupId)
        : [...selected, groupId]
    );
  };

  return (
    <div className={cn('space-y-1.5', className)}>
      {showLabel && (
        <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
          What do you need?
        </span>
      )}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Brewery needs">
        {AMENITY_GROUPS.map((group) => {
          const Icon = AMENITY_GROUP_ICONS[group.id as AmenityGroupId];
          const isSelected = selected.includes(group.id);

          return (
            <button
              key={group.id}
              type="button"
              onClick={() => toggle(group.id)}
              aria-pressed={isSelected}
              title={group.description}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-full border font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500',
                compact ? 'min-h-[32px] px-2.5 py-1 text-[11px]' : 'min-h-[38px] px-3 py-1.5 text-xs',
                isSelected
                  ? 'border-amber-500 bg-amber-500 text-zinc-950'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-amber-400 hover:bg-amber-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-amber-500/50 dark:hover:bg-amber-950/30'
              )}
            >
              {isSelected ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Icon className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              )}
              <span>{group.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
