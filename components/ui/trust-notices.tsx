import React from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DATA_ACCURACY_DISCLAIMER, RESPONSIBLE_DRINKING_NOTICE } from '@/lib/constants/legal';

interface TrustNoticeProps {
  className?: string;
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
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
      <p className="leading-relaxed">{RESPONSIBLE_DRINKING_NOTICE}</p>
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
