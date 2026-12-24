import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PrivacyAnalytics } from '../privacy-analytics';
import { ANALYTICS_CONSENT_STORAGE_KEY } from '@/lib/analytics/consent';

vi.mock('next/script', () => ({
  default: ({ src, ...props }: { src: string } & Record<string, unknown>) => (
    <div data-testid="analytics-script" data-src={src} {...props} />
  ),
}));

describe('PrivacyAnalytics', () => {
  const originalWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

  beforeEach(() => {
    window.localStorage.clear();
    process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID = '5c9b0e5c-1f4b-4a2e-9c3d-6f1a2b3c4d5e';
  });

  afterEach(() => {
    if (originalWebsiteId === undefined) {
      delete process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
    } else {
      process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID = originalWebsiteId;
    }
  });

  it('renders no banner or script when analytics is not configured', () => {
    delete process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

    render(<PrivacyAnalytics />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByTestId('analytics-script')).not.toBeInTheDocument();
  });

  it('asks for consent and only loads analytics after acceptance', async () => {
    render(<PrivacyAnalytics />);

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.queryByTestId('analytics-script')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Accept analytics' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('analytics-script')).toHaveAttribute(
      'data-website-id',
      '5c9b0e5c-1f4b-4a2e-9c3d-6f1a2b3c4d5e'
    );
    expect(screen.getByTestId('analytics-script')).toHaveAttribute(
      'data-src',
      'https://cloud.umami.is/script.js'
    );
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe('granted');
  });

  it('does not load analytics when consent is declined', async () => {
    render(<PrivacyAnalytics />);

    await screen.findByRole('dialog');
    fireEvent.click(screen.getByRole('button', { name: 'Decline' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.queryByTestId('analytics-script')).not.toBeInTheDocument();
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe('denied');
  });

  it('honors a previously stored consent decision without showing the banner', async () => {
    window.localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, 'granted');

    render(<PrivacyAnalytics />);

    expect(await screen.findByTestId('analytics-script')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
