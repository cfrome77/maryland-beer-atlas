import { NextRequest, NextResponse } from 'next/server';
import { NO_STORE_CACHE_CONTROL } from '@/lib/utils/cache-headers';
import { isReportAuthorized } from '@/lib/analytics/auth';
import { summarizeDays } from '@/lib/analytics/events';
import { getAnalyticsStore, type AnalyticsStore } from '@/lib/analytics/store';

const DAYS_MIN = 1;
const DAYS_MAX = 90;

export function createReportHandler(store: AnalyticsStore = getAnalyticsStore()) {
  return async function GET(req: NextRequest) {
    if (!process.env.ANALYTICS_REPORT_TOKEN?.trim()) {
      return NextResponse.json(
        { error: 'Analytics reporting is not configured' },
        { status: 503, headers: { 'Cache-Control': NO_STORE_CACHE_CONTROL } }
      );
    }

    if (!isReportAuthorized(req.headers.get('authorization'))) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: { 'Cache-Control': NO_STORE_CACHE_CONTROL } }
      );
    }

    const requested = Number(req.nextUrl.searchParams.get('days') ?? 7);
    const days = Number.isFinite(requested)
      ? Math.min(DAYS_MAX, Math.max(DAYS_MIN, Math.trunc(requested)))
      : 7;

    const rows = await store.readDaily(days);

    return NextResponse.json(summarizeDays(rows), {
      headers: { 'Cache-Control': NO_STORE_CACHE_CONTROL },
    });
  };
}

export const GET = createReportHandler();
