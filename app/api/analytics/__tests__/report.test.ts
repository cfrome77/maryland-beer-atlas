import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { createReportHandler } from '../report/route';
import { createMemoryStore } from '@/lib/analytics/memory-store';

function makeRequest(query = '', headers: Record<string, string> = {}): NextRequest {
  return new NextRequest(`http://localhost:3000/api/analytics/report${query}`, { headers });
}

async function seededStore() {
  const store = createMemoryStore();
  await store.record({
    path: '/breweries',
    visitorHash: 'abc',
    timestamp: new Date().toISOString(),
  });
  return store;
}

describe('GET /api/analytics/report', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.ANALYTICS_REPORT_TOKEN = 'report-token';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('reports 503 when no token is configured', async () => {
    delete process.env.ANALYTICS_REPORT_TOKEN;
    const response = await createReportHandler(createMemoryStore())(makeRequest());

    expect(response.status).toBe(503);
  });

  it('rejects a missing or wrong bearer token', async () => {
    const handler = createReportHandler(await seededStore());

    expect((await handler(makeRequest())).status).toBe(401);
    expect(
      (await handler(makeRequest('', { authorization: 'Bearer nope' }))).status
    ).toBe(401);
  });

  it('returns a summary for the requested window', async () => {
    const handler = createReportHandler(await seededStore());

    const response = await handler(
      makeRequest('?days=30', { authorization: 'Bearer report-token' })
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.pageviews).toBe(1);
    expect(body.topPaths[0]).toEqual({ path: '/breweries', pageviews: 1 });
    expect(response.headers.get('Cache-Control')).toContain('no-store');
  });
});
