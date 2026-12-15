import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cacheUrlsForOffline,
  registerServiceWorker,
  shouldRegisterServiceWorker,
} from '@/lib/pwa/service-worker';
import { OfflineIndicator } from '@/components/pwa/offline-indicator';
import { CONNECTION_STATE_SCRIPT } from '@/lib/pwa/connection';
import { SaveItineraryButton } from '@/components/pwa/save-itinerary-button';
import { ServiceWorkerRegistration } from '@/components/pwa/service-worker-registration';

vi.mock('@/lib/pwa/service-worker', () => ({
  registerServiceWorker: vi.fn(),
  cacheUrlsForOffline: vi.fn(),
  shouldRegisterServiceWorker: vi.fn(() => true),
  isServiceWorkerSupported: vi.fn(() => true),
}));

function setNavigatorOnline(isOnline: boolean) {
  Object.defineProperty(navigator, 'onLine', {
    configurable: true,
    value: isOnline,
  });
}

describe('PWA UI components', () => {
  beforeEach(() => {
    vi.mocked(registerServiceWorker).mockReset();
    vi.mocked(cacheUrlsForOffline).mockReset();
    vi.mocked(shouldRegisterServiceWorker).mockReturnValue(true);
    setNavigatorOnline(true);
  });

  afterEach(() => {
    delete document.documentElement.dataset.connection;
    vi.restoreAllMocks();
  });

  it('registers the service worker once on mount', async () => {
    render(<ServiceWorkerRegistration />);

    await waitFor(() => {
      expect(registerServiceWorker).toHaveBeenCalledTimes(1);
    });
  });

  it('renders a status banner that CSS hides while online', () => {
    render(<OfflineIndicator />);

    const banner = screen.getByRole('status');
    expect(banner).toHaveAttribute('data-offline-banner');
    expect(banner).toHaveTextContent(
      /You are offline\. Saved brewery and trail details are still available\./
    );
  });

  it('sets the connection state before hydration and follows connectivity events', () => {
    const runConnectionScript = () => {
      new Function(CONNECTION_STATE_SCRIPT)();
    };

    setNavigatorOnline(false);
    runConnectionScript();
    expect(document.documentElement.dataset.connection).toBe('offline');

    setNavigatorOnline(true);
    window.dispatchEvent(new Event('online'));
    expect(document.documentElement.dataset.connection).toBe('online');

    setNavigatorOnline(false);
    window.dispatchEvent(new Event('offline'));
    expect(document.documentElement.dataset.connection).toBe('offline');
  });

  it('saves a trail itinerary and its brewery pages for offline use', async () => {
    vi.mocked(cacheUrlsForOffline).mockResolvedValue({ cached: 3, total: 3 });

    render(
      <SaveItineraryButton
        trailSlug="downtown-frederick-taproom-walk"
        brewerySlugs={['monocacy-brewing-company', 'idiom-brewing-co']}
      />
    );

    const button = await screen.findByRole('button', {
      name: 'Save trail for offline',
    });
    fireEvent.click(button);

    await waitFor(() => {
      expect(cacheUrlsForOffline).toHaveBeenCalledWith([
        '/trails/downtown-frederick-taproom-walk',
        '/breweries/monocacy-brewing-company',
        '/breweries/idiom-brewing-co',
      ]);
    });
    expect(
      await screen.findByRole('button', { name: 'Saved for offline' })
    ).toBeDisabled();
  });

  it('offers a retry when the offline save fails', async () => {
    vi.mocked(cacheUrlsForOffline).mockRejectedValue(new Error('offline cache failed'));

    render(<SaveItineraryButton trailSlug="trail" brewerySlugs={['brewery']} />);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Save trail for offline' })
    );

    expect(
      await screen.findByRole('button', { name: 'Retry offline save' })
    ).toBeEnabled();
  });

  it('hides the save control when service workers are unavailable', async () => {
    vi.mocked(shouldRegisterServiceWorker).mockReturnValue(false);

    render(<SaveItineraryButton trailSlug="trail" brewerySlugs={['brewery']} />);

    await waitFor(() => {
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });
});
