'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { Brewery, BeerTrail, BreweryOperatingStatus } from '@/lib/types';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import { isBreweryOpenNow, getMarylandDateComponents, formatPeriods } from '@/lib/utils/hours';
import { getDirectionsUrls } from '@/lib/utils/directions';
import { createMapStyle } from '@/lib/utils/map-tiles';
import { configureMapWorker } from '@/lib/utils/map-worker';
import { toTripWaypoint } from '@/lib/trip/trip';
import { getTripSnapshot, toggleWaypoint } from '@/lib/trip/store';

interface MapViewProps {
  breweries: Brewery[];
  selectedBrewery: Brewery | null;
  onSelectBrewery: (brewery: Brewery) => void;
  trails?: BeerTrail[];
  activeTrailId?: string | null;
  className?: string;
}

export interface BreweryCluster {
  id: string;
  isCluster: boolean;
  breweries: Brewery[];
  center: { lat: number; lng: number };
  /** Pixel offset used to keep pins for co-located breweries from covering each other. */
  offset?: [number, number];
  bounds?: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  };
}

/**
 * At and above this zoom every brewery gets its own pin. Clustering further in
 * would trap breweries that share a building (identical coordinates) inside a
 * cluster that can never be split.
 */
export const MAX_CLUSTER_ZOOM = 13;

const WORLD_SIZE_AT_ZOOM_ZERO = 512;
const MIN_MARKER_SEPARATION_PX = 30;
const SPREAD_RADIUS_PX = 26;

function projectToPixels(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const worldSize = WORLD_SIZE_AT_ZOOM_ZERO * Math.pow(2, zoom);
  const sinLat = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * worldSize,
    y: (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * worldSize,
  };
}

function toSingleCluster(brewery: Brewery): BreweryCluster {
  const { lat, lng } = brewery.coordinates;
  return {
    id: brewery.id,
    isCluster: false,
    breweries: [brewery],
    center: { lat, lng },
    bounds: { minLat: lat, maxLat: lat, minLng: lng, maxLng: lng },
  };
}

/**
 * Fans out pins that would render on top of each other. Offsets are in screen
 * pixels so the underlying coordinates (and popup anchors) stay accurate.
 */
function applyMarkerOffsets(clusters: BreweryCluster[], zoom: number): BreweryCluster[] {
  const result = clusters.map((cluster) => ({ ...cluster }));
  const assigned = new Set<number>();

  for (let i = 0; i < result.length; i++) {
    if (assigned.has(i)) continue;

    const group = [i];
    assigned.add(i);
    const base = projectToPixels(result[i].center.lat, result[i].center.lng, zoom);

    for (let j = i + 1; j < result.length; j++) {
      if (assigned.has(j)) continue;
      const point = projectToPixels(result[j].center.lat, result[j].center.lng, zoom);
      if (Math.hypot(point.x - base.x, point.y - base.y) < MIN_MARKER_SEPARATION_PX) {
        group.push(j);
        assigned.add(j);
      }
    }

    if (group.length < 2) continue;

    const radius = Math.max(
      SPREAD_RADIUS_PX,
      (group.length * MIN_MARKER_SEPARATION_PX) / (2 * Math.PI)
    );

    group.forEach((index, position) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * position) / group.length;
      result[index] = {
        ...result[index],
        offset: [
          Math.round(Math.cos(angle) * radius),
          Math.round(Math.sin(angle) * radius),
        ],
      };
    });
  }

  return result;
}

function escapeHtml(str?: string | null): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function makeMarkerKeyboardOperable(
  el: HTMLElement,
  label: string,
  afterActivate?: () => void
): void {
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.setAttribute('aria-label', label);
  el.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      el.click();
      afterActivate?.();
    }
  });
}

function openMarkerPopup(marker: maplibregl.Marker): void {
  const popup = typeof marker.getPopup === 'function' ? marker.getPopup() : undefined;
  if (popup && popup.isOpen()) return;
  marker.togglePopup();
}

