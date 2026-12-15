/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { transactionCalls, mockTransaction } = vi.hoisted(() => {
  const calls: Array<{ method: string; document: any }> = [];

  const transaction = {
    createIfNotExists: vi.fn((document: any) => {
      calls.push({ method: 'createIfNotExists', document });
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

  it('stages every seed document with createIfNotExists, never createOrReplace or create', async () => {
    const result = await seedSanityDataset({ mode: 'production' });

    expect(result.dryRun).toBe(false);
    expect(mockTransaction.commit).toHaveBeenCalledTimes(1);
    expect(transactionCalls).toHaveLength(result.documentCount);
    expect(transactionCalls.every((call) => call.method === 'createIfNotExists')).toBe(true);
    expect(mockTransaction.createOrReplace).not.toHaveBeenCalled();
    expect(mockTransaction.create).not.toHaveBeenCalled();
  });

  it('is safe to re-run: a second seed uses the same additive mutations', async () => {
    await seedSanityDataset({ mode: 'production' });
    const firstRunCount = transactionCalls.length;

    transactionCalls.length = 0;
    await seedSanityDataset({ mode: 'production' });

    expect(transactionCalls).toHaveLength(firstRunCount);
    expect(transactionCalls.every((call) => call.method === 'createIfNotExists')).toBe(true);
  });

  it('stageSeedDocuments returns the number of staged documents', () => {
    const transaction = { createIfNotExists: vi.fn() };
    const documents = [{ _id: 'brewery-a' }, { _id: 'brewery-b' }];

    expect(stageSeedDocuments(transaction, documents)).toBe(2);
    expect(transaction.createIfNotExists).toHaveBeenNthCalledWith(1, documents[0]);
    expect(transaction.createIfNotExists).toHaveBeenNthCalledWith(2, documents[1]);
  });
});
