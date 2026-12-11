import { NextResponse } from 'next/server';
import { captureException } from '@/lib/monitoring/error';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const startedAt = Date.now();

type CheckStatus = 'ok' | 'error' | 'empty' | 'skipped';
type DataSource = 'mock' | 'sanity' | 'unconfigured';

interface HealthChecks {
  app: 'ok';
  dataSource: DataSource;
  content: CheckStatus;
}

function isSanityConfigured(): boolean {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  return Boolean(
    projectId &&
      projectId !== 'placeholder_project_id' &&
      projectId !== 'placeholder-project-id' &&
      projectId !== 'your_project_id_here'
  );
}

export async function GET(req?: Request) {
  const deep = req ? new URL(req.url).searchParams.get('deep') === '1' : false;
  const mockMode = process.env.USE_MOCK_DATA === 'true';
  const sanityConfigured = isSanityConfigured();

  const checks: HealthChecks = {
    app: 'ok',
    dataSource: mockMode ? 'mock' : sanityConfigured ? 'sanity' : 'unconfigured',
    content: 'skipped',
  };

  let healthy = mockMode || sanityConfigured;

  if (deep) {
    try {
      const { contentService } = await import('@/lib/services/content.service');
      const breweries = await contentService.breweries.getAll();
      checks.content = breweries.length > 0 ? 'ok' : 'empty';
      healthy = healthy && breweries.length > 0;
    } catch (err) {
      checks.content = 'error';
      healthy = false;
      captureException(err, { route: '/api/health', tags: { check: 'content' } });
    }
  }

  const payload = {
    status: healthy ? 'ok' : 'error',
    checks,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
  };

  return NextResponse.json(payload, {
    status: healthy ? 200 : 503,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Health-Status': payload.status,
    },
  });
}
