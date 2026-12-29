import type { AnalyticsDay, PageviewRecord } from './events';
import { getSharedMemoryStore } from './memory-store';
import { createSanityStore, hasSanityWriteCredentials } from './sanity-store';

export interface AnalyticsStore {
  record(record: PageviewRecord): Promise<void>;
  readDaily(days: number): Promise<AnalyticsDay[]>;
}

const memoryStore = getSharedMemoryStore();

/**
 * Sanity backs production because it is the only store the app already owns on
 * serverless hosting; `memory` exists for development, tests, and a
 * `ANALYTICS_STORAGE=memory` escape hatch.
 */
export function getAnalyticsStore(): AnalyticsStore {
  if (process.env.ANALYTICS_STORAGE === 'memory') return memoryStore;
  if (hasSanityWriteCredentials()) return createSanityStore();
  return memoryStore;
}

export { memoryStore };
