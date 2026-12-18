import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act } from '@testing-library/react';
import React from 'react';
import MapView, { MAX_CLUSTER_ZOOM } from '@/components/ui/map-view';
import { Brewery } from '@/lib/types';

interface MockMapInstance {
  zoom: number;
  handlers: Record<string, Array<() => void>>;
  emit: (event: string) => void;
  flyTo: ReturnType<typeof vi.fn>;
  fitBounds: ReturnType<typeof vi.fn>;
  getZoom: () => number;
}

interface MockMarkerInstance {
  options: { element: HTMLElement; offset?: [number, number] };
  togglePopup: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
}

const { maps, markers } = vi.hoisted(() => ({
  maps: [] as MockMapInstance[],
  markers: [] as MockMarkerInstance[],
}));

vi.mock('maplibre-gl', () => {
  class MockMap implements MockMapInstance {
    zoom = 7.5;
    handlers: Record<string, Array<() => void>> = {};
    flyTo = vi.fn();
    fitBounds = vi.fn();
    addControl = vi.fn();
    resize = vi.fn();
    remove = vi.fn();
    addSource = vi.fn();
    addLayer = vi.fn();
    getSource = vi.fn();
    getLayer = vi.fn();
    removeSource = vi.fn();
    removeLayer = vi.fn();
    isStyleLoaded = vi.fn().mockReturnValue(true);
    getZoom = vi.fn(() => this.zoom);

    constructor() {
      maps.push(this);
    }

    on = vi.fn((event: string, cb: () => void) => {
      (this.handlers[event] ||= []).push(cb);
      if (event === 'load' || event === 'style.load') cb();
    });

    once = vi.fn();

    emit(event: string) {
      (this.handlers[event] || []).forEach((cb) => cb());
    }
  }

  class MockMarker implements MockMarkerInstance {
    options: { element: HTMLElement; offset?: [number, number] };
    setLngLat = vi.fn().mockReturnThis();
    setPopup = vi.fn().mockReturnThis();
    addTo = vi.fn().mockReturnThis();
    remove = vi.fn();
    togglePopup = vi.fn();
    getPopup = vi.fn(() => ({ isOpen: () => false }));

    constructor(options: { element: HTMLElement; offset?: [number, number] }) {
      this.options = options;
      markers.push(this);
    }
  }

  class MockPopup {
    setDOMContent = vi.fn().mockReturnThis();
    on = vi.fn();
    getElement = vi.fn(() => document.createElement('div'));
  }

  class MockLngLatBounds {
    extend = vi.fn().mockReturnThis();
  }

  return {
    Map: MockMap,
    NavigationControl: vi.fn(),
    Marker: MockMarker,
    Popup: MockPopup,
    LngLatBounds: MockLngLatBounds,
    setWorkerUrl: vi.fn(),
    getVersion: vi.fn(() => 'test'),
  };
});

const sharedBuildingBreweries: Brewery[] = [
  {
    id: 'key-brewing-co',
    slug: 'key-brewing-co',
    name: 'Key Brewing Co.',
    type: 'Microbrewery',
    region: 'Central',
    status: 'Open',
    address: '1 N Haven St',
    city: 'Baltimore',
    county: 'Baltimore City',
    state: 'MD',
    zipCode: '21224',
    phone: '410-477-2337',
    website: 'http://www.keybrewing.com',
    socialLinks: {},
    coordinates: { lat: 39.292972, lng: -76.562202 },
    description: 'Key Brewing in Baltimore.',
    image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
    hours: [],
    structuredHours: [],
    beerStyles: ['IPA'],
    amenities: [],
    featured: false,
    lastVerified: '2026-12-17',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
  },
  {
    id: 'monument-city-brewing-co',
    slug: 'monument-city-brewing-co',
    name: 'Monument City Brewing Co',
    type: 'Microbrewery',
    region: 'Central',
    status: 'Open',
    address: '1 N Haven St Ste A',
    city: 'Baltimore',
    county: 'Baltimore City',
    state: 'MD',
    zipCode: '21224',
    phone: '410-599-3008',
    website: 'http://www.monumentcitybrewing.com',
    socialLinks: {},
    coordinates: { lat: 39.292567, lng: -76.562127 },
    description: 'Monument City Brewing in Baltimore.',
    image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
    hours: [],
    structuredHours: [],
    beerStyles: ['Stout'],
    amenities: [],
    featured: false,
    lastVerified: '2026-12-17',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
  },
];

