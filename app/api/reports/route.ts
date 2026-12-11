import { NextRequest, NextResponse } from 'next/server';
import { safeValidateBreweryReport } from '@/lib/validations/schemas';
import { NO_STORE_CACHE_CONTROL } from '@/lib/utils/cache-headers';
import {
  RATE_LIMITS,
  checkRequestRateLimit,
  rateLimitExceededResponse,
} from '@/lib/utils/rate-limit';
import { captureException } from '@/lib/monitoring/error';

export async function POST(req: NextRequest) {
  const rateLimit = checkRequestRateLimit(req, 'reports', RATE_LIMITS.publicPost);
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  const responseHeaders = {
    'Cache-Control': NO_STORE_CACHE_CONTROL,
    ...rateLimit.headers,
  };

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request payload' },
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

    // Log feedback submission for audit / editorial review
    console.log('[Brewery Report Received]', {
      timestamp: new Date().toISOString(),
      breweryId: report.breweryId,
      brewerySlug: report.brewerySlug,
      breweryName: report.breweryName,
      reportType: report.reportType,
      details: report.details,
      selectedAmenities: report.selectedAmenities || [],
      reporterEmail: report.reporterEmail || null,
      reporterName: report.reporterName || null,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Thank you! Your suggestion has been received and queued for editorial review.',
        reportId: `rpt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      },
      { status: 200, headers: responseHeaders }
    );
  } catch (err: unknown) {
    captureException(err, { route: '/api/reports', tags: { method: 'POST' } });
    return NextResponse.json(
      { error: 'Failed to process feedback submission' },
      { status: 500, headers: responseHeaders }
    );
  }
}
