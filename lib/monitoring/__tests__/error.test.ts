import { afterEach, describe, expect, it, vi } from 'vitest';

const { mockSentryCaptureException } = vi.hoisted(() => ({
  mockSentryCaptureException: vi.fn(),
}));

vi.mock('@sentry/nextjs', () => ({
  captureException: mockSentryCaptureException,
}));

import { captureException, normalizeError } from '../error';

describe('error monitoring', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    mockSentryCaptureException.mockClear();
  });

  it('normalizes non-Error values', () => {
    expect(normalizeError('boom').message).toBe('boom');
    expect(normalizeError({ reason: 'bad' }).message).toBe('Unknown error');
  });

  it('reports the error to Sentry with route and extra context', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('database unavailable');

    const captured = captureException(error, {
      route: '/api/breweries',
      tags: { method: 'GET' },
      extra: { requestId: 'req-123' },
    });

    expect(captured).toBe(error);
    expect(mockSentryCaptureException).toHaveBeenCalledWith(error, {
      tags: { method: 'GET', route: '/api/breweries' },
      extra: { requestId: 'req-123' },
    });
    expect(consoleError).toHaveBeenCalledWith(
      '[monitoring] /api/breweries error:',
      error
    );
  });

  it('reports a normalized Error when a string is thrown', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    captureException('unexpected failure', { route: 'app/error-boundary' });

    const reported = mockSentryCaptureException.mock.calls[0][0];
    expect(reported).toBeInstanceOf(Error);
    expect(reported.message).toBe('unexpected failure');
    expect(mockSentryCaptureException.mock.calls[0][1].tags).toEqual({
      route: 'app/error-boundary',
    });
  });
});
