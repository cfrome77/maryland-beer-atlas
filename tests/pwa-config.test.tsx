import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import nextConfig from '../next.config';
import manifest from '../app/manifest';
import OfflinePage from '../app/(site)/offline/page';

describe('PWA configuration', () => {
  it('serves the service worker without HTTP caching and at root scope', async () => {
    const rules = await nextConfig.headers!();
    const swRule = rules.find((rule) => rule.source === '/sw.js');

    expect(swRule).toBeDefined();

    const headers = Object.fromEntries(
      swRule!.headers.map((header) => [header.key, header.value])
    );

    expect(headers['Content-Type']).toContain('application/javascript');
    expect(headers['Cache-Control']).toContain('no-store');
    expect(headers['Service-Worker-Allowed']).toBe('/');
    // The general page CSP already allows the worker's tile and image fetches.
    expect(headers['Content-Security-Policy']).toBeUndefined();
  });

  it('declares an installable standalone manifest', () => {
    const webManifest = manifest();

    expect(webManifest.start_url).toBe('/');
    expect(webManifest.scope).toBe('/');
    expect(webManifest.display).toBe('standalone');
    expect(webManifest.icons?.map((icon) => icon.src)).toEqual(
      expect.arrayContaining(['/icons/icon-192.png', '/icons/icon-512.png'])
    );
  });

  it('renders a useful offline fallback with links to cached sections', () => {
    render(<OfflinePage />);

    expect(
      screen.getByRole('heading', { name: /You are off the grid/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Beer Trails/i })).toHaveAttribute(
      'href',
      '/trails'
    );
    expect(screen.getByRole('link', { name: /Breweries/i })).toHaveAttribute(
      'href',
      '/breweries'
    );
    expect(screen.getByText(/Reconnect to load fresh operating hours/i)).toBeInTheDocument();
  });
});
