import { emptyDay, encodeKey, type AnalyticsDay, type PageviewRecord } from './events';
import type { AnalyticsStore } from './store';

export interface MemoryAnalyticsStore extends AnalyticsStore {
  reset(): void;
  snapshot(): AnalyticsDay[];
}

/** Shared across route bundles in one process so dev reads see dev writes. */
const GLOBAL_KEY = Symbol.for('mba.analytics.memory.days');

export function getSharedMemoryStore(): MemoryAnalyticsStore {
  const scope = globalThis as typeof globalThis & {
    [GLOBAL_KEY]?: MemoryAnalyticsStore;
  };
  scope[GLOBAL_KEY] ??= createMemoryStore();
  return scope[GLOBAL_KEY];
}

export function createMemoryStore(): MemoryAnalyticsStore {
  const days = new Map<string, AnalyticsDay>();

  return {
    async record(record: PageviewRecord) {
      const date = record.timestamp.slice(0, 10);
      const day = days.get(date) ?? emptyDay(date);
      const pathKey = encodeKey(record.path);
      day.pageviews[pathKey] = (day.pageviews[pathKey] ?? 0) + 1;
      day.visitors[record.visitorHash] = true;
      if (record.referrerHost) {
        const referrerKey = encodeKey(record.referrerHost);
        day.referrers[referrerKey] = (day.referrers[referrerKey] ?? 0) + 1;
      }
      days.set(date, day);
    },
    async readDaily(days7: number) {
      const cutoff = new Date(Date.now() - days7 * 86_400_000).toISOString().slice(0, 10);
      return [...days.values()].filter((day) => day.date >= cutoff).sort((a, b) => a.date.localeCompare(b.date));
    },
    reset() {
      days.clear();
    },
    snapshot() {
      return [...days.values()];
    },
  };
}