function activeMarkers(): MockMarkerInstance[] {
  return markers.filter((marker) => marker.remove.mock.calls.length === 0);
}

function markerFor(name: string): MockMarkerInstance | undefined {
  return activeMarkers().find(
    (marker) => marker.options.element.getAttribute('aria-label') === `View details for ${name}`
  );
}

describe('MapView shared-building markers', () => {
  let originalGetContext: typeof HTMLCanvasElement.prototype.getContext;
  let originalWebGL2Context: unknown;

  beforeEach(() => {
    maps.length = 0;
    markers.length = 0;
    originalGetContext = HTMLCanvasElement.prototype.getContext;
    originalWebGL2Context = (window as unknown as Record<string, unknown>).WebGL2RenderingContext;
    (window as unknown as Record<string, unknown>).WebGL2RenderingContext = class WebGL2RenderingContext {};
    HTMLCanvasElement.prototype.getContext = vi.fn().mockImplementation((contextType: string) => {
      if (contextType === 'webgl2' || contextType === 'experimental-webgl2') {
        return {} as WebGL2RenderingContext;
      }
      return null;
    });
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    if (originalWebGL2Context !== undefined) {
      (window as unknown as Record<string, unknown>).WebGL2RenderingContext = originalWebGL2Context;
    } else {
      delete (window as unknown as Record<string, unknown>).WebGL2RenderingContext;
    }
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('gives each shared-building brewery its own offset pin once zoomed past clustering', () => {
    render(
      <MapView
        breweries={sharedBuildingBreweries}
        selectedBrewery={null}
        onSelectBrewery={() => {}}
      />
    );

    // At the default statewide zoom the two breweries share a single cluster pin.
    expect(activeMarkers()).toHaveLength(1);

    act(() => {
      maps[0].zoom = 15;
      maps[0].emit('zoomend');
    });

    const pins = activeMarkers();
    expect(pins).toHaveLength(2);

    const keyPin = markerFor('Key Brewing Co.');
    const monumentPin = markerFor('Monument City Brewing Co');
    expect(keyPin).toBeDefined();
    expect(monumentPin).toBeDefined();
    expect(keyPin?.options.offset).toBeDefined();
    expect(monumentPin?.options.offset).toBeDefined();
    expect(keyPin?.options.offset).not.toEqual(monumentPin?.options.offset);
  });

  it('zooms in and opens the popup for a brewery selected while still clustered', () => {
    const { rerender } = render(
      <MapView
        breweries={sharedBuildingBreweries}
        selectedBrewery={null}
        onSelectBrewery={() => {}}
      />
    );

    expect(activeMarkers()).toHaveLength(1);

    rerender(
      <MapView
        breweries={sharedBuildingBreweries}
        selectedBrewery={sharedBuildingBreweries[0]}
        onSelectBrewery={() => {}}
      />
    );

    expect(maps[0].flyTo).toHaveBeenCalledWith(
      expect.objectContaining({ zoom: expect.any(Number) })
    );
    const flyToArgs = maps[0].flyTo.mock.calls.at(-1)?.[0] as { zoom: number };
    expect(flyToArgs.zoom).toBeGreaterThanOrEqual(MAX_CLUSTER_ZOOM);

    // Simulate the map finishing the fly-to; markers rebuild at the new zoom and
    // the pending selection should open its popup.
    act(() => {
      maps[0].zoom = flyToArgs.zoom;
      maps[0].emit('zoomend');
    });

    expect(activeMarkers()).toHaveLength(2);
    expect(markerFor('Key Brewing Co.')?.togglePopup).toHaveBeenCalled();
    expect(markerFor('Monument City Brewing Co')?.togglePopup).not.toHaveBeenCalled();
  });
});