export function clusterBreweries(breweries: Brewery[], zoom: number): BreweryCluster[] {
  const valid = breweries.filter(
    (b) =>
      b.coordinates &&
      typeof b.coordinates.lat === 'number' &&
      typeof b.coordinates.lng === 'number' &&
      !isNaN(b.coordinates.lat) &&
      !isNaN(b.coordinates.lng) &&
      b.coordinates.lat >= -90 &&
      b.coordinates.lat <= 90 &&
      b.coordinates.lng >= -180 &&
      b.coordinates.lng <= 180
  );

  if (valid.length === 0) {
    return [];
  }

  if (zoom >= MAX_CLUSTER_ZOOM) {
    return applyMarkerOffsets(valid.map(toSingleCluster), zoom);
  }

  if (valid.length === 1) {
    return [toSingleCluster(valid[0])];
  }

  // Distance threshold scales dynamically with zoom level
  const threshold = Math.max(0.008, 1.2 / Math.pow(2, Math.max(0, zoom - 5)));

  const clusters: BreweryCluster[] = [];
  const visited = new Set<string>();

  for (let i = 0; i < valid.length; i++) {
    const current = valid[i];
    if (visited.has(current.id)) continue;

    visited.add(current.id);
    const clusterMembers: Brewery[] = [current];

    for (let j = i + 1; j < valid.length; j++) {
      const candidate = valid[j];
      if (visited.has(candidate.id)) continue;

      const dLat = current.coordinates.lat - candidate.coordinates.lat;
      const dLng = current.coordinates.lng - candidate.coordinates.lng;
      const dist = Math.sqrt(dLat * dLat + dLng * dLng);

      if (dist <= threshold) {
        visited.add(candidate.id);
        clusterMembers.push(candidate);
      }
    }

    const lats = clusterMembers.map((b) => b.coordinates.lat);
    const lngs = clusterMembers.map((b) => b.coordinates.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const avgLat = lats.reduce((sum, lat) => sum + lat, 0) / clusterMembers.length;
    const avgLng = lngs.reduce((sum, lng) => sum + lng, 0) / clusterMembers.length;

    clusters.push({
      id: clusterMembers.length > 1 ? `cluster-${clusterMembers.map((b) => b.id).join('-')}` : current.id,
      isCluster: clusterMembers.length > 1,
      breweries: clusterMembers,
      center: { lat: avgLat, lng: avgLng },
      bounds: { minLat, maxLat, minLng, maxLng },
    });
  }

  return clusters;
}

export default function MapView({
  breweries,
  selectedBrewery,
  onSelectBrewery,
  trails = [],
  activeTrailId = null,
  className = '',
}: MapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<{ [id: string]: maplibregl.Marker }>({});
  const pendingSelectionRef = useRef<string | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(7.5);
  const [legendOpen, setLegendOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
    return window.matchMedia('(min-width: 640px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(min-width: 640px)');
    const handleChange = (event: MediaQueryListEvent) => setLegendOpen(event.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const [webglSupported] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const canvas = document.createElement('canvas');
      return !!(window.WebGL2RenderingContext && (canvas.getContext('webgl2') || canvas.getContext('experimental-webgl2')));
    } catch {
      return false;
    }
  });
  const [initError, setInitError] = useState<string | null>(null);

  const defaultZoom = 7.5;

  // Initialize Map
  useEffect(() => {
    if (!webglSupported) return;
    if (!mapContainerRef.current) return;

    configureMapWorker();
    const mapStyle = createMapStyle();

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: mapStyle,
        center: [-76.6413, 39.0458],
        zoom: defaultZoom,
        attributionControl: { compact: true },
      });
    } catch (err: unknown) {
      console.error('Error initializing maplibre map instance:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to initialize 3D GPU graphics.';
      setTimeout(() => {
        setInitError(errorMessage);
      }, 0);
      return;
    }

    mapRef.current = map;

    // Add navigation controls (zoom, compass)
    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');

    map.on('load', () => map.resize());
    map.on('style.load', () => map.resize());
    map.on('zoomend', () => {
      if (mapRef.current) {
        setCurrentZoom(mapRef.current.getZoom());
      }
    });

    const resizeTimer = setTimeout(() => {
      if (mapRef.current) {
        mapRef.current.resize();
      }
    }, 200);

    return () => {
      clearTimeout(resizeTimer);
      if (map) {
        try {
          map.remove();
        } catch (e) {
          console.error('Error removing map instance:', e);
        }
      }
      mapRef.current = null;
    };
  }, [defaultZoom, webglSupported]);

  // Sync Markers & Dense-Area Clusters
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove existing markers
    Object.values(markersRef.current).forEach((marker) => marker.remove());
    markersRef.current = {};

    // Helper for coloring based on brewery type
    const getColorForType = (type: string) => {
      switch (type) {
        case 'Microbrewery': return '#f59e0b'; // Amber
        case 'Brewpub': return '#10b981'; // Emerald
        case 'Production': return '#3b82f6'; // Blue
        case 'Farm Brewery': return '#84cc16'; // Lime
        default: return '#6b7280'; // Gray
      }
    };

    // Helper for status styling & badges
    const getStatusStyle = (status: BreweryOperatingStatus, type: string) => {
      switch (status) {
        case 'Closed':
        case 'Permanently closed':
          return {
            pinColor: '#6b7280', // Muted Gray
            strokeColor: '#9ca3af',
            badgeBg: '#ef4444', // Red indicator
            badgeTitle: 'Permanently Closed',
            opacityClass: 'opacity-65',
          };
        case 'Temporarily closed':
        case 'Seasonal':
        case 'Opening soon':
        case 'Relocating':
        case 'Contract-only':
          return {
            pinColor: '#f59e0b', // Amber/Orange
            strokeColor: '#fde047',
            badgeBg: '#f97316', // Orange indicator
            badgeTitle: status,
            opacityClass: 'opacity-90',
          };
        case 'Open':
        default:
          return {
            pinColor: getColorForType(type),
            strokeColor: '#ffffff',
            badgeBg: '#10b981', // Emerald indicator
            badgeTitle: 'Active / Open',
            opacityClass: 'opacity-100',
          };
      }
    };

    const clusters = clusterBreweries(breweries, currentZoom);

    clusters.forEach((item) => {
      if (item.isCluster) {
        // Size tier styling based on cluster count
        const count = item.breweries.length;
        let clusterClasses = {
          dimensions: 'w-9 h-9',
          bgGradient: 'bg-gradient-to-br from-amber-400 to-amber-600',
          textSize: 'text-xs font-bold',
          ringColor: 'border border-white/60',
        };

        if (count >= 10) {
          clusterClasses = {
            dimensions: 'w-12 h-12',
            bgGradient: 'bg-gradient-to-br from-red-500 via-orange-500 to-amber-600',
            textSize: 'text-base font-black',
            ringColor: 'border-2 border-white',
          };
        } else if (count >= 5) {
          clusterClasses = {
            dimensions: 'w-10 h-10',
            bgGradient: 'bg-gradient-to-br from-orange-500 to-amber-600',
            textSize: 'text-sm font-extrabold',
            ringColor: 'border-2 border-white',
          };
        }

        const el = document.createElement('div');
        el.className = 'cursor-pointer group';
        makeMarkerKeyboardOperable(
          el,
          `${count} breweries in this area. Press Enter to zoom in.`
        );
        el.innerHTML = `
          <div class="relative flex items-center justify-center ${clusterClasses.dimensions} rounded-full ${clusterClasses.bgGradient} text-zinc-950 ${clusterClasses.textSize} ${clusterClasses.ringColor} shadow-lg shadow-amber-500/25 transition-all duration-200 group-hover:scale-110">
            <span class="z-10">${count}</span>
            <span class="absolute -inset-1 rounded-full bg-amber-500/20 pointer-events-none"></span>
          </div>
        `;

        el.addEventListener('click', () => {
          if (!mapRef.current) return;

          if (
            item.bounds &&
            (item.bounds.minLat !== item.bounds.maxLat || item.bounds.minLng !== item.bounds.maxLng)
          ) {
            const bounds = new maplibregl.LngLatBounds(
              [item.bounds.minLng, item.bounds.minLat],
              [item.bounds.maxLng, item.bounds.maxLat]
            );
            mapRef.current.fitBounds(bounds, {
              padding: 60,
              maxZoom: 16,
              duration: 800,
            });
          } else {
            mapRef.current.flyTo({
              center: [item.center.lng, item.center.lat],
              zoom: Math.min(16, Math.max(MAX_CLUSTER_ZOOM, currentZoom + 2.5)),
              essential: true,
              duration: 800,
            });
          }
        });

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([item.center.lng, item.center.lat])
          .addTo(map);

        markersRef.current[item.id] = marker;
      } else {
        // Render Individual Brewery Marker with dynamic status styling
        const brewery = item.breweries[0];
        const statusStyle = getStatusStyle(brewery.status, brewery.type);

        const el = document.createElement('div');
        el.className = 'cursor-pointer';

        el.innerHTML = `
          <div class="relative flex items-center justify-center transition-all duration-300 ease-out hover:scale-115 hover:-translate-y-1 group ${statusStyle.opacityClass}">
            <div class="relative w-9 h-11 flex items-center justify-center drop-shadow-md">
              <svg class="absolute inset-0 w-full h-full filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.18)]" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M18 0C8.06 0 0 8.06 0 18C0 29.4 15.48 42.68 17.16 44.06C17.41 44.27 17.72 44.38 18 44.38C18.28 44.38 18.59 44.27 18.84 44.06C20.52 42.68 36 29.4 36 18C36 8.06 27.94 0 18 0Z" fill="${statusStyle.pinColor}" stroke="${statusStyle.strokeColor}" stroke-width="2"/>
              </svg>

              <div class="relative z-10 w-5 h-5 rounded-full bg-white flex items-center justify-center shadow-inner">
                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="${statusStyle.pinColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17 11h1a3 3 0 0 1 0 6h-1"/>
                  <path d="M9 12v6"/>
                  <path d="M13 12v6"/>
                  <path d="M6 8h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z"/>
                  <path d="M18 5H6"/>
                </svg>
              </div>

              <!-- Status indicator badge dot -->
              <span class="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white shadow-xs pointer-events-none" style="background-color: ${statusStyle.badgeBg};" title="${escapeHtml(statusStyle.badgeTitle)}"></span>
            </div>
          </div>
        `;

        // Calculate Operating Hours summary for today
        const { dayOfWeek } = getMarylandDateComponents();
        const openStatus = isBreweryOpenNow(brewery);
        const directions = getDirectionsUrls(brewery);

        let todayHoursSummary = 'Hours unavailable';
        if (brewery.structuredHours && brewery.structuredHours.length > 0) {
          const todaySchedule = brewery.structuredHours.find((h) => h.day === dayOfWeek);
          if (todaySchedule) {
            if (todaySchedule.isClosed || !todaySchedule.periods || todaySchedule.periods.length === 0) {
              todayHoursSummary = `Today (${dayOfWeek}): Closed`;
            } else {
              todayHoursSummary = `Today (${dayOfWeek}): ${formatPeriods(todaySchedule.periods)}`;
            }
          }
        } else if (brewery.status === 'Open') {
          todayHoursSummary = 'Open • See profile for taproom schedule';
        } else {
          todayHoursSummary = openStatus.reason;
        }

        const statusBadgeHtml = openStatus.isOpen
          ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>Open Now</span>`
          : openStatus.category === 'permanently_closed'
          ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20"><span class="w-1.5 h-1.5 rounded-full bg-red-500"></span>Closed Permanently</span>`
          : openStatus.category === 'temporarily_closed'
          ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-800 dark:text-amber-400 border border-amber-500/20"><span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>${escapeHtml(brewery.status)}</span>`
          : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">Closed Now</span>`;

        const popupContent = document.createElement('div');
        popupContent.className = 'p-3 max-w-[280px] bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 rounded-xl shadow-xl text-xs space-y-2 font-sans border border-zinc-100 dark:border-zinc-800';

        popupContent.innerHTML = `
          <div class="space-y-2">
            <div>
              <div class="flex items-start justify-between gap-2">
                <h4 class="font-extrabold text-sm text-zinc-900 dark:text-white leading-tight">${escapeHtml(brewery.name)}</h4>
                ${statusBadgeHtml}
              </div>
              <p class="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium">
                ${escapeHtml(brewery.city)}, MD &bull; ${escapeHtml(brewery.type)}
              </p>
            </div>

            <div class="text-[10.5px] text-zinc-600 dark:text-zinc-300 flex items-center gap-1 font-medium">
              <svg class="w-3 h-3 text-amber-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              <span class="truncate">${escapeHtml(todayHoursSummary)}</span>
            </div>

            <div class="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-1.5">
              <div class="flex items-center gap-1.5">
                <a
                  href="${directions.googleMapsUrl}"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Directions to ${escapeHtml(brewery.name)}"
                  class="flex-1 py-1.5 px-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold text-[10px] inline-flex items-center justify-center gap-1 transition-colors shadow-xs"
                >
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                  Directions
                </a>
                <a
                  href="/breweries/${escapeHtml(brewery.slug)}"
                  class="flex-1 py-1.5 px-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white font-bold text-[10px] inline-flex items-center justify-center gap-1 transition-colors"
                >
                  Details
                </a>
              </div>
              <button
                type="button"
                data-trip-toggle="${escapeHtml(brewery.id)}"
                aria-label="Toggle ${escapeHtml(brewery.name)} in my trail"
                aria-pressed="false"
                class="w-full py-1.5 px-2 rounded-lg border border-amber-500/40 bg-white hover:bg-amber-50 dark:border-amber-500/30 dark:bg-zinc-950 dark:hover:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-bold text-[10px] inline-flex items-center justify-center gap-1 transition-colors"
              >
                + Add to Trail
              </button>
            </div>
          </div>
        `;

        const tripButton = popupContent.querySelector<HTMLButtonElement>('[data-trip-toggle]');
        const syncTripButton = () => {
          if (!tripButton) return;
          const inTrail = getTripSnapshot().some((waypoint) => waypoint.id === brewery.id);
          tripButton.setAttribute('aria-pressed', String(inTrail));
          tripButton.textContent = inTrail ? '\u2713 In Trail' : '+ Add to Trail';
          tripButton.className = inTrail
            ? 'w-full py-1.5 px-2 rounded-lg border border-emerald-600/40 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 font-bold text-[10px] inline-flex items-center justify-center gap-1 transition-colors'
            : 'w-full py-1.5 px-2 rounded-lg border border-amber-500/40 bg-white hover:bg-amber-50 dark:border-amber-500/30 dark:bg-zinc-950 dark:hover:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-bold text-[10px] inline-flex items-center justify-center gap-1 transition-colors';
        };

        syncTripButton();
        tripButton?.addEventListener('click', (event) => {
          event.stopPropagation();
          toggleWaypoint(toTripWaypoint(brewery));
          syncTripButton();
        });

        const popup = new maplibregl.Popup({ offset: 15, closeButton: true })
          .setDOMContent(popupContent);
        popup.on?.('open', syncTripButton);

        makeMarkerKeyboardOperable(el, `View details for ${brewery.name}`, () => {
          setTimeout(() => {
            popup
              .getElement?.()
              ?.querySelector<HTMLElement>('button, a[href], [tabindex="0"]')
              ?.focus();
          }, 100);
        });
        el.setAttribute('aria-haspopup', 'dialog');

        const marker = new maplibregl.Marker({ element: el, offset: item.offset ?? [0, 0] })
          .setLngLat([brewery.coordinates.lng, brewery.coordinates.lat])
          .setPopup(popup)
          .addTo(map);

        el.addEventListener('click', () => {
          onSelectBrewery(brewery);
        });

        markersRef.current[brewery.id] = marker;
      }
    });

    const pendingId = pendingSelectionRef.current;
    if (pendingId) {
      const pendingMarker = markersRef.current[pendingId];
      if (pendingMarker) {
        openMarkerPopup(pendingMarker);
        pendingSelectionRef.current = null;
      }
    }

    return () => {};
  }, [breweries, currentZoom, onSelectBrewery]);

  // Handle selectedBrewery prop updates (Fly to selected brewery and open its popup)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedBrewery) return;

    const coords = selectedBrewery.coordinates;
    if (
      !coords ||
      typeof coords.lng !== 'number' ||
      typeof coords.lat !== 'number' ||
      isNaN(coords.lng) ||
      isNaN(coords.lat) ||
      coords.lat < -90 ||
      coords.lat > 90 ||
      coords.lng < -180 ||
      coords.lng > 180
    ) return;

    pendingSelectionRef.current = selectedBrewery.id;

    const currentMapZoom = typeof map.getZoom === 'function' ? map.getZoom() : MAX_CLUSTER_ZOOM;
    map.flyTo({
      center: [coords.lng, coords.lat],
      zoom: Math.max(MAX_CLUSTER_ZOOM + 2, currentMapZoom),
      essential: true,
      duration: 1200,
    });

    const timer = setTimeout(() => {
      // A zoom-triggered rebuild may have replaced the marker while the fly-to
      // animation was running, so always resolve the live marker before opening.
      const activeMarker = markersRef.current[selectedBrewery.id];
      if (!activeMarker) return;
      openMarkerPopup(activeMarker);
      if (pendingSelectionRef.current === selectedBrewery.id) {
        pendingSelectionRef.current = null;
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [selectedBrewery]);

  // Trail route rendering support
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const removeRoute = () => {
      if (map.getLayer('trail-route-layer')) map.removeLayer('trail-route-layer');
      if (map.getSource('trail-route-source')) map.removeSource('trail-route-source');
    };

    removeRoute();

    if (!activeTrailId) return;

    const trail = trails.find((t) => t.id === activeTrailId);
    if (!trail || !trail.breweries || trail.breweries.length < 2) return;

    const coordinates = trail.breweries
      .map((b) => b.coordinates)
      .filter((c) => c && typeof c.lng === 'number' && typeof c.lat === 'number' && !isNaN(c.lng) && !isNaN(c.lat) && c.lat >= -90 && c.lat <= 90 && c.lng >= -180 && c.lng <= 180)
      .map((c) => [c.lng, c.lat]);

    if (coordinates.length < 2) return;

    const addRouteLayer = () => {
      if (map.getSource('trail-route-source')) return;

      map.addSource('trail-route-source', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: coordinates,
          },
        },
      });

      map.addLayer({
        id: 'trail-route-layer',
        type: 'line',
        source: 'trail-route-source',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#f59e0b', // Amber-500
          'line-width': 5,
          'line-opacity': 0.8,
        },
      });

      const bounds = coordinates.reduce(
        (acc, coord) => acc.extend(coord as [number, number]),
        new maplibregl.LngLatBounds(coordinates[0] as [number, number], coordinates[0] as [number, number])
      );

      map.fitBounds(bounds, { padding: 50, maxZoom: 13 });
    };

    if (map.isStyleLoaded()) {
      addRouteLayer();
    } else {
      map.once('style.load', addRouteLayer);
    }

    return () => removeRoute();
  }, [activeTrailId, trails]);

  const positionClass = className.includes('absolute') || className.includes('fixed') ? '' : 'relative';

  if (!webglSupported || initError) {
    return (
      <div className={`${positionClass} w-full h-full min-h-[450px] rounded-3xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-300 p-6 flex flex-col items-center justify-center text-center shadow-xl ${className}`}>
        <div className="max-w-md space-y-4">
          <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center mx-auto text-amber-500">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h3 className="text-base font-bold text-white">WebGL2 is Disabled or Unsupported</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              This interactive map requires WebGL2 hardware graphics acceleration to render interactive maps and brewery geographic markers beautifully.
            </p>
          </div>
          <div className="p-4 bg-zinc-900 rounded-2xl border border-zinc-800 text-left text-[11px] space-y-2 text-zinc-400">
            <span className="font-extrabold text-white text-[12px] block">How to resolve:</span>
            <ul className="list-disc list-inside space-y-1">
              <li>Enable <strong className="text-zinc-200">Hardware Acceleration</strong> in your browser settings.</li>
              <li>Ensure your graphics drivers are up to date.</li>
              <li>If you are using strict privacy extensions or a VM, ensure WebGL is not blocked.</li>
            </ul>
          </div>
          <p className="text-[10px] text-zinc-600">
            Error Details: {initError || 'Browser WebGL2 context is unavailable.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`${positionClass} w-full h-full min-h-[450px] rounded-3xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-xl ${className}`}>
      <div
        ref={mapContainerRef}
        role="region"
        aria-label="Interactive brewery map"
        className="absolute inset-0 w-full h-full"
      />

      {/* Mini Legends card on the map */}
      <details
        open={legendOpen}
        onToggle={(event) => setLegendOpen(event.currentTarget.open)}
        className="group absolute left-3 top-3 sm:left-4 sm:top-auto sm:bottom-4 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-lg text-[10px] z-10 pointer-events-auto max-w-[200px] sm:w-[172px]"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-bold text-zinc-900 dark:text-white uppercase tracking-wider text-[9px] [&::-webkit-details-marker]:hidden">
          Map Legend
          <ChevronDown className="h-3 w-3 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="mt-2 space-y-2">
          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-white"></span>
              <span className="text-zinc-600 dark:text-zinc-400">Micro</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white"></span>
              <span className="text-zinc-600 dark:text-zinc-400">Brewpub</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 border border-white"></span>
              <span className="text-zinc-600 dark:text-zinc-400">Production</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-lime-500 border border-white"></span>
              <span className="text-zinc-600 dark:text-zinc-400">Farm</span>
            </div>
          </div>
          <div className="pt-1.5 border-t border-zinc-200 dark:border-zinc-800 space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="text-zinc-600 dark:text-zinc-400">Active / Open</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-orange-500"></span>
              <span className="text-zinc-600 dark:text-zinc-400">Seasonal / Temp</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              <span className="text-zinc-600 dark:text-zinc-400">Closed</span>
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}
