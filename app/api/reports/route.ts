import { NextRequest, NextResponse } from 'next/server';
import { safeValidateBreweryReport } from '@/lib/validations/schemas';
import { NO_STORE_CACHE_CONTROL } from '@/lib/utils/cache-headers';
import {
  RATE_LIMITS,
  checkRequestRateLimit,
  getClientIp,
  hashClientIdentifier,
  rateLimitExceededResponse,
} from '@/lib/utils/rate-limit';
import { captureException } from '@/lib/monitoring/error';
import { ReportService, reportService } from '@/lib/services/report.service';

export const MAX_REPORT_PAYLOAD_BYTES = 16 * 1024;
export const HONEYPOT_FIELD = 'website';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHoneypotFilled(body: Record<string, unknown>): boolean {
  const value = body[HONEYPOT_FIELD];
  return typeof value === 'string' && value.trim().length > 0;
}

export function createReportsHandler(service: ReportService = reportService) {
  return async function POST(req: NextRequest) {
    const rateLimit = await checkRequestRateLimit(req, 'reports', RATE_LIMITS.publicPost);

    if (!rateLimit.allowed) {
      console.warn('[Brewery Report Rate Limited]', {
        timestamp: new Date().toISOString(),
        clientHash: hashClientIdentifier(getClientIp(req)),
        limit: rateLimit.limit,
        windowMs: RATE_LIMITS.publicPost.windowMs,
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      });

      return rateLimitExceededResponse(rateLimit);
    }

    const responseHeaders = {
      'Cache-Control': NO_STORE_CACHE_CONTROL,
      ...rateLimit.headers,
    };

    try {
      const declaredLength = Number(req.headers.get('content-length'));
      if (Number.isFinite(declaredLength) && declaredLength > MAX_REPORT_PAYLOAD_BYTES) {
        return NextResponse.json(
          { error: 'Request payload is too large' },
          { status: 413, headers: responseHeaders }
        );
      }

      let rawBody: string;
      try {
        rawBody = await req.text();
      } catch {
        return NextResponse.json(
          { error: 'Invalid JSON request payload' },
          { status: 400, headers: responseHeaders }
        );
      }

      if (new TextEncoder().encode(rawBody).byteLength > MAX_REPORT_PAYLOAD_BYTES) {
        return NextResponse.json(
          { error: 'Request payload is too large' },
          { status: 413, headers: responseHeaders }
        );
      }

      let body: unknown;
      try {
        body = JSON.parse(rawBody);
      } catch {
        return NextResponse.json(
          { error: 'Invalid JSON request payload' },
          { status: 400, headers: responseHeaders }
        );
      }

      if (isRecord(body) && isHoneypotFilled(body)) {
        console.warn('[Brewery Report Spam Rejected]', {
          timestamp: new Date().toISOString(),
          clientHash: hashClientIdentifier(getClientIp(req)),
          reason: 'honeypot',
        });

        return NextResponse.json(
          { error: 'Submission rejected' },
          { status: 400, headers: responseHeaders }
        );
      }

      const validation = safeValidateBreweryReport(body);

      if (!validation.success) {
        return NextResponse.json(
          {
            error: 'Validation failed',
            details: validation.formattedError,
            issues: validation.error.issues,
          },
          { status: 400, headers: responseHeaders }
        );
      }

      const report = validation.data;

      try {
        const stored = await service.submit(report);

        return NextResponse.json(
          {
            success: true,
            message: 'Thank you! Your suggestion has been received and queued for editorial review.',
            reportId: stored.id,
          },
          { status: 200, headers: responseHeaders }
        );
      } catch (err: unknown) {
        captureException(err, { route: '/api/reports', tags: { method: 'POST' } });

        return NextResponse.json(
          { error: 'We could not save your suggestion right now. Please try again later.' },
          { status: 503, headers: responseHeaders }
        );
      }
    } catch (err: unknown) {
      captureException(err, { route: '/api/reports', tags: { method: 'POST' } });
      return NextResponse.json(
        { error: 'Failed to process feedback submission' },
        { status: 500, headers: responseHeaders }
      );
    }
  };
}

export const POST = createReportsHandler();
