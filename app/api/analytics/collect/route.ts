import { NextRequest, NextResponse, after } from 'next/server';
import { NO_STORE_CACHE_CONTROL } from '@/lib/utils/cache-headers';
import {
  RATE_LIMITS,
  checkRequestRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from '@/lib/utils/rate-limit';
import { captureException } from '@/lib/monitoring/error';
import { getAnalyticsStore, type AnalyticsStore } from '@/lib/analytics/store';
import {
  isBotUserAgent,
  isTrackablePath,
  normalizePath,
  normalizeReferrerHost,
} from '@/lib/analytics/events';
import { getAnalyticsSalt, visitorHash } from '@/lib/analytics/visitors';

export const MAX_COLLECT_PAYLOAD_BYTES = 1024;

const NO_CONTENT = () =>
  new NextResponse(null, { status: 204, headers: { 'Cache-Control': NO_STORE_CACHE_CONTROL } });

function isSameOrigin(req: NextRequest): boolean {
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  const origin = req.headers.get('origin');

  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const site = req.headers.get('sec-fetch-site');
  return site === 'same-origin' || site === 'none';
}

/**
 * First-party pageview collector. It answers 204 for every well-formed request,
 * including ones it discards, so a blocked or throttled visit looks the same to
 * the client as a recorded one.
 */
export function createCollectHandler(store: AnalyticsStore = getAnalyticsStore()) {
  return async function POST(req: NextRequest) {
    if (!isSameOrigin(req)) {
      return NextResponse.json(
        { error: 'Cross-origin analytics requests are not accepted' },
        { status: 403, headers: { 'Cache-Control': NO_STORE_CACHE_CONTROL } }
      );
    }

    const rateLimit = await checkRequestRateLimit(req, 'analytics', RATE_LIMITS.analytics);
    if (!rateLimit.allowed) {
      return rateLimitExceededResponse(rateLimit);
    }

    if (isBotUserAgent(req.headers.get('user-agent'))) {
      return NO_CONTENT();
    }

    let body: unknown;
    try {
      const raw = await req.text();
      if (new TextEncoder().encode(raw).byteLength > MAX_COLLECT_PAYLOAD_BYTES) {
        return NextResponse.json(
          { error: 'Request payload is too large' },
          { status: 413, headers: { 'Cache-Control': NO_STORE_CACHE_CONTROL } }
        );
      }
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request payload' },
        { status: 400, headers: { 'Cache-Control': NO_STORE_CACHE_CONTROL } }
      );
    }

    const path = normalizePath((body as { path?: unknown } | null)?.path);
    if (!path || !isTrackablePath(path)) {
      return NO_CONTENT();
    }

    const record = {
      path,
      referrerHost: normalizeReferrerHost((body as { referrer?: unknown } | null)?.referrer),
      visitorHash: visitorHash(
        getClientIp(req),
        req.headers.get('user-agent') ?? '',
        getAnalyticsSalt()
      ),
      timestamp: new Date().toISOString(),
    };

    after(async () => {
      try {
        await store.record(record);
      } catch (error) {
        captureException(error, { route: 'analytics.collect', extra: { path: record.path } });
      }
    });

    return NO_CONTENT();
  };
}

export const POST = createCollectHandler();
