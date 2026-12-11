import type { NextRequest } from 'next/server';

export interface RateLimitConfig {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

const hits = new Map<string, number[]>();

const DEFAULT_REPORT_LIMIT = 5;
const DEFAULT_REPORT_WINDOW_MS = 10 * 60 * 1000;

function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value || '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getReportRateLimitConfig(): RateLimitConfig {
  return {
    limit: positiveInt(process.env.REPORT_RATE_LIMIT_MAX, DEFAULT_REPORT_LIMIT),
    windowMs: positiveInt(process.env.REPORT_RATE_LIMIT_WINDOW_MS, DEFAULT_REPORT_WINDOW_MS),
  };
}

/**
 * Sliding-window limiter. In-memory state is intentionally best-effort: it
 * throttles bursts on a single instance and is backed by a durable provider
 * (e.g. a WAF or Redis) when deployed across multiple instances.
 */
export function checkRateLimit(
  key: string,
  config: RateLimitConfig,
  now: number = Date.now()
): RateLimitResult {
  const windowStart = now - config.windowMs;
  const timestamps = (hits.get(key) || []).filter((timestamp) => timestamp > windowStart);

  if (timestamps.length >= config.limit) {
    const resetAt = (timestamps[0] ?? now) + config.windowMs;
    hits.set(key, timestamps);
    return {
      allowed: false,
      remaining: 0,
      resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    };
  }

  timestamps.push(now);
  hits.set(key, timestamps);
  return {
    allowed: true,
    remaining: config.limit - timestamps.length,
    resetAt: (timestamps[0] ?? now) + config.windowMs,
    retryAfterSeconds: 0,
  };
}

export function resetRateLimits(): void {
  hits.clear();
}

export function getClientIp(req: NextRequest): string {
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
