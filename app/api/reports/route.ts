import { NextRequest, NextResponse } from 'next/server';
import { safeValidateBreweryReport } from '@/lib/validations/schemas';
import { ReportService, reportService } from '@/lib/services/report.service';
import {
  checkRateLimit,
  getClientIp,
  getReportRateLimitConfig,
  hashClientIdentifier,
} from '@/lib/utils/rate-limit';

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
    const clientIp = getClientIp(req);
    const rateLimitConfig = getReportRateLimitConfig();
    const rateLimit = checkRateLimit(`reports:${clientIp}`, rateLimitConfig);

    if (!rateLimit.allowed) {
      console.warn('[Brewery Report Rate Limited]', {
        timestamp: new Date().toISOString(),
        clientHash: hashClientIdentifier(clientIp),
        limit: rateLimitConfig.limit,
        windowMs: rateLimitConfig.windowMs,
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      });

      return NextResponse.json(
        { error: 'Too many suggestions submitted. Please try again later.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateLimit.retryAfterSeconds),
            'X-RateLimit-Limit': String(rateLimitConfig.limit),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(Math.ceil(rateLimit.resetAt / 1000)),
          },
        }
      );
    }

    const declaredLength = Number(req.headers.get('content-length'));
    if (Number.isFinite(declaredLength) && declaredLength > MAX_REPORT_PAYLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Request payload is too large' },
        { status: 413 }
      );
    }

    let rawBody: string;
    try {
      rawBody = await req.text();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request payload' },
        { status: 400 }
      );
    }

    if (new TextEncoder().encode(rawBody).byteLength > MAX_REPORT_PAYLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Request payload is too large' },
        { status: 413 }
      );
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request payload' },
        { status: 400 }
      );
    }

    if (isRecord(body) && isHoneypotFilled(body)) {
      console.warn('[Brewery Report Spam Rejected]', {
        timestamp: new Date().toISOString(),
        clientHash: hashClientIdentifier(clientIp),
        reason: 'honeypot',
      });

      return NextResponse.json(
        { error: 'Submission rejected' },
        { status: 400 }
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
        { status: 400 }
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
        {
          status: 200,
          headers: {
            'X-RateLimit-Limit': String(rateLimitConfig.limit),
            'X-RateLimit-Remaining': String(rateLimit.remaining),
          },
        }
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[Brewery Report Persistence Error]', {
        timestamp: new Date().toISOString(),
        brewerySlug: report.brewerySlug,
        message,
      });

      return NextResponse.json(
        { error: 'We could not save your suggestion right now. Please try again later.' },
        { status: 503 }
      );
    }
  };
}

export const POST = createReportsHandler();
