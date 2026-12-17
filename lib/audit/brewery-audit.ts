import { isSanityConfigured } from '../config';
import { canonicalBreweries, mockTrails, mockGuides } from '../data/mock-data';
import { SanityBreweryRepository } from '../repositories/sanity/brewery';
import { SanityTrailRepository } from '../repositories/sanity/trail';
import { SanityGuideRepository } from '../repositories/sanity/guide';
import { Brewery, BeerTrail, TravelGuide } from '../types';
import { auditBreweryDataset, DatasetAuditReport } from '../validations/quality';

export interface BreweryAuditOptions {
  json: boolean;
  strict: boolean;
  mock: boolean;
  allowUnconfigured: boolean;
}

export type AuditSource = 'sanity' | 'mock' | 'skipped';

export type AuditErrorCode = 'SANITY_NOT_CONFIGURED' | 'FETCH_FAILED';

export interface AuditError {
  code: AuditErrorCode;
  message: string;
}

export interface BreweryAuditOutcome {
  exitCode: number;
  source: AuditSource;
  report: DatasetAuditReport | null;
  error?: AuditError;
}

export interface BreweryDataset {
  breweries: Brewery[];
  trails: BeerTrail[];
  guides: TravelGuide[];
}

export type DatasetLoader = () => Promise<BreweryDataset>;

const SANITY_NOT_CONFIGURED_MESSAGE =
  'Sanity CMS environment variables are not configured (NEXT_PUBLIC_SANITY_PROJECT_ID is missing or set to placeholder). Set NEXT_PUBLIC_SANITY_PROJECT_ID to audit production data, pass --allow-unconfigured to skip deliberately, or pass --mock to audit the bundled dataset.';

export function parseAuditArgs(argv: string[]): BreweryAuditOptions {
  return {
    json: argv.includes('--json'),
    strict: argv.includes('--strict'),
    mock: argv.includes('--mock'),
    allowUnconfigured: argv.includes('--allow-unconfigured'),
  };
}

export function hasCriticalAuditFailures(report: DatasetAuditReport): boolean {
  return (
    report.invalidRecordsCount > 0 ||
    report.duplicates.length > 0 ||
    report.brokenReferences.length > 0
  );
}

async function loadMockDataset(): Promise<BreweryDataset> {
  return { breweries: canonicalBreweries, trails: mockTrails, guides: mockGuides };
}

export async function loadSanityDataset(): Promise<BreweryDataset> {
  // The audit must never fall back to bundled records: the environment is restored
  // afterwards so in-process callers keep their previous configuration.
  const previousUseMockData = process.env.USE_MOCK_DATA;
  const previousDisableMockFallback = process.env.DISABLE_MOCK_FALLBACK;
  process.env.USE_MOCK_DATA = 'false';
  process.env.DISABLE_MOCK_FALLBACK = 'true';

  try {
    const breweryRepo = new SanityBreweryRepository(canonicalBreweries);
    const trailRepo = new SanityTrailRepository(canonicalBreweries);
    const guideRepo = new SanityGuideRepository(canonicalBreweries);

    const [breweries, trails, guides] = await Promise.all([
      breweryRepo.getAll(),
      trailRepo.getAll(),
      guideRepo.getAll(),
    ]);

    return { breweries, trails, guides };
  } finally {
    if (previousUseMockData === undefined) {
      delete process.env.USE_MOCK_DATA;
    } else {
      process.env.USE_MOCK_DATA = previousUseMockData;
    }

    if (previousDisableMockFallback === undefined) {
      delete process.env.DISABLE_MOCK_FALLBACK;
    } else {
      process.env.DISABLE_MOCK_FALLBACK = previousDisableMockFallback;
    }
  }
}

export async function runBreweryAudit(
  options: BreweryAuditOptions,
  loadDataset?: DatasetLoader
): Promise<BreweryAuditOutcome> {
  if (!options.mock && !isSanityConfigured()) {
    return {
      exitCode: options.allowUnconfigured ? 0 : 1,
      source: 'skipped',
      report: null,
      error: { code: 'SANITY_NOT_CONFIGURED', message: SANITY_NOT_CONFIGURED_MESSAGE },
    };
  }

  const source: AuditSource = options.mock ? 'mock' : 'sanity';
  let dataset: BreweryDataset;

  try {
    if (loadDataset) {
      dataset = await loadDataset();
    } else {
      dataset = options.mock ? await loadMockDataset() : await loadSanityDataset();
    }
  } catch (err) {
    return {
      exitCode: 1,
      source,
      report: null,
      error: {
        code: 'FETCH_FAILED',
        message: err instanceof Error ? err.message : String(err),
      },
    };
  }

  if (source === 'sanity' && dataset.breweries.length === 0) {
    return {
      exitCode: 1,
      source,
      report: null,
      error: {
        code: 'FETCH_FAILED',
        message: 'Sanity CMS returned no brewery records; refusing to report a passing audit.',
      },
    };
  }

  const report = auditBreweryDataset(
    dataset.breweries,
    new Date(),
    dataset.trails,
    dataset.guides
  );

  return {
    exitCode: options.strict && hasCriticalAuditFailures(report) ? 1 : 0,
    source,
    report,
  };
}
