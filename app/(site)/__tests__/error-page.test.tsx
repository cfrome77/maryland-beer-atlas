import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const { mockCaptureException } = vi.hoisted(() => ({
  mockCaptureException: vi.fn(),
}));

vi.mock('@/lib/monitoring/error', () => ({
  captureException: mockCaptureException,
}));

import ErrorPage from '../../error';

describe('app/error.tsx', () => {
  it('reports the thrown error to monitoring and shows accurate copy', () => {
    const error = Object.assign(new Error('render failed'), { digest: 'abc123' });
    const reset = vi.fn();

    render(<ErrorPage error={error} reset={reset} />);

    expect(mockCaptureException).toHaveBeenCalledWith(error, {
      route: 'app/error-boundary',
      extra: { digest: 'abc123' },
    });
    expect(
      screen.getByText(/The error has been logged so our team can investigate/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Our team has been notified/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Reference: abc123/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
