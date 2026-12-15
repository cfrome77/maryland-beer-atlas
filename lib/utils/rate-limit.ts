import { NextResponse } from 'next/server';

/**
 * Lightweight in-memory fixed-window rate limiter for public API routes.
 *
 * The store lives in module scope, so limits are enforced per server process.
 * That is sufficient for a single-instance deployment and still blunts
 * accidental or scripted bursts; a shared store can replace it later without
 * changing the route call sites.
 */

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
  headers: Record<string, string>;
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateLimitBucket>();
let lastSweep = 0;

export const RATE_LIMITS = {
  publicGet: { limit: 60, windowMs: 60_000 },
  publicPost: { limit: 30, windowMs: 60_000 },
} as const satisfies Record<string, RateLimitOptions>;

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }

  return (
    req.headers.get('x-real-ip')?.trim() ||
    req.headers.get('cf-connecting-ip')?.trim() ||
    'unknown'
  );
}

/** Stable, non-reversible identifier so throttling can be logged without raw IPs. */
export function hashClientIdentifier(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `anon-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

function sweepExpired(now: number): void {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
  now = Date.now()
): RateLimitDecision {
  sweepExpired(now);

  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + options.windowMs };
    buckets.set(key, bucket);
  }

  bucket.count += 1;

  const allowed = bucket.count <= options.limit;
  const remaining = Math.max(0, options.limit - bucket.count);
  const secondsUntilReset = Math.max(0, Math.ceil((bucket.resetAt - now) / 1000));

  return {
    allowed,
    limit: options.limit,
    remaining,
    resetAt: bucket.resetAt,
    retryAfterSeconds: allowed ? 0 : Math.max(1, secondsUntilReset),
    headers: {
      'RateLimit-Limit': String(options.limit),
      'RateLimit-Remaining': String(remaining),
      'RateLimit-Reset': String(secondsUntilReset),
      'X-RateLimit-Limit': String(options.limit),
      'X-RateLimit-Remaining': String(remaining),
      'X-RateLimit-Reset': String(Math.ceil(bucket.resetAt / 1000)),
    },
  };
}

export function checkRequestRateLimit(
  req: Request,
  route: string,
  options: RateLimitOptions = RATE_LIMITS.publicGet
): RateLimitDecision {
  return checkRateLimit(`${route}:${getClientIp(req)}`, options);
}

export function rateLimitExceededResponse(decision: RateLimitDecision): NextResponse {
  return NextResponse.json(
    { error: 'Too many requests. Please try again later.' },
    {
      status: 429,
      headers: {
        ...decision.headers,
        'Retry-After': String(decision.retryAfterSeconds),
        'Cache-Control': 'no-store',
      },
    }
  );
}

export function resetRateLimits(): void {
  buckets.clear();
  lastSweep = 0;
}
