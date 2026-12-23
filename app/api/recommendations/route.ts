import { NextResponse } from 'next/server';
import { recommendationService } from '@/lib/services/recommendation.service';
import { formatZodError, recommendationRequestSchema } from '@/lib/validations/schemas';
import { NO_STORE_CACHE_CONTROL } from '@/lib/utils/cache-headers';
import { toPublicBrewery } from '@/lib/utils/public-brewery';
import {
  RATE_LIMITS,
  checkRequestRateLimit,
  rateLimitExceededResponse,
} from '@/lib/utils/rate-limit';
import { captureException } from '@/lib/monitoring/error';

export async function POST(req: Request) {
  const rateLimit = await checkRequestRateLimit(req, 'recommendations', RATE_LIMITS.publicPost);
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  const responseHeaders = {
    'Cache-Control': NO_STORE_CACHE_CONTROL,
    ...rateLimit.headers,
  };

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request payload' },
      { status: 400, headers: responseHeaders }
    );
  }

  const validation = recommendationRequestSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      {
        error: 'Validation failed',
        details: formatZodError(validation.error, 'Recommendation request'),
        issues: validation.error.issues,
      },
      { status: 400, headers: responseHeaders }
    );
  }

  const {
    lat,
    lon,
    maxMiles,
    limit,
    tags,
    amenities,
    foodRequired,
    outdoorSeatingRequired,
    dogFriendlyRequired,
    familyFriendlyRequired,
    breweryType,
    beerStyles,
    region,
    includeTemporarilyClosed,
  } = validation.data;

  const location = lat !== undefined && lon !== undefined ? { lat, lon } : null;

  try {
    const recs = await recommendationService.getRecommendationsForLocation(location, {
      maxDistanceMiles: maxMiles ?? 50,
      limit: limit ?? 10,
      tags,
      amenities,
      foodRequired,
      outdoorSeatingRequired,
      dogFriendlyRequired,
      familyFriendlyRequired,
      breweryType,
      beerStyles,
      region,
      includeTemporarilyClosed,
    });

    const recommendations = recs.map((rec) => ({
      ...rec,
      brewery: toPublicBrewery(rec.brewery),
    }));

    return NextResponse.json(
      { recommendations },
      { status: 200, headers: responseHeaders }
    );
  } catch (err: unknown) {
    captureException(err, { route: '/api/recommendations', tags: { method: 'POST' } });
    return NextResponse.json(
      { error: 'Failed to generate recommendations' },
      { status: 500, headers: responseHeaders }
    );
  }
}
