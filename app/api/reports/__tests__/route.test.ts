import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST, createReportsHandler, MAX_REPORT_PAYLOAD_BYTES } from '../route';
import { ReportService, resetMockReportStore } from '@/lib/services/report.service';
import { inMemoryBreweryReportRepository } from '@/lib/repositories/memory/breweryReport';
import { IBreweryReportRepository } from '@/lib/repositories/interfaces';
import { resetRateLimits } from '@/lib/utils/rate-limit';

const validBody = {
  breweryId: 'heavy-seas-beer',
  brewerySlug: 'heavy-seas-beer',
  breweryName: 'Heavy Seas Beer',
  reportType: 'hours_change',
  details: 'Taproom is now open on Mondays from 4 PM - 9 PM.',
  reporterName: 'Jane Sailor',
  reporterEmail: 'jane@example.com',
};

function makeRequest(body: unknown, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest('http://localhost:3000/api/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('POST /api/reports API Route', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.restoreAllMocks();
    resetRateLimits();
    resetMockReportStore();
    process.env.USE_MOCK_DATA = 'true';
    process.env.REPORT_RATE_LIMIT_MAX = '5';
    process.env.REPORT_RATE_LIMIT_WINDOW_MS = '600000';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('accepts and persists valid report submissions', async () => {
    const res = await POST(makeRequest(validBody));
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.message).toContain('Thank you!');
    expect(json.reportId).toBeDefined();

    const stored = await inMemoryBreweryReportRepository.getAll();
    expect(stored).toHaveLength(1);
    expect(stored[0].id).toBe(json.reportId);
    expect(stored[0].breweryId).toBe(validBody.breweryId);
    expect(stored[0].status).toBe('new');
    expect(stored[0].submittedAt).toBeDefined();
  });

  it('rejects malformed JSON payloads', async () => {
    const res = await POST(makeRequest('invalid-json-{'));
    expect(res.status).toBe(400);

    const json = await res.json();
    expect(json.error).toBe('Invalid JSON request payload');
  });

  it('accepts reports with preconfigured selectedAmenities', async () => {
    const body = {
      ...validBody,
      reportType: 'amenity_or_beer_update',
      details: 'Added dog friendly patio and arcade games.',
      selectedAmenities: ['Dog Friendly', 'Outdoor Patio', 'Arcade Games'],
    };

    const res = await POST(makeRequest(body));
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
  });

  it('accepts an empty selectedAmenities array to clear amenities', async () => {
    const body = {
      ...validBody,
      reportType: 'amenity_or_beer_update',
      details: 'These amenities are no longer offered.',
      selectedAmenities: [],
    };

    const res = await POST(makeRequest(body));
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
  });

  it('rejects reports with invalid amenity values not in preconfigured list', async () => {
    const body = {
      ...validBody,
      reportType: 'amenity_or_beer_update',
      details: 'Added custom fake amenity.',
      selectedAmenities: ['Dog Friendly', 'Random Nonexistent Amenity'],
    };

    const res = await POST(makeRequest(body));
    expect(res.status).toBe(400);

    const json = await res.json();
    expect(json.error).toBe('Validation failed');
    expect(await inMemoryBreweryReportRepository.getAll()).toHaveLength(0);
  });

  it('returns 400 validation error for missing required fields', async () => {
    const body = {
      breweryId: 'heavy-seas-beer',
      reportType: 'hours_change',
      // missing details, breweryName, brewerySlug
    };

    const res = await POST(makeRequest(body));
    expect(res.status).toBe(400);

    const json = await res.json();
    expect(json.error).toBe('Validation failed');
    expect(json.details).toBeDefined();
  });

  it('rejects honeypot submissions without persisting them', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await POST(makeRequest({ ...validBody, website: 'https://spam.example' }));

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Submission rejected');
    expect(await inMemoryBreweryReportRepository.getAll()).toHaveLength(0);
    expect(warnSpy).toHaveBeenCalledWith(
      '[Brewery Report Spam Rejected]',
      expect.objectContaining({ reason: 'honeypot' })
    );
  });

  it('rejects payloads larger than the maximum size', async () => {
    const oversized = {
      ...validBody,
      details: 'x'.repeat(MAX_REPORT_PAYLOAD_BYTES),
    };

    const res = await POST(makeRequest(oversized));
    expect(res.status).toBe(413);
    expect((await res.json()).error).toBe('Request payload is too large');
  });

  it('throttles repeated submissions and logs the rate-limit hit', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const res = await POST(makeRequest(validBody));
      expect(res.status).toBe(200);
    }

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const throttled = await POST(makeRequest(validBody));

    expect(throttled.status).toBe(429);
    expect(throttled.headers.get('Retry-After')).toBeDefined();
    expect(throttled.headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(warnSpy).toHaveBeenCalledWith(
      '[Brewery Report Rate Limited]',
      expect.objectContaining({ limit: 5 })
    );

    const stored = await inMemoryBreweryReportRepository.getAll();
    expect(stored).toHaveLength(5);
  });

  it('does not report success when persistence fails', async () => {
    const failingRepository: IBreweryReportRepository = {
      create: vi.fn().mockRejectedValue(new Error('Sanity write failed')),
    };
    const handler = createReportsHandler(new ReportService(failingRepository));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await handler(makeRequest(validBody));
    expect(res.status).toBe(503);

    const json = await res.json();
    expect(json.success).toBeUndefined();
    expect(json.error).toContain('could not save');
  });
});
