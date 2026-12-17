/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { transactionCalls, mockTransaction } = vi.hoisted(() => {
  const calls: Array<{
    method: string;
    document?: any;
    documentId?: string;
    operations?: { set: Record<string, any> };
  }> = [];

  const transaction = {
    createIfNotExists: vi.fn((document: any) => {
      calls.push({ method: 'createIfNotExists', document });
      return transaction;
    }),
    patch: vi.fn((documentId: string, operations: { set: Record<string, any> }) => {
      calls.push({ method: 'patch', documentId, operations });
      return transaction;
    }),
    createOrReplace: vi.fn((document: any) => {
      calls.push({ method: 'createOrReplace', document });
      return transaction;
    }),
    create: vi.fn((document: any) => {
      calls.push({ method: 'create', document });
      return transaction;
    }),
    commit: vi.fn(async () => ({ transactionId: 'tx-123' })),
  };

  return { transactionCalls: calls, mockTransaction: transaction };
});

vi.mock('../client', () => ({
  isSanityConfigured: () => true,
  getSanityDataset: () => 'test-dataset',
  getSanityWriteClient: () => ({ transaction: () => mockTransaction }),
}));

import { seedSanityDataset, stageSeedDocuments } from '../seed';

describe('Sanity seed idempotency', () => {
  beforeEach(() => {
    transactionCalls.length = 0;
    vi.clearAllMocks();
    process.env.SANITY_API_WRITE_TOKEN = 'test-write-token';
  });

  afterEach(() => {
    delete process.env.SANITY_API_WRITE_TOKEN;
  });

  it('creates every seed document and refreshes canonical fields without replacing documents', async () => {
    const result = await seedSanityDataset({ mode: 'production' });

    expect(result.dryRun).toBe(false);
    expect(mockTransaction.commit).toHaveBeenCalledTimes(1);

    const creates = transactionCalls.filter((call) => call.method === 'createIfNotExists');
    const patches = transactionCalls.filter((call) => call.method === 'patch');

    expect(creates).toHaveLength(result.documentCount);
    expect(patches.length).toBeGreaterThan(0);
    expect(mockTransaction.createOrReplace).not.toHaveBeenCalled();
    expect(mockTransaction.create).not.toHaveBeenCalled();
  });

  it('refreshes canonical brewery and county fields while leaving editorial fields alone', async () => {
    await seedSanityDataset({ mode: 'production' });

    const patches = transactionCalls.filter((call) => call.method === 'patch');
    const flyingDog = patches.find((call) => call.documentId === 'brewery-flying-dog');
    const frederick = patches.find((call) => call.documentId === 'county-frederick-county');

    expect(flyingDog?.operations?.set).toMatchObject({
      breweryId: 'flying-dog',
      slug: { _type: 'slug', current: 'flying-dog-brewery' },
      county: { _type: 'reference', _ref: 'county-frederick-county' },
    });
    expect(flyingDog?.operations?.set).not.toHaveProperty('description');
    expect(flyingDog?.operations?.set).not.toHaveProperty('highlights');
    expect(flyingDog?.operations?.set).not.toHaveProperty('hours');

    expect(frederick?.operations?.set).toMatchObject({
      name: 'Frederick County',
      slug: { _type: 'slug', current: 'frederick-county' },
      region: 'Central',
    });
    expect(frederick?.operations?.set).not.toHaveProperty('description');
  });

  it('does not patch trail or guide editorial documents', async () => {
    await seedSanityDataset({ mode: 'production' });

    const patchedIds = transactionCalls
      .filter((call) => call.method === 'patch')
      .map((call) => call.documentId);

    expect(patchedIds.some((id) => id?.startsWith('trail-'))).toBe(false);
    expect(patchedIds.some((id) => id?.startsWith('guide-'))).toBe(false);
  });

  it('is safe to re-run: a second seed uses the same mutations', async () => {
    await seedSanityDataset({ mode: 'production' });
    const firstRunMethods = transactionCalls.map((call) => call.method);

    transactionCalls.length = 0;
    await seedSanityDataset({ mode: 'production' });

    expect(transactionCalls.map((call) => call.method)).toEqual(firstRunMethods);
    expect(mockTransaction.createOrReplace).not.toHaveBeenCalled();
    expect(mockTransaction.create).not.toHaveBeenCalled();
  });

  it('stageSeedDocuments returns the number of staged documents', () => {
    const transaction = {
      createIfNotExists: vi.fn(),
      patch: vi.fn(),
    };
    const documents = [{ _id: 'brewery-a' }, { _id: 'brewery-b' }];

    expect(stageSeedDocuments(transaction, documents)).toBe(2);
    expect(transaction.createIfNotExists).toHaveBeenNthCalledWith(1, documents[0]);
    expect(transaction.createIfNotExists).toHaveBeenNthCalledWith(2, documents[1]);
    expect(transaction.patch).not.toHaveBeenCalled();
  });
});
