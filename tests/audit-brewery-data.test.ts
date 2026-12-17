import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  hasCriticalAuditFailures,
  parseAuditArgs,
  runBreweryAudit,
} from '../lib/audit/brewery-audit';
import { canonicalBreweries, mockTrails, mockGuides } from '../lib/data/mock-data';

const ORIGINAL_PROJECT_ID = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const ORIGINAL_USE_MOCK_DATA = process.env.USE_MOCK_DATA;

beforeEach(() => {
  delete process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
});

afterEach(() => {
  if (ORIGINAL_PROJECT_ID === undefined) {
    delete process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  } else {
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = ORIGINAL_PROJECT_ID;
  }

  if (ORIGINAL_USE_MOCK_DATA === undefined) {
    delete process.env.USE_MOCK_DATA;
  } else {
    process.env.USE_MOCK_DATA = ORIGINAL_USE_MOCK_DATA;
  }
});

describe('parseAuditArgs', () => {
  it('defaults to a configured Sanity audit', () => {
    expect(parseAuditArgs([])).toEqual({
      json: false,
      strict: false,
      mock: false,
      allowUnconfigured: false,
    });
  });

  it('parses every supported flag', () => {
    expect(
      parseAuditArgs(['--mock', '--json', '--strict', '--allow-unconfigured'])
    ).toEqual({
      json: true,
      strict: true,
      mock: true,
      allowUnconfigured: true,
    });
  });
});

describe('runBreweryAudit', () => {
  it('fails when Sanity is unconfigured', async () => {
    const outcome = await runBreweryAudit(parseAuditArgs([]));

    expect(outcome.exitCode).toBe(1);
    expect(outcome.source).toBe('skipped');
    expect(outcome.report).toBeNull();
    expect(outcome.error?.code).toBe('SANITY_NOT_CONFIGURED');
  });

  it('only skips an unconfigured audit when --allow-unconfigured is passed', async () => {
    const outcome = await runBreweryAudit(parseAuditArgs(['--allow-unconfigured']));

    expect(outcome.exitCode).toBe(0);
    expect(outcome.source).toBe('skipped');
    expect(outcome.report).toBeNull();
    expect(outcome.error?.code).toBe('SANITY_NOT_CONFIGURED');
  });

  it('audits the 125-record bundled dataset in --mock mode without Sanity credentials', async () => {
    const outcome = await runBreweryAudit(parseAuditArgs(['--mock']));

    expect(outcome.exitCode).toBe(0);
    expect(outcome.source).toBe('mock');
    expect(outcome.error).toBeUndefined();
    expect(outcome.report?.totalRecords).toBe(125);
    expect(outcome.report?.totalRecords).toBe(canonicalBreweries.length);
    expect(outcome.report?.validRecordsCount).toBe(125);
    expect(outcome.report?.invalidRecordsCount).toBe(0);
  });

  it('uses the bundled trails and guides for mock reference checks', async () => {
    const outcome = await runBreweryAudit(parseAuditArgs(['--mock']));

    expect(mockTrails.length).toBeGreaterThan(0);
    expect(mockGuides.length).toBeGreaterThan(0);
    expect(outcome.report).not.toBeNull();
    expect(outcome.report?.brokenReferences).toEqual([]);
  });

  it('fails a strict audit when the dataset has critical errors', async () => {
    const duplicatedRecord = {
      ...canonicalBreweries[0],
      id: 'duplicated-record',
      slug: 'duplicated-record',
    };

    const outcome = await runBreweryAudit(parseAuditArgs(['--mock', '--strict']), async () => ({
      breweries: [canonicalBreweries[0], duplicatedRecord],
      trails: [],
      guides: [],
    }));

    expect(outcome.exitCode).toBe(1);
    expect(outcome.report).not.toBeNull();
    expect(hasCriticalAuditFailures(outcome.report!)).toBe(true);
  });

  it('reports a non-strict audit of critical errors without failing', async () => {
    const duplicatedRecord = {
      ...canonicalBreweries[0],
      id: 'duplicated-record',
      slug: 'duplicated-record',
    };

    const outcome = await runBreweryAudit(parseAuditArgs(['--mock']), async () => ({
      breweries: [canonicalBreweries[0], duplicatedRecord],
      trails: [],
      guides: [],
    }));

    expect(outcome.exitCode).toBe(0);
    expect(hasCriticalAuditFailures(outcome.report!)).toBe(true);
  });

  it('fails when the configured Sanity dataset cannot be fetched', async () => {
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'real-project-id';

    const outcome = await runBreweryAudit(parseAuditArgs([]), async () => {
      throw new Error('network unavailable');
    });

    expect(outcome.exitCode).toBe(1);
    expect(outcome.source).toBe('sanity');
    expect(outcome.report).toBeNull();
    expect(outcome.error).toEqual({
      code: 'FETCH_FAILED',
      message: 'network unavailable',
    });
  });

  it('fails when Sanity returns no brewery records', async () => {
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'real-project-id';

    const outcome = await runBreweryAudit(parseAuditArgs([]), async () => ({
      breweries: [],
      trails: [],
      guides: [],
    }));

    expect(outcome.exitCode).toBe(1);
    expect(outcome.source).toBe('sanity');
    expect(outcome.report).toBeNull();
    expect(outcome.error?.code).toBe('FETCH_FAILED');
  });
});
