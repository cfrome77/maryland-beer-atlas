import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  createMapStyle,
  DEFAULT_MAP_TILE_ATTRIBUTION,
  DEFAULT_MAP_TILE_URL,
  getMapTileConfig,
  OSM_ATTRIBUTION,
  resolveMapTileConfig,
} from '../map-tiles';

const OSM_TILE_SERVER = 'tile.openstreetmap.org';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('resolveMapTileConfig', () => {
  it('defaults to a production tile provider instead of the OSM public tile server', () => {
    const config = resolveMapTileConfig();

    expect(config.tileUrl).toBe(DEFAULT_MAP_TILE_URL);
    expect(config.tileUrl).not.toContain(OSM_TILE_SERVER);
    expect(config.tileUrl).toContain('{z}/{x}/{y}');
    expect(config.attribution).toContain(OSM_ATTRIBUTION);
    expect(config.maxZoom).toBe(19);
  });

  it('appends the provider key to a custom tile URL', () => {
    const config = resolveMapTileConfig({
      url: 'https://tiles.example.com/{z}/{x}/{y}.png',
      key: 'abc123',
    });

    expect(config.tileUrl).toBe('https://tiles.example.com/{z}/{x}/{y}.png?api_key=abc123');
  });

  it('preserves existing query parameters when appending the key', () => {
    const config = resolveMapTileConfig({
      url: 'https://tiles.example.com/{z}/{x}/{y}.png?style=light',
      key: 'abc123',
    });

    expect(config.tileUrl).toBe(
      'https://tiles.example.com/{z}/{x}/{y}.png?style=light&api_key=abc123'
    );
  });

  it('substitutes an explicit {key} placeholder', () => {
    const config = resolveMapTileConfig({
      url: 'https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key={key}',
      key: 'a b&c',
    });

    expect(config.tileUrl).toBe(
      'https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=a%20b%26c'
    );
  });

  it('omits the key parameter when no key is configured', () => {
    const config = resolveMapTileConfig({
      url: 'https://tiles.example.com/{z}/{x}/{y}.png',
    });

    expect(config.tileUrl).toBe('https://tiles.example.com/{z}/{x}/{y}.png');
  });

  it('honours a custom attribution override while keeping OSM credit by default', () => {
    expect(resolveMapTileConfig().attribution).toBe(DEFAULT_MAP_TILE_ATTRIBUTION);

    const config = resolveMapTileConfig({
      url: 'https://tiles.example.com/{z}/{x}/{y}.png',
      attribution: '© Example Maps © OpenStreetMap contributors',
    });

    expect(config.attribution).toBe('© Example Maps © OpenStreetMap contributors');
  });
});

describe('getMapTileConfig', () => {
  it('reads the tile provider settings from the environment', () => {
    vi.stubEnv('NEXT_PUBLIC_MAP_TILE_URL', 'https://tiles.example.com/{z}/{x}/{y}.png');
    vi.stubEnv('NEXT_PUBLIC_MAP_TILE_KEY', 'env-key');
    vi.stubEnv('NEXT_PUBLIC_MAP_TILE_ATTRIBUTION', '© Example © OpenStreetMap contributors');

    const config = getMapTileConfig();

    expect(config.tileUrl).toBe('https://tiles.example.com/{z}/{x}/{y}.png?api_key=env-key');
    expect(config.attribution).toBe('© Example © OpenStreetMap contributors');
  });
});

describe('createMapStyle', () => {
  it('builds a raster style backed by the configured provider', () => {
    vi.stubEnv('NEXT_PUBLIC_MAP_TILE_URL', 'https://tiles.example.com/{z}/{x}/{y}.png');
    vi.stubEnv('NEXT_PUBLIC_MAP_TILE_KEY', 'env-key');
    vi.stubEnv('NEXT_PUBLIC_MAP_TILE_ATTRIBUTION', '');

    const style = createMapStyle();
    const source = style.sources['osm-tiles'] as unknown as {
      type: string;
      tiles: string[];
      attribution: string;
    };

    expect(style.version).toBe(8);
    expect(source.type).toBe('raster');
    expect(source.tiles).toEqual(['https://tiles.example.com/{z}/{x}/{y}.png?api_key=env-key']);
    expect(source.attribution).toContain(OSM_ATTRIBUTION);
    expect(style.layers[0]).toMatchObject({
      id: 'osm-tiles-layer',
      type: 'raster',
      source: 'osm-tiles',
    });
  });

  it('never points production traffic at the OSM public tile server', () => {
    const style = createMapStyle();
    const source = style.sources['osm-tiles'] as unknown as { tiles: string[] };

    expect(source.tiles.join(' ')).not.toContain(OSM_TILE_SERVER);
  });
});

describe('map components', () => {
  it.each([
    'components/ui/map-view.tsx',
    'components/ui/brewery-detail-map.tsx',
  ])('%s uses the shared tile configuration', (file) => {
    const source = readFileSync(path.join(process.cwd(), file), 'utf8');

    expect(source).toContain('createMapStyle');
    expect(source).not.toContain(OSM_TILE_SERVER);
  });
});
