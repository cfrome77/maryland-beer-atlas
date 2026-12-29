import { describe, expect, it } from 'vitest';
import { createSanityStore, dayDocumentId } from '../sanity-store';
import { encodeKey } from '../events';

type Mutation = {
  createIfNotExists?: { _id: string; _type: string; date: string };
  patch?: { id: string; setIfMissing?: Record<string, unknown>; inc?: Record<string, number> };
};

describe('sanity analytics store', () => {
  it('writes one document per day with server-side increments', async () => {
    const mutations: Mutation[][] = [];
    const store = createSanityStore({
      mutate: async (m) => {
        mutations.push(m as Mutation[]);
        return {};
      },
      fetch: async () => [],
    });

    await store.record({
      path: '/breweries/foo',
      referrerHost: 'google.com',
      visitorHash: 'abc123',
      timestamp: '2026-12-24T12:00:00.000Z',
    });

    const [batch] = mutations;
    expect(batch[0].createIfNotExists?._id).toBe(dayDocumentId('2026-12-24'));
    expect(batch[1].patch?.id).toBe('analytics.day.2026-12-24');
    expect(batch[1].patch?.inc?.[`pageviews.${encodeKey('/breweries/foo')}`]).toBe(1);
    expect(batch[1].patch?.inc?.[`referrers.${encodeKey('google.com')}`]).toBe(1);
    expect(batch[1].patch?.setIfMissing?.['visitors.abc123']).toBe(true);
  });

  it('normalizes stored rows when reading', async () => {
    const store = createSanityStore({
      mutate: async () => ({}),
      fetch: async () => [
        { date: '2026-12-24', pageviews: { [encodeKey('/breweries')]: 4 } },
      ],
    });

    const rows = await store.readDaily(7);

    expect(rows[0]).toEqual({
      date: '2026-12-24',
      pageviews: { [encodeKey('/breweries')]: 4 },
      visitors: {},
      referrers: {},
    });
  });
});
