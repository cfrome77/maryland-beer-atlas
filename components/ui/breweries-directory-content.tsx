'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowUpDown,
  Beer as BeerIcon,
  ChevronDown,
  Filter,
  Map,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  BreweryType,
  MarylandRegion,
  OperationalCategory,
  BEER_STYLES,
  BeerStyle,
} from '@/lib/types';
import type { BreweryDirectoryEntry, DirectoryTrail } from '@/lib/utils/directory-brewery';
import { BreweryCard } from '@/components/ui/brewery-card';
import { EmptyState } from '@/components/ui/empty-state';
import { AmenityNeedChips } from '@/components/ui/amenity-needs';
import { getAmenityGroupByLabel } from '@/lib/constants/amenity-groups';
import { filterBreweries, BrewerySortOption } from '@/lib/utils/filter-breweries';
import { validatePostalCode } from '@/lib/utils/geocoding';
import { formatCountyLabel } from '@/lib/utils/county';

interface BreweriesDirectoryContentProps {
  breweries: BreweryDirectoryEntry[];
  trails?: DirectoryTrail[];
}

interface FilterState {
  search: string;
  region: MarylandRegion | '';
  type: BreweryType | '';
  county: string;
  city: string;
  status: string;
  beerStyle: BeerStyle | '';
  needs: string[];
  sort: BrewerySortOption;
  postalCode: string;
  radius: number;
  trail: string;
  page: number;
}

const DIRECTORY_PAGE_SIZE = 24;

const DEFAULT_FILTERS: FilterState = {
  search: '',
  region: '',
  type: '',
  county: '',
  city: '',
  status: '',
  beerStyle: '',
  needs: [],
  sort: 'name-asc',
  postalCode: '',
  radius: 25,
  trail: '',
  page: 1,
};

const OPERATIONAL_STATUS_OPTIONS: { label: string; value: OperationalCategory | '' }[] = [
  { label: 'All Operational Statuses', value: '' },
  { label: 'Currently Open', value: 'open' },
  { label: 'Temporarily Closed', value: 'temporarily_closed' },
  { label: 'Permanently Closed', value: 'permanently_closed' },
  { label: 'Hours Unavailable', value: 'hours_unavailable' },
];

const SORT_OPTIONS: { label: string; value: BrewerySortOption }[] = [
  { label: 'Name (A to Z)', value: 'name-asc' },
  { label: 'Name (Z to A)', value: 'name-desc' },
  { label: 'County (A to Z)', value: 'county-asc' },
  { label: 'City (A to Z)', value: 'city-asc' },
  { label: 'Region (A to Z)', value: 'region-asc' },
  { label: 'Type (A to Z)', value: 'type-asc' },
  { label: 'Recently Verified', value: 'verified-desc' },
];

type SearchParamsLike = { get: (key: string) => string | null } | null;

function parseFilters(params: SearchParamsLike): FilterState {
  const needsParam = params?.get('needs') || '';
  const legacyAmenity = params?.get('amenity') || '';
  const legacyGroup = legacyAmenity ? getAmenityGroupByLabel(legacyAmenity) : undefined;
  const needs = needsParam
    ? needsParam.split(',').filter(Boolean)
    : legacyGroup
      ? [legacyGroup.id]
      : legacyAmenity
        ? [legacyAmenity]
        : [];
  const radiusParam = params?.get('radius');
  const parsedRadius = radiusParam ? parseInt(radiusParam, 10) : 25;
  const pageParam = params?.get('page');
  const parsedPage = pageParam ? parseInt(pageParam, 10) : 1;

  return {
    search: params?.get('search') || '',
    region: (params?.get('region') as MarylandRegion) || '',
    type: (params?.get('type') as BreweryType) || '',
    county: params?.get('county') || '',
    city: params?.get('city') || '',
    status: params?.get('status') || '',
    beerStyle: (params?.get('beerStyle') as BeerStyle) || '',
    needs,
    sort: (params?.get('sort') as BrewerySortOption) || 'name-asc',
    postalCode: params?.get('postalCode') || '',
    radius: Number.isNaN(parsedRadius) ? 25 : parsedRadius,
    trail: params?.get('trail') || '',
    page: Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage,
  };
}

