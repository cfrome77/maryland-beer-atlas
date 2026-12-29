import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PrivacyAnalytics } from '../privacy-analytics';
import { ANALYTICS_CONSENT_STORAGE_KEY } from '@/lib/analytics/consent';

vi.mock('next/navigation', () => ({
  usePathname: () => '/breweries',
}));

const sendBeacon = vi.fn(() => true);

describe('PrivacyAnalytics', () => {
  const originalFlag = process.env.NEXT_PUBLIC_ANALYTICS_ENABLED;

  beforeEach(() => {
    window.localStorage.clear();
    sendBeacon.mockClear();
    process.env.NEXT_PUBLIC_ANALYTICS_ENABLED = 'true';
    Object.defineProperty(window.navigator, 'sendBeacon', {
      value: sendBeacon,
      configurable: true,
    });
  });

  afterEach(() => {
    if (originalFlag === undefined) {
      delete process.env.NEXT_PUBLIC_ANALYTICS_ENABLED;
    } else {
      process.env.NEXT_PUBLIC_ANALYTICS_ENABLED = originalFlag;
    }
  });

  it('renders nothing and sends nothing when analytics is switched off', () => {
    delete process.env.NEXT_PUBLIC_ANALYTICS_ENABLED;

    render(<PrivacyAnalytics />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(sendBeacon).not.toHaveBeenCalled();
  });

  it('asks for consent before counting anything', async () => {
    render(<PrivacyAnalytics />);

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(sendBeacon).not.toHaveBeenCalled();
  });

  it('stays silent when the visitor declines', async () => {
    render(<PrivacyAnalytics />);

    fireEvent.click(await screen.findByRole('button', { name: 'Decline' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(sendBeacon).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe('denied');
  });

  it('beacons to the first-party endpoint after acceptance', async () => {
    render(<PrivacyAnalytics />);

    fireEvent.click(await screen.findByRole('button', { name: 'Accept analytics' }));

    await waitFor(() => {
      expect(sendBeacon).toHaveBeenCalledTimes(1);
    });
    expect(sendBeacon).toHaveBeenCalledWith('/api/analytics/collect', expect.anything());
    expect(window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)).toBe('granted');
  });

  it('honours a stored decision without asking again', async () => {
    window.localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, 'granted');

    render(<PrivacyAnalytics />);

    await waitFor(() => {
      expect(sendBeacon).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
