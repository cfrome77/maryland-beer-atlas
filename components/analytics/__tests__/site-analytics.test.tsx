import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SiteAnalytics } from '../site-analytics';
import { umamiScript } from '../umami-events';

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

describe('umamiScript', () => {
  it('returns nothing without a website ID', () => {
    expect(umamiScript(undefined)).toBeNull();
    expect(umamiScript('   ')).toBeNull();
  });

  it('defaults to the Umami Cloud script', () => {
    expect(umamiScript('abc-123')).toEqual({
      src: 'https://cloud.umami.is/script.js',
      websiteId: 'abc-123',
    });
  });

  it('accepts a self-hosted script URL', () => {
    expect(umamiScript('abc-123', 'https://stats.example.com/script.js')).toEqual({
      src: 'https://stats.example.com/script.js',
      websiteId: 'abc-123',
    });
  });
});
