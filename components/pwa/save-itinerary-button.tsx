'use client';

import { useState, useSyncExternalStore } from 'react';
import { Check, Download, Loader2, RefreshCw } from 'lucide-react';
import {
  cacheUrlsForOffline,
  shouldRegisterServiceWorker,
} from '@/lib/pwa/service-worker';

interface SaveItineraryButtonProps {
  trailSlug: string;
  brewerySlugs: string[];
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

const LABELS: Record<SaveState, string> = {
  idle: 'Save trail for offline',
  saving: 'Saving trail...',
  saved: 'Saved for offline',
  error: 'Retry offline save',
};

function subscribeToNothing() {
  return () => {};
}

function getSupportSnapshot() {
  return shouldRegisterServiceWorker();
}

function getSupportServerSnapshot() {
  return false;
}

export function SaveItineraryButton({ trailSlug, brewerySlugs }: SaveItineraryButtonProps) {
  const supported = useSyncExternalStore(
    subscribeToNothing,
    getSupportSnapshot,
    getSupportServerSnapshot
  );
  const [state, setState] = useState<SaveState>('idle');

  if (!supported) return null;

  const handleSave = async () => {
    setState('saving');
    try {
      await cacheUrlsForOffline([
        `/trails/${trailSlug}`,
        ...brewerySlugs.map((slug) => `/breweries/${slug}`),
      ]);
      setState('saved');
    } catch {
      setState('error');
    }
  };

  const Icon =
    state === 'saving'
      ? Loader2
      : state === 'saved'
        ? Check
        : state === 'error'
          ? RefreshCw
          : Download;

  return (
    <button
      type="button"
      onClick={handleSave}
      disabled={state === 'saving' || state === 'saved'}
      aria-live="polite"
      className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-emerald-700/30 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900 shadow-xs transition-colors hover:border-emerald-600 hover:bg-emerald-50 disabled:cursor-default disabled:opacity-80 dark:border-emerald-500/30 dark:bg-zinc-950 dark:text-emerald-200 dark:hover:bg-emerald-950/40"
    >
      <Icon
        className={`h-4 w-4 shrink-0 ${state === 'saving' ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
      {LABELS[state]}
    </button>
  );
}
