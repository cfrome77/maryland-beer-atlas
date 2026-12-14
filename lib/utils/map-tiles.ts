import type { StyleSpecification } from 'maplibre-gl';

export const OSM_ATTRIBUTION = '© OpenStreetMap contributors';

/**
 * Default raster provider is Stadia Maps. Stadia allows keyless requests from
 * localhost for development, but production deployments must supply
 * NEXT_PUBLIC_MAP_TILE_KEY.
 */
export const DEFAULT_MAP_TILE_URL =
  'https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}.png';

export const DEFAULT_MAP_TILE_ATTRIBUTION =
  '© Stadia Maps © OpenMapTiles © OpenStreetMap contributors';

export const MAP_TILE_MAX_ZOOM = 19;

const TILE_KEY_QUERY_PARAM = 'api_key';

export interface MapTileConfigInput {
  url?: string;
  key?: string;
  attribution?: string;
}

export interface MapTileConfig {
  tileUrl: string;
  attribution: string;
  maxZoom: number;
}

function applyTileKey(template: string, key?: string): string {
  if (template.includes('{key}')) {
    return template.replace(/\{key\}/g, key ? encodeURIComponent(key) : '');
  }
  if (!key) return template;
  const separator = template.includes('?') ? '&' : '?';
  return `${template}${separator}${TILE_KEY_QUERY_PARAM}=${encodeURIComponent(key)}`;
}

export function resolveMapTileConfig(input: MapTileConfigInput = {}): MapTileConfig {
  const template = input.url?.trim() || DEFAULT_MAP_TILE_URL;
  return {
    tileUrl: applyTileKey(template, input.key?.trim()),
    attribution: input.attribution?.trim() || DEFAULT_MAP_TILE_ATTRIBUTION,
    maxZoom: MAP_TILE_MAX_ZOOM,
  };
}

export function getMapTileConfig(): MapTileConfig {
  return resolveMapTileConfig({
    url: process.env.NEXT_PUBLIC_MAP_TILE_URL,
    key: process.env.NEXT_PUBLIC_MAP_TILE_KEY,
    attribution: process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION,
  });
}

export function createMapStyle(): StyleSpecification {
  const { tileUrl, attribution, maxZoom } = getMapTileConfig();

  return {
    version: 8,
    sources: {
      'osm-tiles': {
        type: 'raster',
        tiles: [tileUrl],
        tileSize: 256,
        attribution,
        maxzoom: maxZoom,
      },
    },
    layers: [
      {
        id: 'osm-tiles-layer',
        type: 'raster',
        source: 'osm-tiles',
        minzoom: 0,
        maxzoom: maxZoom,
      },
    ],
  };
}
