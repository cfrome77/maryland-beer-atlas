import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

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

describe('GET /api/breweries error monitoring', () => {
  it('reports unexpected repository failures to the monitoring service', async () => {
    const failure = new Error('repository unavailable');
    mockGetAll.mockRejectedValueOnce(failure);

    const res = await GET(new NextRequest('http://localhost:3000/api/breweries'));

    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({ error: 'repository unavailable' });
    expect(mockCaptureException).toHaveBeenCalledWith(
      failure,
      expect.objectContaining({ route: '/api/breweries' })
    );
  });
});
