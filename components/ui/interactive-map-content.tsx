'use client';

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  MapPin,
  ArrowLeft,
  Phone,
  Globe,
  SlidersHorizontal,
  Search,
  X,
  Locate,
  Navigation,
  Loader2,
  ChevronDown,
  List,
} from 'lucide-react';
import { Brewery, BeerTrail, BEER_STYLES } from '@/lib/types';
import { SafeImage } from '@/components/ui/safe-image';
import { BreweryStatusBadge } from '@/components/ui/brewery-status-badge';
import { BreweryDirectionsAction } from '@/components/ui/brewery-directions-action';
import { AmenityNeedChips } from '@/components/ui/amenity-needs';
import { AddToTripButton } from '@/components/trip/add-to-trip-button';
import { Pagination } from '@/components/ui/pagination';
import { toTripWaypoint } from '@/lib/trip/trip';
import { filterBreweries, BrewerySortOption } from '@/lib/utils/filter-breweries';

const MAP_RESULTS_PAGE_SIZE = 12;
import {
  calculateHaversineDistance,
  GeographicCoordinates,
  validatePostalCode,
} from '@/lib/utils/geocoding';

// Dynamically import the MapView component to disable SSR since MapLibre uses browser APIs (window, self, etc.)
const MapView = dynamic(
  () => import('@/components/ui/map-view'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[400px] flex items-center justify-center bg-zinc-900 border border-zinc-800 rounded-3xl text-zinc-400">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-semibold">Loading Interactive Map...</p>
        </div>
      </div>
    ),
  }
);

interface InteractiveMapContentProps {
  breweries: Brewery[];
  trails?: BeerTrail[];
}

