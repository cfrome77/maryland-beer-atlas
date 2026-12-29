import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SiteAnalytics } from '../site-analytics';

// Both packages inject scripts into document.head on mount; mocking them keeps
// this test about our own gate rather than their injection internals.
vi.mock('@vercel/analytics/next', () => ({
  Analytics: () => <span data-testid="vercel-analytics" />,
}));
vi.mock('@vercel/speed-insights/next', () => ({
  SpeedInsights: () => <span data-testid="vercel-speed-insights" />,
}));

describe('SiteAnalytics', () => {
  it('renders nothing when the deployment is not Vercel', () => {
    const { container } = render(<SiteAnalytics enabled={false} />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByTestId('vercel-analytics')).not.toBeInTheDocument();
    expect(screen.queryByTestId('vercel-speed-insights')).not.toBeInTheDocument();
  });

  it('mounts pageviews and speed insights together on Vercel', () => {
    render(<SiteAnalytics enabled />);

    expect(screen.getByTestId('vercel-analytics')).toBeInTheDocument();
    expect(screen.getByTestId('vercel-speed-insights')).toBeInTheDocument();
  });
});
