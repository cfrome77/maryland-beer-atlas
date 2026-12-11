import { describe, it, expect, vi } from 'vitest';
import { makeMarkerKeyboardOperable } from '@/components/ui/map-view';

describe('Map marker keyboard accessibility', () => {
  function createMarker(label: string, afterActivate?: () => void) {
    const el = document.createElement('div');
    const onClick = vi.fn();
    el.addEventListener('click', onClick);
    makeMarkerKeyboardOperable(el, label, afterActivate);
    document.body.appendChild(el);
    return { el, onClick };
  }

  it('exposes button semantics and a descriptive accessible name', () => {
    const { el } = createMarker('View details for Flying Dog Brewery');

    expect(el).toHaveAttribute('role', 'button');
    expect(el).toHaveAttribute('tabindex', '0');
    expect(el).toHaveAttribute('aria-label', 'View details for Flying Dog Brewery');
  });

  it('activates the marker with Enter and Space', () => {
    const afterActivate = vi.fn();
    const { el, onClick } = createMarker('View details for Flying Dog Brewery', afterActivate);

    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(afterActivate).toHaveBeenCalledTimes(1);

    el.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(afterActivate).toHaveBeenCalledTimes(2);
  });

  it('ignores keys that should not activate the marker', () => {
    const { el, onClick } = createMarker('View details for Flying Dog Brewery');

    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(onClick).not.toHaveBeenCalled();
  });
});