// Custom multi-select dropdown component using pure React states and full keyboard navigation / ARIA attributes.
interface MultiSelectDropdownProps {
  label: string;
  options: string[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  alignRight?: boolean;
}

function MultiSelectDropdown({ label, options, selectedValues, onChange, placeholder, alignRight = false }: MultiSelectDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Unique ID for ARIA mapping
  const id = React.useId();

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleOption = (option: string) => {
    if (selectedValues.includes(option)) {
      onChange(selectedValues.filter(val => val !== option));
    } else {
      onChange([...selectedValues, option]);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  // Keyboard accessibility and focus management
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      buttonRef.current?.focus();
    }
  };

  const handleOptionKeyDown = (e: React.KeyboardEvent, option: string, index: number) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      handleToggleOption(option);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nextIndex = (index + 1) % options.length;
      optionRefs.current[nextIndex]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevIndex = (index - 1 + options.length) % options.length;
      optionRefs.current[prevIndex]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      buttonRef.current?.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className="relative flex-1 min-w-0 w-full space-y-1.5"
    >
      <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">{label}</span>
      <button
        ref={buttonRef}
        type="button"
        id={`${id}-button`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-listbox`}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full min-h-[42px] flex items-center justify-between gap-2 px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-left text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-850 transition-all focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
      >
        <span className="truncate">
          {selectedValues.length === 0 ? (
            <span className="text-zinc-600 dark:text-zinc-400 font-normal">{placeholder}</span>
          ) : (
            <span className="flex items-center gap-1.5">
              <span className="bg-amber-500 text-zinc-950 font-bold px-1.5 py-0.5 rounded text-[10px] leading-none shrink-0">
                {selectedValues.length}
              </span>
              <span className="truncate">{selectedValues.join(', ')}</span>
            </span>
          )}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {selectedValues.length > 0 && (
            <span
              onClick={handleClear}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.stopPropagation();
                  onChange([]);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Clear selected ${label}`}
              className="p-0.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-full text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 focus:outline-none"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {isOpen && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-label={label}
          aria-multiselectable="true"
          className={`absolute ${alignRight ? 'right-0' : 'left-0'} mt-1 min-w-full w-max max-w-[280px] sm:max-w-xs max-h-[220px] overflow-y-auto z-40 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-850 rounded-xl shadow-lg p-2 space-y-1`}
        >
          {options.map((option, idx) => {
            const isChecked = selectedValues.includes(option);
            return (
              <div
                key={option}
                ref={el => { optionRefs.current[idx] = el; }}
                role="option"
                aria-selected={isChecked}
                tabIndex={0}
                onKeyDown={(e) => handleOptionKeyDown(e, option, idx)}
                onClick={() => handleToggleOption(option)}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs cursor-pointer select-none transition-colors outline-none focus-visible:bg-zinc-100 dark:focus-visible:bg-zinc-800 focus-visible:ring-1 focus-visible:ring-amber-500 ${
                  isChecked
                    ? 'bg-amber-500/10 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 font-bold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 font-medium'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => {}} // Controlled through the parent div's handlers
                  tabIndex={-1} // Avoid double tab stops
                  className="w-3.5 h-3.5 rounded border-zinc-300 dark:border-zinc-800 text-amber-500 focus:ring-amber-500 focus:ring-offset-0 focus:outline-none pointer-events-none"
                />
                <span className="truncate">{option}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function InteractiveMapContent({ breweries, trails = [] }: InteractiveMapContentProps) {
  const searchParams = useSearchParams();

  // Search & Filters State, seeded from directory links so filters carry over.
  const [searchQuery, setSearchQuery] = useState<string>(() => searchParams.get('search') || '');
  const [selectedStatus, setSelectedStatus] = useState<string>(() => searchParams.get('status') || '');
  const [selectedRegions, setSelectedRegions] = useState<string[]>(() => {
    const region = searchParams.get('region');
    return region ? [region] : [];
  });
  const [selectedTypes, setSelectedTypes] = useState<string[]>(() => {
    const type = searchParams.get('type');
    return type ? [type] : [];
  });
  const [selectedCounties, setSelectedCounties] = useState<string[]>(() => {
    const county = searchParams.get('county');
    return county ? [county] : [];
  });
  const [selectedNeeds, setSelectedNeeds] = useState<string[]>(() => {
    const needs = searchParams.get('needs');
    return needs ? needs.split(',').filter(Boolean) : [];
  });
  const [selectedBeerStyles, setSelectedBeerStyles] = useState<string[]>(() => {
    const style = searchParams.get('beerStyle');
    return style ? [style] : [];
  });
  const [selectedSort, setSelectedSort] = useState<BrewerySortOption>(
    () => (searchParams.get('sort') as BrewerySortOption) || 'name-asc'
  );

  // ZIP Code Proximity Search state
  const [radiusPostalCode, setRadiusPostalCode] = useState<string>(
    () => searchParams.get('postalCode') || ''
  );
  const [radiusMiles, setRadiusMiles] = useState<number>(() => {
    const radius = parseInt(searchParams.get('radius') || '', 10);
    return Number.isNaN(radius) ? 25 : radius;
  });

  const mapPostalCodeValidation = useMemo(() => {
    if (!radiusPostalCode || !radiusPostalCode.trim()) return null;
    return validatePostalCode(radiusPostalCode);
  }, [radiusPostalCode]);

  // Geolocation state
  const [userLocation, setUserLocation] = useState<GeographicCoordinates | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [selectedBrewery, setSelectedBrewery] = useState<Brewery | null>(null);
  const [pageMemory, setPageMemory] = useState<{ signature: string; page: number }>({
    signature: '',
    page: 1,
  });
  const [activeTrailId, setActiveTrailId] = useState<string | null>(
    () => searchParams.get('trail')
  );

  // Lists of options dynamically pulled/hardcoded
  const regions: string[] = ['Capital', 'Central', 'Eastern Shore', 'Southern', 'Western'];
  const types: string[] = ['Microbrewery', 'Brewpub', 'Production', 'Farm Brewery'];
  const statusOptions = [
    { label: 'All Operational Statuses', value: '' },
    { label: 'Open Now', value: 'open_now' },
    { label: 'Open Taprooms', value: 'open' },
    { label: 'Temporarily Closed', value: 'temporarily_closed' },
    { label: 'Hours Unavailable', value: 'hours_unavailable' },
    { label: 'Permanently Closed', value: 'permanently_closed' },
  ];
  const counties = useMemo(() => Array.from(new Set(breweries.map(b => b.county))).sort(), [breweries]);

  const listHref = useMemo(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (selectedStatus) params.set('status', selectedStatus);
    if (selectedRegions.length === 1) params.set('region', selectedRegions[0]);
    if (selectedCounties.length === 1) params.set('county', selectedCounties[0]);
    if (selectedTypes.length === 1) params.set('type', selectedTypes[0]);
    if (selectedNeeds.length > 0) params.set('needs', selectedNeeds.join(','));
    if (selectedBeerStyles.length === 1) params.set('beerStyle', selectedBeerStyles[0]);
    if (activeTrailId) params.set('trail', activeTrailId);
    if (radiusPostalCode) {
      params.set('postalCode', radiusPostalCode);
      params.set('radius', String(radiusMiles));
    }
    if (selectedSort !== 'name-asc') params.set('sort', selectedSort);
    const query = params.toString();
    return query ? `/breweries?${query}` : '/breweries';
  }, [
    searchQuery,
    selectedStatus,
    selectedRegions,
    selectedCounties,
    selectedTypes,
    selectedNeeds,
    selectedBeerStyles,
    activeTrailId,
    radiusPostalCode,
    radiusMiles,
    selectedSort,
  ]);

  const handleGetUserLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: GeographicCoordinates = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(coords);
        setSelectedSort('proximity');
        setIsLocating(false);
      },
      (error) => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError('Location access was denied. Please check your browser permissions.');
        } else {
          setLocationError('Unable to retrieve your location. Please try again.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleClearUserLocation = () => {
    setUserLocation(null);
    setLocationError(null);
    if (selectedSort === 'proximity') {
      setSelectedSort('name-asc');
    }
  };

  // Filter breweries using canonical filterBreweries pure function
  const visibleBreweries = useMemo(() => {
    const filtered = filterBreweries(breweries, {
      search: searchQuery,
      status: selectedStatus || undefined,
      amenityGroups: selectedNeeds,
      beerStyles: selectedBeerStyles,
      sort: selectedSort,
      userLocation: userLocation || undefined,
      radiusPostalCode: radiusPostalCode || undefined,
      radiusMiles,
    });

    return filtered.filter((b) => {
      const regionMatch = selectedRegions.length === 0 || selectedRegions.includes(b.region);
      const typeMatch = selectedTypes.length === 0 || selectedTypes.includes(b.type);
      const countyMatch = selectedCounties.length === 0 || selectedCounties.includes(b.county);

      if (activeTrailId) {
        const trail = trails.find((t) => t.id === activeTrailId || t.slug === activeTrailId);
        if (trail) {
          const inTrail = trail.breweries.some((tb) => tb.id === b.id);
          return inTrail && regionMatch && typeMatch && countyMatch;
        }
      }

      return regionMatch && typeMatch && countyMatch;
    });
  }, [breweries, searchQuery, selectedStatus, selectedNeeds, selectedBeerStyles, selectedRegions, selectedTypes, selectedCounties, activeTrailId, trails, selectedSort, userLocation, radiusPostalCode, radiusMiles]);

  // The stored page only applies to the filter combination it was chosen for,
  // so any filter change falls back to page 1 without an extra effect.
  const resultsSignature = useMemo(
    () =>
      [
        searchQuery,
        selectedStatus,
        selectedRegions.join(','),
        selectedTypes.join(','),
        selectedCounties.join(','),
        selectedNeeds.join(','),
        selectedBeerStyles.join(','),
        selectedSort,
        radiusPostalCode,
        radiusMiles,
        activeTrailId ?? '',
        visibleBreweries.length,
      ].join('|'),
    [
      searchQuery,
      selectedStatus,
      selectedRegions,
      selectedTypes,
      selectedCounties,
      selectedNeeds,
      selectedBeerStyles,
      selectedSort,
      radiusPostalCode,
      radiusMiles,
      activeTrailId,
      visibleBreweries.length,
    ]
  );

  const resultsPage = pageMemory.signature === resultsSignature ? pageMemory.page : 1;
  const resultsPageCount = Math.max(1, Math.ceil(visibleBreweries.length / MAP_RESULTS_PAGE_SIZE));
  const currentResultsPage = Math.min(resultsPage, resultsPageCount);
  const pagedBreweries = visibleBreweries.slice(
    (currentResultsPage - 1) * MAP_RESULTS_PAGE_SIZE,
    currentResultsPage * MAP_RESULTS_PAGE_SIZE
  );

  const sidebarRef = useRef<HTMLDivElement>(null);
  const resultsListRef = useRef<HTMLUListElement>(null);

  const handleSelectBrewery = useCallback((brewery: Brewery) => {
    setSelectedBrewery(brewery);
    // Jump the results list to the page that holds the selected brewery.
    const index = visibleBreweries.findIndex((item) => item.id === brewery.id);
    if (index >= 0) {
      setPageMemory({
        signature: resultsSignature,
        page: Math.floor(index / MAP_RESULTS_PAGE_SIZE) + 1,
      });
    }
    // Below the lg breakpoint the inspector replaces the results list further
    // down the page, so bring it into view after the tap.
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      if (window.matchMedia('(max-width: 1023px)').matches) {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        sidebarRef.current?.scrollIntoView?.({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    }
  }, [visibleBreweries, resultsSignature]);

  const handleClearAllFilters = () => {
    setSearchQuery('');
    setSelectedStatus('');
    setSelectedRegions([]);
    setSelectedTypes([]);
    setSelectedCounties([]);
    setSelectedNeeds([]);
    setSelectedBeerStyles([]);
    setSelectedSort('name-asc');
    setRadiusPostalCode('');
    setRadiusMiles(25);
    setUserLocation(null);
    setLocationError(null);
    setActiveTrailId(null);
    setSelectedBrewery(null);
  };

  // Sync selected brewery when visible items change
  useEffect(() => {
    if (selectedBrewery && !visibleBreweries.some(b => b.id === selectedBrewery.id)) {
      const timer = setTimeout(() => {
        setSelectedBrewery(null);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [visibleBreweries, selectedBrewery]);

  const hasActiveFilters =
    Boolean(searchQuery) ||
    Boolean(selectedStatus) ||
    selectedRegions.length > 0 ||
    selectedTypes.length > 0 ||
    selectedCounties.length > 0 ||
    selectedNeeds.length > 0 ||
    selectedBeerStyles.length > 0 ||
    Boolean(activeTrailId) ||
    Boolean(userLocation) ||
    Boolean(radiusPostalCode) ||
    selectedSort !== 'name-asc';

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Main Visual Map & Controls (LHS) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Filter Controls */}
          <div className="bg-white dark:bg-zinc-950 p-4 sm:p-6 rounded-3xl border border-zinc-200 dark:border-zinc-850 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-850 pb-3">
              <div className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200 font-bold text-sm sm:text-base">
                <SlidersHorizontal className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <h2 className="text-sm sm:text-base font-bold">Find a brewery</h2>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href={listHref}
                  className="inline-flex items-center gap-1 text-xs font-bold text-zinc-600 hover:text-amber-700 dark:text-zinc-400 dark:hover:text-amber-400"
                >
                  <List className="w-3.5 h-3.5" aria-hidden="true" />
                  List view
                </Link>
                {hasActiveFilters && (
                  <button
                    onClick={handleClearAllFilters}
                    className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {/* Row 1: Search, status, location */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-12 lg:col-span-6 space-y-1">
                  <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">Search</span>
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by brewery, city, or style..."
                      aria-label="Search map by brewery, city, or style"
                      className="w-full pl-10 pr-9 py-2.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500 min-h-[42px]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                        aria-label="Clear search input"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-6 lg:col-span-3 space-y-1">
                  <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">Status</span>
                  <div className="relative">
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      aria-label="Filter by operational status"
                      className="appearance-none w-full py-2.5 pl-3 pr-8 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer truncate min-h-[42px]"
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
                  </div>
                </div>

                <div className="sm:col-span-6 lg:col-span-3 space-y-1">
                  <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">Near me</span>
                  {userLocation ? (
                    <button
                      type="button"
                      onClick={handleClearUserLocation}
                      aria-label="Near Me: clear user location"
                      title="Clear location"
                      className="w-full px-3 py-2.5 rounded-xl bg-amber-500 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-amber-600 transition-colors cursor-pointer min-h-[42px]"
                    >
                      <Navigation className="w-3.5 h-3.5 fill-current" />
                      Near Me
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleGetUserLocation}
                      disabled={isLocating}
                      aria-label="Near Me: use my location to find nearby breweries"
                      title="Use my location"
                      className="w-full px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 hover:bg-zinc-100 dark:hover:bg-zinc-850 text-zinc-700 dark:text-zinc-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 min-h-[42px]"
                    >
                      {isLocating ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                      ) : (
                        <Locate className="w-3.5 h-3.5 text-amber-500" />
                      )}
                      {isLocating ? 'Locating...' : 'Near Me'}
                    </button>
                  )}
                </div>
              </div>

              {/* Row 2: ZIP + radius */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-7 space-y-1">
                  <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">ZIP Code Proximity</span>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-500 w-4 h-4 pointer-events-none" />
                    <input
                      type="text"
                      aria-label="Filter map by ZIP Code"
                      placeholder="ZIP Code (e.g. 21701)"
                      value={radiusPostalCode}
                      onChange={(e) => setRadiusPostalCode(e.target.value)}
                      maxLength={5}
                      className="w-full pl-9 pr-8 py-2.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500 min-h-[42px]"
                    />
                    {radiusPostalCode && (
                      <button
                        type="button"
                        onClick={() => setRadiusPostalCode('')}
                        aria-label="Clear map ZIP code input"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-full focus:outline-none"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="sm:col-span-5 space-y-1">
                  <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">Distance Radius</span>
                  <div className="relative">
                    <select
                      value={radiusMiles}
                      onChange={(e) => setRadiusMiles(parseInt(e.target.value, 10))}
                      aria-label="Map distance radius in miles"
                      className="appearance-none w-full py-2.5 pl-3 pr-8 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer truncate min-h-[42px]"
                    >
                      <option value={5}>Within 5 miles</option>
                      <option value={10}>Within 10 miles</option>
                      <option value={25}>Within 25 miles</option>
                      <option value={50}>Within 50 miles</option>
                      <option value={100}>Within 100 miles</option>
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
                  </div>
                </div>
              </div>

              <AmenityNeedChips
                selected={selectedNeeds}
                onChange={setSelectedNeeds}
              />

              {/* Trail selector */}
              {trails.length > 0 && (
                <div className="space-y-1">
                  <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Regional Beer Trail
                  </span>
                  <div className="relative">
                    <select
                      aria-label="Filter by Regional Beer Trail"
                      value={activeTrailId || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setActiveTrailId(val || null);
                        setSelectedBrewery(null);
                      }}
                      className="appearance-none w-full py-2.5 pl-3 pr-8 bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30 rounded-xl text-xs font-bold text-amber-700 dark:text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer min-h-[42px] truncate"
                    >
                      <option value="" className="text-zinc-900 dark:text-zinc-100">
                        Show all breweries
                      </option>
                      {trails.map((t) => (
                        <option key={t.id} value={t.id} className="text-zinc-900 dark:text-zinc-100">
                          {t.name} ({t.breweries?.length || t.stops?.length || 0} stops)
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-500 w-4 h-4 pointer-events-none" />
                  </div>
                </div>
              )}

              {/* Advanced filters */}
              <details className="pt-3 border-t border-zinc-100 dark:border-zinc-850">
                <summary className="cursor-pointer text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:text-amber-700 dark:hover:text-amber-400">
                  More filters (area, type, styles, sort)
                </summary>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3">
                  <MultiSelectDropdown
                    label="Regions"
                    options={regions}
                    selectedValues={selectedRegions}
                    onChange={setSelectedRegions}
                    placeholder="All Regions"
                  />
                  <MultiSelectDropdown
                    label="Counties"
                    options={counties}
                    selectedValues={selectedCounties}
                    onChange={setSelectedCounties}
                    placeholder="All Counties"
                  />
                  <MultiSelectDropdown
                    label="Brewery Type"
                    options={types}
                    selectedValues={selectedTypes}
                    onChange={setSelectedTypes}
                    placeholder="All Types"
                  />
                  <MultiSelectDropdown
                    label="Beer Styles"
                    options={[...BEER_STYLES]}
                    selectedValues={selectedBeerStyles}
                    onChange={setSelectedBeerStyles}
                    placeholder="All Styles"
                    alignRight
                  />
                  <div className="space-y-1.5 sm:col-span-2">
                    <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">Sort</span>
                    <div className="relative">
                      <select
                        value={selectedSort}
                        onChange={(e) => {
                          const sortVal = e.target.value as BrewerySortOption;
                          setSelectedSort(sortVal);
                          if (sortVal === 'proximity' && !userLocation) {
                            handleGetUserLocation();
                          }
                        }}
                        aria-label="Sort breweries by"
                        className="appearance-none w-full py-2.5 pl-3 pr-8 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer truncate min-h-[42px]"
                      >
                        <option value="name-asc">Name (A-Z)</option>
                        <option value="name-desc">Name (Z-A)</option>
                        <option value="proximity">Distance (Nearest)</option>
                        <option value="county-asc">County</option>
                        <option value="city-asc">City</option>
                        <option value="type-asc">Brewery Type</option>
                        <option value="verified-desc">Recently Verified</option>
                      </select>
                      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
                    </div>
                  </div>
                </div>
              </details>

              {/* Location feedback / ZIP callouts */}
              {userLocation && (
                <div className="flex items-center justify-between text-xs px-3.5 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-700 dark:text-amber-400">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Navigation className="w-3.5 h-3.5 text-amber-500 shrink-0 fill-current" />
                    Showing distance relative to your current location ({userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)})
                  </span>
                  <button
                    onClick={handleClearUserLocation}
                    className="text-[11px] font-bold underline hover:text-amber-800 dark:hover:text-amber-300 ml-2 cursor-pointer"
                  >
                    Clear Location
                  </button>
                </div>
              )}

              {radiusPostalCode && (
                mapPostalCodeValidation && !mapPostalCodeValidation.isValid ? (
                  <div className="flex items-center justify-between text-xs px-3.5 py-2 bg-red-500/10 border border-red-500/20 rounded-xl text-red-600 dark:text-red-400">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                      {mapPostalCodeValidation.error || `Invalid postal code '${radiusPostalCode}'`}
                    </span>
                    <button
                      onClick={() => setRadiusPostalCode('')}
                      className="text-[11px] font-bold underline hover:text-red-800 dark:hover:text-red-300 ml-2 cursor-pointer"
                    >
                      Clear Input
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-xs px-3.5 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-700 dark:text-amber-400">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      Filtered within {radiusMiles} miles of ZIP Code <span className="underline font-bold">{radiusPostalCode}</span>
                    </span>
                    <button
                      onClick={() => setRadiusPostalCode('')}
                      className="text-[11px] font-bold underline hover:text-amber-800 dark:hover:text-amber-300 ml-2 cursor-pointer"
                    >
                      Clear ZIP
                    </button>
                  </div>
                )
              )}

              {locationError && (
                <div className="flex items-center justify-between text-xs px-3.5 py-2 bg-red-500/10 border border-red-500/20 rounded-xl text-red-600 dark:text-red-400">
                  <span>{locationError}</span>
                  <button
                    onClick={() => setLocationError(null)}
                    className="text-[11px] font-bold underline ml-2 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Dynamic Client-Side MapView Component */}
          <div className="relative aspect-[16/10] md:aspect-[16/9] w-full min-h-[420px]">
            <MapView
              breweries={visibleBreweries}
              selectedBrewery={selectedBrewery}
              onSelectBrewery={handleSelectBrewery}
              trails={trails}
              activeTrailId={activeTrailId}
              className="absolute inset-0 w-full h-full"
            />
          </div>

          {/* Results summary and hand-off to the directory */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-950 px-4 py-3">
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              <span className="font-bold text-zinc-900 dark:text-zinc-50">{visibleBreweries.length}</span>{' '}
              {visibleBreweries.length === 1 ? 'brewery' : 'breweries'} on the map. Tap a pin or open
              the results panel for details.
            </p>
            <Link
              href={listHref}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-850 px-3 py-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              View as a list
            </Link>
          </div>
        </div>

        {/* Sidebar Inspector Panel (RHS) */}
        <div className="lg:col-span-4 scroll-mt-20" ref={sidebarRef}>
          {selectedBrewery ? (
            <div className="bg-white dark:bg-zinc-950 rounded-3xl border border-zinc-200 dark:border-zinc-850 overflow-hidden shadow-lg sticky top-24 flex flex-col h-[calc(100vh-140px)] max-h-[640px]">
              {/* Photo Header */}
              <div className="relative aspect-video w-full bg-zinc-100 dark:bg-zinc-900 shrink-0">
                <SafeImage
                  src={selectedBrewery.image}
                  alt={selectedBrewery.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 320px"
                  className="object-cover"
                />
                <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-zinc-900/85 text-white backdrop-blur-sm">
                    {selectedBrewery.type}
                  </span>
                </div>
                <div className="absolute top-3 right-3">
                  <BreweryStatusBadge brewery={selectedBrewery} size="sm" />
                </div>
              </div>

              {/* Details */}
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <button
                  type="button"
                  onClick={() => setSelectedBrewery(null)}
                  className="inline-flex items-center gap-1.5 rounded text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:text-amber-700 dark:hover:text-amber-400 focus-visible:outline-2 focus-visible:outline-amber-500"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Back to results ({visibleBreweries.length})
                </button>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">{selectedBrewery.region} Region</span>
                    {(() => {
                      const dist =
                        userLocation &&
                        typeof selectedBrewery.coordinates?.lat === 'number' &&
                        typeof selectedBrewery.coordinates?.lng === 'number' &&
                        !isNaN(selectedBrewery.coordinates.lat) &&
                        !isNaN(selectedBrewery.coordinates.lng)
                          ? calculateHaversineDistance(
                              userLocation.lat,
                              userLocation.lng,
                              selectedBrewery.coordinates.lat,
                              selectedBrewery.coordinates.lng,
                              'miles'
                            )
                          : null;
                      if (dist === null || dist === Infinity) return null;
                      return (
                        <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                          <Navigation className="w-3 h-3 fill-current shrink-0" />
                          {dist.toFixed(1)} miles away
                        </span>
                      );
                    })()}
                  </div>
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mt-1">{selectedBrewery.name}</h2>
                  <div className="mt-2">
                    <BreweryStatusBadge brewery={selectedBrewery} size="sm" showDetail />
                  </div>
                </div>

                <div className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-850 text-xs text-zinc-600 dark:text-zinc-400">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>{selectedBrewery.address}, {selectedBrewery.city}, MD {selectedBrewery.zipCode}</span>
                    </div>
                    <BreweryDirectionsAction brewery={selectedBrewery} variant="compact" size="sm" label="Directions" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>{selectedBrewery.phone}</span>
                  </div>
                </div>

                <AddToTripButton
                  waypoint={toTripWaypoint(selectedBrewery)}
                  className="w-full"
                />
              </div>

              {/* Actions */}
              <div className="p-4 border-t border-zinc-100 dark:border-zinc-850 bg-zinc-50/50 dark:bg-zinc-950/50 flex gap-2 shrink-0">
                <Link
                  href={`/breweries/${selectedBrewery.slug}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold text-xs transition-colors"
                >
                  View Taproom Profile
                </Link>
                <a
                  href={selectedBrewery.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-850 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-600 dark:text-zinc-400 transition-colors"
                  title="Visit Official Website"
                >
                  <Globe className="w-4 h-4" />
                </a>
              </div>
            </div>
          ) : (
            <div
              role="region"
              aria-labelledby="map-results-heading"
              className="bg-white dark:bg-zinc-950 rounded-3xl border border-zinc-200 dark:border-zinc-850 overflow-hidden shadow-lg lg:sticky lg:top-24 flex flex-col h-[calc(100vh-140px)] max-h-[640px]"
            >
              <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-850 space-y-1 shrink-0">
                <h3
                  id="map-results-heading"
                  aria-live="polite"
                  aria-atomic="true"
                  className="font-bold text-lg text-zinc-900 dark:text-zinc-50"
                >
                  Matching Breweries ({visibleBreweries.length})
                </h3>
                <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  {visibleBreweries.length > 0
                    ? 'Select a row to see taproom details.'
                    : 'No breweries match your selected filters. Try broadening your search.'}
                </p>
              </div>

              {visibleBreweries.length > 0 && (
                <ul
                  ref={resultsListRef}
                  id="map-results-list"
                  className="flex-1 overflow-y-auto p-2 space-y-1.5 scroll-mt-24"
                  aria-label="Breweries on the map"
                >
                  {pagedBreweries.map((brewery) => {
                    const distanceMiles =
                      userLocation &&
                      typeof brewery.coordinates?.lat === 'number' &&
                      typeof brewery.coordinates?.lng === 'number' &&
                      !isNaN(brewery.coordinates.lat) &&
                      !isNaN(brewery.coordinates.lng)
                        ? calculateHaversineDistance(
                            userLocation.lat,
                            userLocation.lng,
                            brewery.coordinates.lat,
                            brewery.coordinates.lng,
                            'miles'
                          )
                        : null;

                    return (
                      <li
                        key={brewery.id}
                        className="flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-850 bg-zinc-50 dark:bg-zinc-900"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectBrewery(brewery)}
                          className="min-w-0 flex-1 text-left p-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer min-h-[44px]"
                        >
                          <div className="flex items-center gap-1.5 justify-between">
                            <span className="font-bold text-sm truncate">{brewery.name}</span>
                            {distanceMiles !== null && distanceMiles !== Infinity && (
                              <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded flex items-center gap-0.5 shrink-0">
                                <Navigation className="w-2.5 h-2.5 fill-current shrink-0" aria-hidden="true" />
                                {distanceMiles.toFixed(1)} mi
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap mt-1">
                            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">{brewery.city} • {brewery.type}</span>
                            <BreweryStatusBadge brewery={brewery} size="sm" />
                          </div>
                        </button>
                        <AddToTripButton
                          waypoint={toTripWaypoint(brewery)}
                          variant="compact"
                          label="Add"
                          selectedLabel="Added"
                          className="mr-2"
                        />
                      </li>
                    );
                  })}
                </ul>
              )}

              {visibleBreweries.length > 0 && (
                <Pagination
                  variant="compact"
                  className="shrink-0"
                  currentPage={currentResultsPage}
                  totalPages={resultsPageCount}
                  totalItems={visibleBreweries.length}
                  pageSize={MAP_RESULTS_PAGE_SIZE}
                  itemNoun={visibleBreweries.length === 1 ? 'brewery' : 'breweries'}
                  label="Map results pagination"
                  onPageChange={(next) => {
                    setPageMemory({ signature: resultsSignature, page: next });
                    // The list is its own scroll container inside a sticky panel;
                    // start the new page at the top without moving the page.
                    if (resultsListRef.current) resultsListRef.current.scrollTop = 0;
                  }}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
