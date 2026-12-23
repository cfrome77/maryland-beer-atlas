import { NextResponse } from 'next/server';
import { getSanityConfigStatus, validateConfig } from '@/lib/config';
import { contentService } from '@/lib/services/content.service';
import { getLastSuccessfulFetchAt } from '@/lib/sanity/health';
import { captureException } from '@/lib/monitoring/error';
import { getRateLimitBackend } from '@/lib/utils/rate-limit';

export const dynamic = 'force-dynamic';

interface RecordCounts {
  breweries: number;
  trails: number;
  guides: number;
}

export async function GET() {
  const config = getSanityConfigStatus();
  const validation = validateConfig();
  const records: RecordCounts = { breweries: 0, trails: 0, guides: 0 };

  if (!validation.valid) {
    return NextResponse.json(
      {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        config,
        records,
        lastSuccessfulFetchAt: getLastSuccessfulFetchAt(),
        rateLimitBackend: getRateLimitBackend(),
        error: validation.errors.join('; '),
      },
      {
        status: 503,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'X-Health-Status': 'unhealthy',
        },
      }
    );
  }

  try {
    const [breweries, trails, guides] = await Promise.all([
      contentService.breweries.getAll(),
      contentService.trails.getAll(),
      contentService.guides.getAll(),
    ]);

    records.breweries = breweries.length;
    records.trails = trails.length;
    records.guides = guides.length;

    const degradedReasons: string[] = [];
    if (config.mockData) degradedReasons.push('Bundled mock data is serving requests.');
    if (!config.sanityConfigured) degradedReasons.push('Sanity is not configured.');
    if (!config.reportWritesConfigured) {
      degradedReasons.push('Community report writes are disabled (no Sanity write token).');
    }
    const status = degradedReasons.length > 0 ? 'degraded' : 'healthy';

    return NextResponse.json(
      {
        status,
        timestamp: new Date().toISOString(),
        config,
        records,
        lastSuccessfulFetchAt: getLastSuccessfulFetchAt(),
        rateLimitBackend: getRateLimitBackend(),
        degradedReasons,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'X-Health-Status': status,
        },
      }
    );
  } catch (error) {
    captureException(error, { route: '/api/health', tags: { check: 'content' } });
    const message = error instanceof Error ? error.message : String(error);

    return NextResponse.json(
      {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        config,
        records,
        lastSuccessfulFetchAt: getLastSuccessfulFetchAt(),
        rateLimitBackend: getRateLimitBackend(),
        error: message,
      },
      {
        status: 503,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'X-Health-Status': 'unhealthy',
        },
      }
    );
  }
}
