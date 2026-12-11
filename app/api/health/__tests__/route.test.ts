import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockGetAll, mockCaptureException } = vi.hoisted(() => ({
  mockGetAll: vi.fn(),
  mockCaptureException: vi.fn(),
}));

vi.mock('@/lib/services/content.service', () => ({
  contentService: {
    breweries: {
      getAll: mockGetAll,
    },
  },
}));

vi.mock('@/lib/monitoring/error', () => ({
  captureException: mockCaptureException,
}));

import { GET } from '../route';

describe('GET /api/health', () => {
  const originalMockMode = process.env.USE_MOCK_DATA;
  const originalProjectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.USE_MOCK_DATA = 'true';
    delete process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
    mockGetAll.mockResolvedValue([{ slug: 'test-brewery' }]);
  });

  afterEach(() => {
    process.env.USE_MOCK_DATA = originalMockMode;
    if (originalProjectId === undefined) {
      delete process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
    } else {
      process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = originalProjectId;
    }
  });

  it('returns a healthy liveness payload with cache prevention headers', async () => {
    const res = await GET(new Request('http://localhost:3000/api/health'));

    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(res.headers.get('x-health-status')).toBe('ok');

    const json = await res.json();
    expect(json.status).toBe('ok');
    expect(json.checks.app).toBe('ok');
    expect(json.checks.dataSource).toBe('mock');
    expect(json.checks.content).toBe('skipped');
    expect(typeof json.timestamp).toBe('string');
    expect(typeof json.uptimeSeconds).toBe('number');
  });

  it('returns 503 when production has no usable content source', async () => {
    process.env.USE_MOCK_DATA = 'false';

    const res = await GET(new Request('http://localhost:3000/api/health'));

    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.status).toBe('error');
    expect(json.checks.dataSource).toBe('unconfigured');
  });

  it('performs a deep content check when requested', async () => {
    const res = await GET(new Request('http://localhost:3000/api/health?deep=1'));

    expect(res.status).toBe(200);
    expect(mockGetAll).toHaveBeenCalledTimes(1);

    const json = await res.json();
    expect(json.checks.content).toBe('ok');
  });

  it('returns 503 and reports the failure when the deep content check throws', async () => {
    const failure = new Error('Sanity unavailable');
    mockGetAll.mockRejectedValueOnce(failure);

    const res = await GET(new Request('http://localhost:3000/api/health?deep=1'));

    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.status).toBe('error');
    expect(json.checks.content).toBe('error');
    expect(mockCaptureException).toHaveBeenCalledWith(
      failure,
      expect.objectContaining({ route: '/api/health' })
    );
  });

  it('returns 503 when the deep content check finds no records', async () => {
    mockGetAll.mockResolvedValueOnce([]);

    const res = await GET(new Request('http://localhost:3000/api/health?deep=1'));

    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.checks.content).toBe('empty');
  });
});
