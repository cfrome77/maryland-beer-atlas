import React from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DATA_ACCURACY_DISCLAIMER,
  DATA_ATTRIBUTION_NOTE,
  DATA_ATTRIBUTION_SOURCES,
  RESPONSIBLE_DRINKING_NOTICE,
} from '@/lib/constants/legal';

interface TrustNoticeProps {
  className?: string;
  tone?: 'light' | 'dark';
}

export function ResponsibleDrinkingNotice({ className }: TrustNoticeProps) {
  return (
    <aside
      aria-label="Responsible drinking notice"
      className={cn(
        'flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200',
        className
      )}
    >
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-800 dark:text-amber-400" />
      <p className="leading-relaxed">{RESPONSIBLE_DRINKING_NOTICE}</p>
    </aside>
  );
}

export function DataAttributionNotice({ className, tone = 'light' }: TrustNoticeProps) {
  return (
    <aside
      aria-label="Data attribution"
      className={cn(
        'rounded-2xl border border-zinc-200 bg-white p-4 text-sm leading-relaxed text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400',
        className
      )}
    >
      <p className="font-semibold">Data sources</p>
      <p className="mt-1">
        Coordinates and hours come from OpenStreetMap, and brewery records come from Open
        Brewery DB. Both are Open Database License (ODbL) sources.{' '}
        {DATA_ATTRIBUTION_NOTE}
      </p>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {DATA_ATTRIBUTION_SOURCES.map((source) => (
          <li key={source.href}>
            <a
              href={source.href}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'font-semibold underline-offset-2 hover:underline',
                tone === 'dark'
                  ? 'text-amber-400 hover:text-amber-300'
                  : 'text-amber-800 dark:text-amber-300'
              )}
            >
              {source.label}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export function DataAccuracyNotice({ className }: TrustNoticeProps) {
  return (
    <aside
      aria-label="Data accuracy disclaimer"
      className={cn(
        'flex items-start gap-3 rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400',
        className
      )}
    >
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
      <p className="leading-relaxed">
        <strong className="font-semibold text-zinc-800 dark:text-zinc-200">Data accuracy:</strong>{' '}
        {DATA_ACCURACY_DISCLAIMER}
      </p>
    </aside>
  );
}
