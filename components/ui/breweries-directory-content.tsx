'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpDown,
  Beer as BeerIcon,
  ChevronDown,
  Filter,
  Map,
  MapPin,
  RotateCcw,
  Search,
  Tag,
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
import { AMENITY_GROUPS, getAmenityGroupByLabel } from '@/lib/constants/amenity-groups';
import { CATEGORY_MAP } from '@/lib/constants/categories';
import { filterBreweries, BreweryFilterParams, BrewerySortOption } from '@/lib/utils/filter-breweries';
import { validatePostalCode } from '@/lib/utils/geocoding';
import { formatCountyLabel, slugifyCounty } from '@/lib/utils/county';
import { Pagination } from '@/components/ui/pagination';
import { cn } from '@/lib/utils';
import { trackEvent } from '@/lib/analytics/umami';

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

const locationChipBase =
  'flex min-h-[38px] w-full items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-amber-500';
const locationChipIdle =
  'border-zinc-200 bg-white text-zinc-700 hover:border-amber-400 hover:text-amber-800 dark:border-zinc-850 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-amber-500/60 dark:hover:text-amber-400';
const locationChipActive =
  'border-amber-500 bg-amber-500 text-zinc-950 dark:border-amber-400 dark:bg-amber-500 dark:text-zinc-950';
const locationChipEmpty =
  'cursor-not-allowed border-dashed text-zinc-400 opacity-70 hover:border-zinc-200 hover:text-zinc-400 dark:border-zinc-850 dark:text-zinc-500 dark:hover:border-zinc-850 dark:hover:text-zinc-500';

/**
 * Location chips show the result count for the current filters, so a chip with
 * no matches is disabled instead of sending the visitor to an empty list.
 */
function LocationChip({
  label,
  count,
  active,
  scope,
  onSelect,
}: {
  label: string;
  count: number;
  active: boolean;
  scope: 'county' | 'city';
  onSelect: () => void;
}) {
  const unavailable = count === 0 && !active;
  const action = active
    ? `remove ${scope} filter`
    : unavailable
      ? 'no matches with the current filters'
      : `filter by ${scope}`;

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={unavailable}
      aria-pressed={active}
      aria-label={`${label} ${count} — ${action}`}
      title={unavailable ? 'No breweries match the current filters' : undefined}
      className={cn(
        locationChipBase,
        active ? locationChipActive : locationChipIdle,
        unavailable && locationChipEmpty
      )}
    >
      <span className="truncate">{label}</span>{' '}
      <span
        className={cn(
          'text-[10px] font-bold',
          active ? 'text-zinc-900' : 'text-zinc-500 dark:text-zinc-400'
        )}
      >
        {count}
      </span>
    </button>
  );
}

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

/** Every directory filter except the county/city location scope. */
function locationNeutralFilters(
  filters: FilterState,
  trailBreweryKeys?: Iterable<string>
): BreweryFilterParams {
  return {
    search: filters.search,
    region: filters.region || undefined,
    type: filters.type || undefined,
    status: filters.status,
    beerStyle: filters.beerStyle || undefined,
    amenityGroups: filters.needs,
    radiusPostalCode: filters.postalCode || undefined,
    radiusMiles: filters.radius,
    trailBreweryKeys,
  };
}

