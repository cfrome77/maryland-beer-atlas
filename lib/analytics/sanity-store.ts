import { getSanityWriteClient } from '@/lib/sanity/client';
import { encodeKey, emptyDay, type AnalyticsDay, type PageviewRecord } from './events';
import type { AnalyticsStore } from './store';

type SanityMutationClient = {
  mutate: (mutations: unknown[]) => Promise<unknown>;
  fetch: (query: string, params?: Record<string, unknown>) => Promise<unknown>;
};

function defaultClient(): SanityMutationClient {
  const client = getSanityWriteClient();
  return {
    mutate: (mutations) =>
      client.mutate(mutations as Parameters<typeof client.mutate>[0], { returnDocuments: false }),
    fetch: (query, params) => client.fetch(query, params),
  };
}

export function hasSanityWriteCredentials(): boolean {
  return Boolean(
    (process.env.SANITY_API_WRITE_TOKEN || process.env.SANITY_API_TOKEN) &&
      process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  );
}

export function dayDocumentId(date: string): string {
  return `analytics.day.${date}`;
}

/**
 * One document per UTC day keeps document growth at one row a day. Counters are
 * incremented server-side so concurrent writes cannot lose updates, and the
 * type is intentionally absent from the Studio schema so it never shows up as
 * editorial content.
 */
export function createSanityStore(client: SanityMutationClient = defaultClient()): AnalyticsStore {
  return {
    async record(record: PageviewRecord) {
      const date = record.timestamp.slice(0, 10);
      const id = dayDocumentId(date);
      const inc: Record<string, number> = { [`pageviews.${encodeKey(record.path)}`]: 1 };
      if (record.referrerHost) {
        inc[`referrers.${encodeKey(record.referrerHost)}`] = 1;
      }

      await client.mutate([
        { createIfNotExists: { _id: id, _type: 'analytics.day', date } },
        {
          patch: {
            id,
            setIfMissing: { [`visitors.${record.visitorHash}`]: true },
            inc,
          },
        },
      ]);
    },
    async readDaily(days: number) {
      const from = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
      const rows = (await client.fetch(
        `*[_type == "analytics.day" && date >= $from] | order(date asc){ date, pageviews, visitors, referrers }`,
        { from }
      )) as Array<Partial<AnalyticsDay>>;

      return rows.map((row) => ({
        ...emptyDay(row.date ?? ''),
        ...row,
      })) as AnalyticsDay[];
    },
  };
}
