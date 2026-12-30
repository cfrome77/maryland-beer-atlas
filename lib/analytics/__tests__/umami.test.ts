import { afterEach, describe, expect, it, vi } from 'vitest';
import { trackEvent } from '../umami';

describe('trackEvent', () => {
  afterEach(() => {
    delete window.umami;
  });

  it('does nothing before the script has loaded', () => {
    expect(() => trackEvent('outbound', { host: 'example.com' })).not.toThrow();
  });

  it('forwards the event and its data to Umami', () => {
    const track = vi.fn();
    window.umami = { track };

    trackEvent('trail-add', { brewery: '1623 Brewing' });

    expect(track).toHaveBeenCalledWith('trail-add', { brewery: '1623 Brewing' });
  });

  it('drops empty values instead of sending them', () => {
    const track = vi.fn();
    window.umami = { track };

    trackEvent('filter', { name: 'county', value: '', extra: null });

    expect(track).toHaveBeenCalledWith('filter', { name: 'county' });
  });

  it('sends no data object when nothing survives', () => {
    const track = vi.fn();
    window.umami = { track };

    trackEvent('search-empty', { term: '   ' });

    expect(track).toHaveBeenCalledWith('search-empty', undefined);
  });
});