function countByLocation(
  entries: BreweryDirectoryEntry[],
  keyOf: (brewery: BreweryDirectoryEntry) => string
): Record<string, number> {
  const counts: Record<string, number> = {};
  entries.forEach((brewery) => {
    const key = keyOf(brewery);
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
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
    (next: FilterState, replace = false, options?: { scroll?: boolean }) => {
      filtersRef.current = next;
      setFilters(next);
      const url = buildUrl(next);
      const navigate = replace ? router.replace : router.push;
      if (options?.scroll === false) {
        navigate(url, { scroll: false });
      } else {
        navigate(url);
      }
    },
    [router]
  );

  const updateFilters = (patch: Partial<FilterState>) => {
    for (const [name, value] of Object.entries(patch)) {
      if (name === 'page' || value === '' || value === null || value === undefined) continue;
      trackEvent('filter', {
        name,
        value: Array.isArray(value) ? value.join(',') : String(value),
      });
    }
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
  const categoryLinks = useMemo(
    () =>
      Object.entries(CATEGORY_MAP).map(([slug, category]) => ({
        slug,
        name: category.name,
        icon: category.icon,
        count: breweries.filter(category.filterFn).length,
      })),
    [breweries]
  );

  const postalCodeValidation = useMemo(() => {
    if (!filters.postalCode.trim()) return null;
    return validatePostalCode(filters.postalCode);
  }, [filters.postalCode]);

  const trailBreweryKeys = useMemo(() => {
    if (!filters.trail) return undefined;
    return trails.find((t) => t.id === filters.trail || t.slug === filters.trail)?.breweryKeys;
  }, [filters.trail, trails]);

  const locationFilters = locationNeutralFilters(filters, trailBreweryKeys);

  const filteredBreweries = filterBreweries(breweries, {
    ...locationFilters,
    county: filters.county,
    city: filters.city,
    sort: filters.sort,
  });

  // Each location chip shows how many breweries you get after choosing it, so
  // it counts every active filter except the county/city scope (choosing one
  // clears the other).
  const locationFacetBreweries = filterBreweries(breweries, locationFilters);
  const countyCounts = countByLocation(locationFacetBreweries, (brewery) => brewery.county);
  const cityCounts = countByLocation(locationFacetBreweries, (brewery) => brewery.city);

  const reportedEmptySearch = useRef<string | null>(null);
  useEffect(() => {
    const term = filters.search.trim().toLowerCase();
    if (term.length < 2 || filteredBreweries.length > 0) {
      reportedEmptySearch.current = null;
      return;
    }
    if (reportedEmptySearch.current === term) return;

    reportedEmptySearch.current = term;
    trackEvent('search-empty', { term: term.slice(0, 40) });
  }, [filters.search, filteredBreweries.length]);

  const totalPages = Math.max(1, Math.ceil(filteredBreweries.length / DIRECTORY_PAGE_SIZE));
  const currentPage = Math.min(filters.page, totalPages);
  const pageStart = (currentPage - 1) * DIRECTORY_PAGE_SIZE;
  const pageEnd = Math.min(pageStart + DIRECTORY_PAGE_SIZE, filteredBreweries.length);
  const visibleBreweries = filteredBreweries.slice(pageStart, pageEnd);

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

  const scrollToResults = useCallback(() => {
    if (typeof document === 'undefined') return;
    const target = document.getElementById('brewery-results');
    if (!target) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, []);

  // County and city are alternative location scopes, so choosing one clears the
  // other; every non-location filter (search, needs, type, …) is preserved.
  const applyLocation = (patch: { county?: string; city?: string }) => {
    const current = filtersRef.current;
    const next: FilterState = {
      ...current,
      city: patch.county !== undefined ? '' : current.city,
      county: patch.city !== undefined ? '' : current.county,
      ...patch,
      page: 1,
    };
    pushUrl(next, false, { scroll: false });
    scrollToResults();
  };

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; patch: Partial<FilterState> }[] = [];

    if (filters.search) {
      chips.push({
        key: 'search',
        label: `Search: "${filters.search}"`,
        patch: { search: '' },
      });
    }
    if (filters.region) {
      chips.push({ key: 'region', label: `Region: ${filters.region}`, patch: { region: '' } });
    }
    if (filters.county) {
      chips.push({
        key: 'county',
        label: `County: ${formatCountyLabel(filters.county)}`,
        patch: { county: '' },
      });
    }
    if (filters.city) {
      chips.push({ key: 'city', label: `City: ${filters.city}`, patch: { city: '' } });
    }
    if (filters.type) {
      chips.push({ key: 'type', label: `Type: ${filters.type}`, patch: { type: '' } });
    }
    if (filters.status) {
      const label =
        OPERATIONAL_STATUS_OPTIONS.find((option) => option.value === filters.status)?.label ??
        filters.status;
      chips.push({ key: 'status', label: `Status: ${label}`, patch: { status: '' } });
    }
    if (filters.beerStyle) {
      chips.push({
        key: 'beerStyle',
        label: `Style: ${filters.beerStyle}`,
        patch: { beerStyle: '' },
      });
    }
    filters.needs.forEach((need) => {
      const label = AMENITY_GROUPS.find((group) => group.id === need)?.label ?? need;
      chips.push({
        key: `need-${need}`,
        label: `Need: ${label}`,
        patch: { needs: filters.needs.filter((item) => item !== need) },
      });
    });
    if (filters.trail) {
      const label =
        trails.find((trail) => trail.id === filters.trail || trail.slug === filters.trail)?.name ??
        filters.trail;
      chips.push({ key: 'trail', label: `Trail: ${label}`, patch: { trail: '' } });
    }
    if (filters.postalCode) {
      chips.push({
        key: 'postalCode',
        label: `Within ${filters.radius} mi of ${filters.postalCode}`,
        patch: { postalCode: '' },
      });
    }
    if (filters.sort !== 'name-asc') {
      const label = SORT_OPTIONS.find((option) => option.value === filters.sort)?.label ?? filters.sort;
      chips.push({ key: 'sort', label: `Sort: ${label}`, patch: { sort: 'name-asc' } });
    }
    return chips;
  }, [filters, trails]);

  return (
    <>
      {/* Filter Controls Panel */}
      <div className="bg-white dark:bg-zinc-950 p-4 sm:p-6 md:p-8 rounded-3xl border border-zinc-200 dark:border-zinc-850 shadow-sm mb-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-850 pb-3">
          <div className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200 font-bold text-sm sm:text-base">
            <SlidersHorizontal className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-bold">Find a brewery</h2>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-extrabold text-zinc-950">
                {activeFilterCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={buildUrl(filters, '/map')}
              className="inline-flex items-center gap-1 text-xs font-bold text-zinc-600 hover:text-amber-800 dark:text-zinc-400 dark:hover:text-amber-400"
            >
              <Map className="w-3.5 h-3.5" aria-hidden="true" />
              Map view
            </Link>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-bold text-zinc-600 hover:text-amber-800 dark:text-zinc-400 dark:hover:text-amber-400 cursor-pointer"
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
                className="appearance-none w-full pl-3.5 pr-9 py-2.5 sm:py-3 bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30 rounded-xl text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer min-h-[44px] truncate"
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
          <summary className="cursor-pointer text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:text-amber-800 dark:hover:text-amber-400">
            More filters (region, type, status, style, sort)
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
            <div className="flex items-center justify-between text-xs px-3.5 py-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-800 dark:text-amber-400">
              <span className="flex items-center gap-1.5 font-semibold">
                <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                Searching within {filters.radius} miles of ZIP Code <span className="font-bold underline">{filters.postalCode}</span>
              </span>
              <button
                type="button"
                onClick={() => updateFilters({ postalCode: '' })}
                className="text-xs font-bold text-amber-800 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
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
            <span className="text-amber-800 dark:text-amber-400 font-semibold flex items-center gap-1">
              <Filter className="w-3 h-3 fill-current" />
              {activeFilterCount} {activeFilterCount === 1 ? 'filter' : 'filters'} applied
              <a
                href="#active-filters"
                className="ml-1 underline decoration-dotted hover:no-underline focus-visible:outline-2 focus-visible:outline-amber-500"
              >
                see them
              </a>
            </span>
          )}
        </div>
      </div>

      {/* Location discovery sits above the results so it stays findable. */}
      <section
        id="browse-by-county-or-city"
        aria-labelledby="browse-by-location-heading"
        className="bg-white dark:bg-zinc-950 p-4 sm:p-6 rounded-3xl border border-zinc-200 dark:border-zinc-850 shadow-sm mb-8 space-y-4 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-850 pb-3">
          <h2
            id="browse-by-location-heading"
            className="flex items-center gap-2 text-sm sm:text-base font-bold text-zinc-800 dark:text-zinc-200"
          >
            <MapPin className="w-4 h-4 text-amber-500" aria-hidden="true" />
            Browse by county or city
          </h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Tap a county or city to filter the list below. Greyed entries have no matches.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Counties ({counties.length})
            </h3>
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[144px] md:max-h-[184px] overflow-y-auto pr-1">
              {counties.map((county) => {
                const active = filters.county === county;
                return (
                  <li key={county}>
                    <LocationChip
                      label={county}
                      count={countyCounts[county] || 0}
                      active={active}
                      scope="county"
                      onSelect={() => applyLocation({ county: active ? '' : county })}
                    />
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Cities ({cities.length})
            </h3>
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[144px] md:max-h-[184px] overflow-y-auto pr-1">
              {cities.map((city) => {
                const active = filters.city === city;
                return (
                  <li key={city}>
                    <LocationChip
                      label={city}
                      count={cityCounts[city] || 0}
                      active={active}
                      scope="city"
                      onSelect={() => applyLocation({ city: active ? '' : city })}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <details className="group rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 py-2 dark:border-zinc-850 dark:bg-zinc-900/40">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
            <ChevronDown
              className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
            Read a county guide ({counties.length})
          </summary>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-xs font-semibold">
            {counties.map((county) => (
              <li key={county}>
                <Link
                  href={`/breweries/county/${slugifyCounty(county)}`}
                  className="text-amber-800 underline decoration-dotted underline-offset-2 hover:no-underline dark:text-amber-400"
                >
                  {formatCountyLabel(county)}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section
        id="browse-by-category"
        aria-labelledby="browse-by-category-heading"
        className="bg-white dark:bg-zinc-950 p-4 sm:p-6 rounded-3xl border border-zinc-200 dark:border-zinc-850 shadow-sm mb-8 space-y-4 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-850 pb-3">
          <h2
            id="browse-by-category-heading"
            className="flex items-center gap-2 text-sm sm:text-base font-bold text-zinc-800 dark:text-zinc-200"
          >
            <Tag className="w-4 h-4 text-amber-500" aria-hidden="true" />
            Browse by category
          </h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Brewery types and amenities, with a guide for each
          </span>
        </div>

        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {categoryLinks.map(({ slug, name, icon, count }) => (
            <li key={slug}>
              <Link
                href={`/breweries/category/${slug}`}
                className={cn(locationChipBase, locationChipIdle)}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  {icon}
                  <span className="truncate">{name}</span>
                </span>
                <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400">
                  {count}
                  <span className="sr-only"> breweries in this category guide</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Active filters stay next to the results so it is obvious why the list
          is shorter than the full directory. */}
      {activeFilterChips.length > 0 && (
        <div
          id="active-filters"
          role="group"
          aria-label="Active filters"
          className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] px-3 py-2.5 scroll-mt-24"
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            Filtered by
          </span>
          {activeFilterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => updateFilters(chip.patch)}
              aria-label={`Remove filter ${chip.label}`}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-amber-500/40 bg-white px-2.5 py-1 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-amber-500 dark:bg-zinc-950 dark:text-amber-300 dark:hover:bg-amber-950/30"
            >
              {chip.label}
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ))}
          <div className="ml-auto flex items-center gap-3">
            {filters.county && (
              <Link
                href={`/breweries/county/${slugifyCounty(filters.county)}`}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 underline decoration-dotted underline-offset-2 hover:no-underline dark:text-amber-300"
              >
                Read the {formatCountyLabel(filters.county)} guide
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[32px] items-center gap-1 text-xs font-bold text-zinc-600 transition-colors hover:text-amber-800 dark:text-zinc-400 dark:hover:text-amber-400"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all
            </button>
          </div>
        </div>
      )}

      {/* Directory Grid or Empty State */}
      <div id="brewery-results" className="scroll-mt-24">
        {filteredBreweries.length > 0 ? (
          <>
            <div role="region" aria-label="Brewery results" className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {visibleBreweries.map((brewery) => (
                <BreweryCard key={brewery.id} brewery={brewery} />
              ))}
            </div>

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredBreweries.length}
              pageSize={DIRECTORY_PAGE_SIZE}
              itemNoun={filteredBreweries.length === 1 ? 'brewery' : 'breweries'}
              label="Brewery directory pagination"
              onPageChange={goToPage}
              scrollTargetId="brewery-results"
              showSummary={false}
            />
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
      </div>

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