function buildUrl(filters: FilterState, base: '/breweries' | '/map' = '/breweries'): string {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.region) params.set('region', filters.region);
  if (filters.type) params.set('type', filters.type);
  if (filters.county) params.set('county', filters.county);
  if (filters.city) params.set('city', filters.city);
  if (filters.status) params.set('status', filters.status);
  if (filters.beerStyle) params.set('beerStyle', filters.beerStyle);
  if (filters.needs.length > 0) params.set('needs', filters.needs.join(','));
  if (filters.sort !== 'name-asc') params.set('sort', filters.sort);
  if (filters.postalCode) {
    params.set('postalCode', filters.postalCode);
    params.set('radius', String(filters.radius));
  }
  if (filters.trail) params.set('trail', filters.trail);
  if (base === '/breweries' && filters.page > 1) params.set('page', String(filters.page));
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

function areFiltersEqual(a: FilterState, b: FilterState): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function serializeParams(params: SearchParamsLike): string {
  return [
    'search',
    'region',
    'type',
    'county',
    'city',
    'status',
    'beerStyle',
    'needs',
    'amenity',
    'sort',
    'postalCode',
    'radius',
    'trail',
    'page',
  ]
    .map((key) => params?.get(key) || '')
    .join('|');
}

function slugifyCounty(countyName: string): string {
  return countyName
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function BreweriesDirectoryContent({ breweries, trails = [] }: BreweriesDirectoryContentProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [filters, setFilters] = useState<FilterState>(() => parseFilters(searchParams));
  const filtersRef = useRef(filters);
  const lastUrlRef = useRef(serializeParams(searchParams));

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  // Keep controls in sync with browser back/forward and shared links. Comparing
  // the serialized URL avoids resetting text input on every render because
  // useSearchParams can return a new object even when the query is unchanged.
  useEffect(() => {
    const serialized = serializeParams(searchParams);
    if (serialized === lastUrlRef.current) return;
    lastUrlRef.current = serialized;

    const next = parseFilters(searchParams);
    if (areFiltersEqual(next, filtersRef.current)) return;
    filtersRef.current = next;
    setFilters(next);
  }, [searchParams]);

  const pushUrl = useCallback(
    (next: FilterState, replace = false) => {
      filtersRef.current = next;
      setFilters(next);
      const url = buildUrl(next);
      if (replace) {
        router.replace(url);
      } else {
        router.push(url);
      }
    },
    [router]
  );

  const updateFilters = (patch: Partial<FilterState>) => {
    pushUrl({ ...filtersRef.current, ...patch, page: 1 });
  };

  // Debounce free-text search and ZIP entry so every keystroke does not
  // create a history entry.
  useEffect(() => {
    const urlSearch = parseFilters(searchParams).search;
    if (filters.search === urlSearch) return;

    const timer = setTimeout(() => {
      pushUrl({ ...filtersRef.current, search: filters.search, page: 1 }, true);
    }, 400);
    return () => clearTimeout(timer);
  }, [filters.search, searchParams, pushUrl]);

  useEffect(() => {
    const urlPostalCode = parseFilters(searchParams).postalCode;
    if (filters.postalCode === urlPostalCode) return;

    const timer = setTimeout(() => {
      pushUrl({ ...filtersRef.current, postalCode: filters.postalCode, page: 1 }, true);
    }, 400);
    return () => clearTimeout(timer);
  }, [filters.postalCode, searchParams, pushUrl]);

  const counties = useMemo(
    () => Array.from(new Set(breweries.map((b) => b.county))).sort(),
    [breweries]
  );
  const cities = useMemo(
    () => Array.from(new Set(breweries.map((b) => b.city))).sort(),
    [breweries]
  );
  const countyCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    breweries.forEach((b) => {
      counts[b.county] = (counts[b.county] || 0) + 1;
    });
    return counts;
  }, [breweries]);

  const postalCodeValidation = useMemo(() => {
    if (!filters.postalCode.trim()) return null;
    return validatePostalCode(filters.postalCode);
  }, [filters.postalCode]);

  const trailBreweryKeys = useMemo(() => {
    if (!filters.trail) return undefined;
    return trails.find((t) => t.id === filters.trail || t.slug === filters.trail)?.breweryKeys;
  }, [filters.trail, trails]);

  const filteredBreweries = filterBreweries(breweries, {
    search: filters.search,
    region: filters.region || undefined,
    type: filters.type || undefined,
    county: filters.county,
    city: filters.city,
    status: filters.status,
    beerStyle: filters.beerStyle || undefined,
    amenityGroups: filters.needs,
    radiusPostalCode: filters.postalCode || undefined,
    radiusMiles: filters.radius,
    trailBreweryKeys,
    sort: filters.sort,
  });

  const totalPages = Math.max(1, Math.ceil(filteredBreweries.length / DIRECTORY_PAGE_SIZE));
  const currentPage = Math.min(filters.page, totalPages);
  const pageStart = (currentPage - 1) * DIRECTORY_PAGE_SIZE;
  const pageEnd = Math.min(pageStart + DIRECTORY_PAGE_SIZE, filteredBreweries.length);
  const visibleBreweries = filteredBreweries.slice(pageStart, pageEnd);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const pages: number[] = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    if (start > 2) pages.push(0);
    for (let page = start; page <= end; page += 1) pages.push(page);
    if (end < totalPages - 1) pages.push(0);
    pages.push(totalPages);
    return pages;
  }, [currentPage, totalPages]);

  // Keep the URL in range when filters shrink the result set below the
  // currently requested page.
  useEffect(() => {
    if (filters.page !== currentPage) {
      pushUrl({ ...filtersRef.current, page: currentPage }, true);
    }
  }, [currentPage, filters.page, pushUrl]);

  const goToPage = (page: number) => {
    const next = Math.min(Math.max(page, 1), totalPages);
    if (next === currentPage) return;
    pushUrl({ ...filtersRef.current, page: next });
    document.getElementById('brewery-results')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  const activeFilterCount =
    [
      filters.search,
      filters.region,
      filters.type,
      filters.county,
      filters.city,
      filters.status,
      filters.beerStyle,
      filters.trail,
      filters.postalCode,
    ].filter(Boolean).length +
    filters.needs.length +
    (filters.sort !== 'name-asc' ? 1 : 0);

  const resetFilters = () => {
    filtersRef.current = DEFAULT_FILTERS;
    setFilters(DEFAULT_FILTERS);
    router.push('/breweries');
  };

  return (
    <>
      {/* Filter Controls Panel */}
      <div className="bg-white dark:bg-zinc-950 p-4 sm:p-6 md:p-8 rounded-3xl border border-zinc-200 dark:border-zinc-850 shadow-sm mb-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-850 pb-3">
          <div className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200 font-bold text-sm sm:text-base">
            <SlidersHorizontal className="w-4 h-4 text-amber-500" />
            <span>Find a brewery</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-extrabold text-zinc-950">
                {activeFilterCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={buildUrl(filters, '/map')}
              className="inline-flex items-center gap-1 text-xs font-bold text-zinc-600 hover:text-amber-700 dark:text-zinc-400 dark:hover:text-amber-400"
            >
              <Map className="w-3.5 h-3.5" aria-hidden="true" />
              Map view
            </Link>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-bold text-zinc-600 hover:text-amber-700 dark:text-zinc-400 dark:hover:text-amber-400 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset All Filters
              </button>
            )}
          </div>
        </div>

        {/* Primary search, ZIP, and radius */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          <div className="sm:col-span-6 space-y-1.5">
            <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
              Search Breweries
            </span>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
              <input
                type="text"
                aria-label="Search by name, style, city"
                placeholder="Search by name, style, city..."
                value={filters.search}
                onChange={(e) => {
                  const next = { ...filtersRef.current, search: e.target.value };
                  filtersRef.current = next;
                  setFilters(next);
                }}
                className="w-full pl-10 pr-9 py-2.5 sm:py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-zinc-50 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500 min-h-[44px]"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => updateFilters({ search: '' })}
                  aria-label="Clear search text"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-full focus:outline-none"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="sm:col-span-3 space-y-1.5">
            <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
              ZIP Code
            </span>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-500 w-4 h-4 pointer-events-none" />
              <input
                type="text"
                aria-label="Filter by ZIP Code"
                placeholder="ZIP (e.g. 21701)"
                value={filters.postalCode}
                onChange={(e) => {
                  const next = { ...filtersRef.current, postalCode: e.target.value };
                  filtersRef.current = next;
                  setFilters(next);
                }}
                maxLength={5}
                className="w-full pl-9 pr-8 py-2.5 sm:py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-zinc-50 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500 min-h-[44px]"
              />
              {filters.postalCode && (
                <button
                  type="button"
                  onClick={() => updateFilters({ postalCode: '' })}
                  aria-label="Clear ZIP code input"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-full focus:outline-none"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="sm:col-span-3 space-y-1.5">
            <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
              Distance
            </span>
            <div className="relative">
              <select
                value={filters.radius}
                onChange={(e) => updateFilters({ radius: parseInt(e.target.value, 10) })}
                aria-label="Distance radius in miles"
                className="appearance-none w-full pl-3 pr-8 py-2.5 sm:py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer min-h-[44px] truncate"
              >
                <option value={5}>5 miles</option>
                <option value={10}>10 miles</option>
                <option value={25}>25 miles</option>
                <option value={50}>50 miles</option>
                <option value={100}>100 miles</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
            </div>
          </div>
        </div>

        <AmenityNeedChips
          selected={filters.needs}
          onChange={(needs) => updateFilters({ needs })}
        />

        {/* Trail selector stays visible because it is a primary way to explore. */}
        {trails.length > 0 && (
          <div className="space-y-1.5">
            <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
              Regional Trail Itinerary
            </span>
            <div className="relative">
              <select
                value={filters.trail}
                onChange={(e) => updateFilters({ trail: e.target.value })}
                aria-label="Filter by Regional Beer Trail"
                className="appearance-none w-full pl-3.5 pr-9 py-2.5 sm:py-3 bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30 rounded-xl text-xs sm:text-sm font-bold text-amber-700 dark:text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer min-h-[44px] truncate"
              >
                <option value="" className="text-zinc-900 dark:text-zinc-100">
                  Select Regional Beer Trail...
                </option>
                {trails.map((t) => (
                  <option key={t.id} value={t.id} className="text-zinc-900 dark:text-zinc-100">
                    {t.name} ({t.stopCount} stops)
                  </option>
                ))}
              </select>
              <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-500 w-4 h-4 pointer-events-none" />
            </div>
          </div>
        )}

        {/* Advanced filters stay collapsed until needed. */}
        <details className="pt-3 border-t border-zinc-100 dark:border-zinc-850">
          <summary className="cursor-pointer text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:text-amber-700 dark:hover:text-amber-400">
            More filters (area, type, status, style, sort)
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 pt-3">
            <div className="space-y-1.5">
              <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                Region
              </span>
              <div className="relative">
                <select
                  value={filters.region}
                  onChange={(e) => updateFilters({ region: e.target.value as MarylandRegion | '' })}
                  aria-label="Filter by region"
                  className="appearance-none w-full pl-3.5 pr-9 py-2.5 sm:py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer min-h-[44px] truncate"
                >
                  <option value="">All Regions</option>
                  {(['Capital', 'Central', 'Eastern Shore', 'Southern', 'Western'] as MarylandRegion[]).map((region) => (
                    <option key={region} value={region}>
                      {region} Region
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                County
              </span>
              <div className="relative">
                <select
                  value={filters.county}
                  onChange={(e) => updateFilters({ county: e.target.value })}
                  aria-label="Filter by county"
                  className="appearance-none w-full pl-3.5 pr-9 py-2.5 sm:py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer min-h-[44px] truncate"
                >
                  <option value="">All Counties</option>
                  {counties.map((county) => (
                    <option key={county} value={county}>
                      {formatCountyLabel(county)} ({countyCounts[county] || 0})
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                City
              </span>
              <div className="relative">
                <select
                  value={filters.city}
                  onChange={(e) => updateFilters({ city: e.target.value })}
                  aria-label="Filter by city"
                  className="appearance-none w-full pl-3.5 pr-9 py-2.5 sm:py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer min-h-[44px] truncate"
                >
                  <option value="">All Cities</option>
                  {cities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                Brewery Type
              </span>
              <div className="relative">
                <select
                  value={filters.type}
                  onChange={(e) => updateFilters({ type: e.target.value as BreweryType | '' })}
                  aria-label="Filter by brewery type"
                  className="appearance-none w-full pl-3.5 pr-9 py-2.5 sm:py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer min-h-[44px] truncate"
                >
                  <option value="">All Brewery Types</option>
                  {(['Microbrewery', 'Brewpub', 'Production', 'Farm Brewery'] as BreweryType[]).map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                <BeerIcon className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                Operational Status
              </span>
              <div className="relative">
                <select
                  value={filters.status}
                  onChange={(e) => updateFilters({ status: e.target.value })}
                  aria-label="Filter by operational status"
                  className="appearance-none w-full pl-3.5 pr-9 py-2.5 sm:py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer min-h-[44px] truncate"
                >
                  {OPERATIONAL_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                Beer Style
              </span>
              <div className="relative">
                <select
                  value={filters.beerStyle}
                  onChange={(e) => updateFilters({ beerStyle: e.target.value as BeerStyle | '' })}
                  aria-label="Filter by beer style"
                  className="appearance-none w-full pl-3.5 pr-9 py-2.5 sm:py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer min-h-[44px] truncate"
                >
                  <option value="">All Beer Styles</option>
                  {BEER_STYLES.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                </select>
                <BeerIcon className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                Sort Results
              </span>
              <div className="relative">
                <select
                  value={filters.sort}
                  onChange={(e) => updateFilters({ sort: e.target.value as BrewerySortOption })}
                  aria-label="Sort breweries"
                  className="appearance-none w-full pl-3.5 pr-9 py-2.5 sm:py-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer min-h-[44px] truncate"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Sort: {opt.label}
                    </option>
                  ))}
                </select>
                <ArrowUpDown className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4 pointer-events-none" />
              </div>
            </div>
          </div>
        </details>

        {/* Active ZIP callout */}
        {filters.postalCode && (
          postalCodeValidation && !postalCodeValidation.isValid ? (
            <div className="flex items-center justify-between text-xs px-3.5 py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-600 dark:text-red-400">
              <span className="flex items-center gap-1.5 font-semibold">
                <MapPin className="w-4 h-4 text-red-500 shrink-0" />
                {postalCodeValidation.error || `Invalid postal code '${filters.postalCode}'`}
              </span>
              <button
                type="button"
                onClick={() => updateFilters({ postalCode: '' })}
                className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                Clear Input <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs px-3.5 py-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-700 dark:text-amber-400">
              <span className="flex items-center gap-1.5 font-semibold">
                <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                Searching within {filters.radius} miles of ZIP Code <span className="font-bold underline">{filters.postalCode}</span>
              </span>
              <button
                type="button"
                onClick={() => updateFilters({ postalCode: '' })}
                className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                Clear ZIP Filter <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        )}

        <div
          aria-live="polite"
          aria-atomic="true"
          className="flex flex-wrap items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 pt-3 border-t border-zinc-100 dark:border-zinc-850 gap-2"
        >
          <div>
            Showing{' '}
            <span className="font-bold text-zinc-800 dark:text-zinc-200">
              {filteredBreweries.length === 0 ? 0 : pageStart + 1}
              {filteredBreweries.length > 0 ? `–${pageEnd}` : ''}
            </span>{' '}
            of {filteredBreweries.length} breweries
          </div>
          {activeFilterCount > 0 && (
            <span className="text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1">
              <Filter className="w-3 h-3 fill-current" />
              {activeFilterCount} {activeFilterCount === 1 ? 'filter' : 'filters'} applied
            </span>
          )}
        </div>
      </div>

      {/* Directory Grid or Empty State */}
      {filteredBreweries.length > 0 ? (
        <>
          <div id="brewery-results" className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {visibleBreweries.map((brewery) => (
              <BreweryCard key={brewery.id} brewery={brewery} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Brewery directory pagination"
              className="mt-10 flex flex-wrap items-center justify-center gap-2"
            >
              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="inline-flex items-center rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-700 hover:border-amber-400 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-850 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:text-amber-400"
              >
                Previous
              </button>

              {pageNumbers.map((page, index) =>
                page === 0 ? (
                  <span
                    key={`ellipsis-${index}`}
                    aria-hidden="true"
                    className="px-1 text-xs font-bold text-zinc-400"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={page}
                    type="button"
                    onClick={() => goToPage(page)}
                    aria-label={`Page ${page}`}
                    aria-current={page === currentPage ? 'page' : undefined}
                    className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-xs font-bold ${
                      page === currentPage
                        ? 'border-amber-500 bg-amber-500 text-zinc-950'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-amber-400 hover:text-amber-700 dark:border-zinc-850 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:text-amber-400'
                    }`}
                  >
                    {page}
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="inline-flex items-center rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-700 hover:border-amber-400 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-850 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:text-amber-400"
              >
                Next
              </button>
            </nav>
          )}
        </>
      ) : (
        <EmptyState
          title="No Breweries Found"
          description="We couldn't find any breweries matching your current search parameters. Try resetting your filters."
          actionLabel="Reset All Filters"
          onAction={resetFilters}
          icon="beer"
        />
      )}

      {/* Compact discovery links, collapsed to keep the page focused. */}
      <details className="mt-12 pt-8 border-t border-zinc-200 dark:border-zinc-850">
        <summary className="cursor-pointer text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
          Browse by county or city
        </summary>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-5">
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-amber-500" />
              Counties
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {counties.map((county) => (
                <Link
                  key={county}
                  href={`/breweries/county/${slugifyCounty(county)}`}
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-amber-400 hover:text-amber-700 dark:border-zinc-850 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:text-amber-400"
                >
                  {county} <span className="text-[10px] font-normal text-zinc-500">({countyCounts[county] || 0})</span>
                </Link>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-amber-500" />
              Cities
            </h3>
            <div className="flex flex-wrap gap-2">
              {cities.map((city) => (
                <Link
                  key={city}
                  href={`/breweries?city=${encodeURIComponent(city)}`}
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-amber-400 hover:text-amber-700 dark:border-zinc-850 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:text-amber-400"
                >
                  {city}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </details>
    </>
  );
}

export function BreweriesDirectoryContainer({ breweries, trails = [] }: BreweriesDirectoryContentProps) {
  return (
    <Suspense fallback={<div>Loading breweries directory...</div>}>
      <BreweriesDirectoryContent breweries={breweries} trails={trails} />
    </Suspense>
  );
}
