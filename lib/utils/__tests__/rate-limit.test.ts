import { describe, it, expect, beforeEach } from 'vitest';
import {
  checkRateLimit,
  hashClientIdentifier,
  resetRateLimits,
} from '../rate-limit';

describe('Sliding-window rate limiter', () => {
  const config = { limit: 2, windowMs: 1000 };

  beforeEach(() => {
    resetRateLimits();
  });

  it('allows requests up to the limit and then blocks', () => {
    const first = checkRateLimit('client-a', config, 1_000);
    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);

    const second = checkRateLimit('client-a', config, 1_100);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);

    const third = checkRateLimit('client-a', config, 1_200);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('allows requests again after the window expires', () => {
    expect(checkRateLimit('client-b', config, 1_000).allowed).toBe(true);
    expect(checkRateLimit('client-b', config, 1_100).allowed).toBe(true);
    expect(checkRateLimit('client-b', config, 1_200).allowed).toBe(false);

    const afterWindow = checkRateLimit('client-b', config, 2_001);
    expect(afterWindow.allowed).toBe(true);
  });

  it('keeps independent counters for different clients', () => {
    expect(checkRateLimit('client-c', config, 1_000).allowed).toBe(true);
    expect(checkRateLimit('client-c', config, 1_100).allowed).toBe(true);
    expect(checkRateLimit('client-c', config, 1_200).allowed).toBe(false);

    expect(checkRateLimit('client-d', config, 1_200).allowed).toBe(true);
  });

  it('hashes client identifiers without exposing the raw value', () => {
    const hash = hashClientIdentifier('203.0.113.10');
    expect(hash).toMatch(/^anon-[0-9a-f]{8}$/);
    expect(hash).not.toContain('203.0.113.10');
    expect(hashClientIdentifier('203.0.113.10')).toBe(hash);
  });
});
