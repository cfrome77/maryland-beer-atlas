import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  return (
    <div
      role="status"
      aria-live="polite"
      data-offline-banner
      className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-center text-xs font-semibold text-amber-900 dark:text-amber-200"
    >
      <span className="inline-flex items-center gap-2">
        <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        You are offline. Saved brewery and trail details are still available.
      </span>
    </div>
  );
}
