import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import React from 'react';
import { BreweriesDirectoryContainer } from '@/components/ui/breweries-directory-content';
import { Brewery } from '@/lib/types';

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useSearchParams: () => ({ get: () => null }),
}));

function makeBrewery(overrides: Partial<Brewery>): Brewery {
  return {
    id: 'x',
    slug: 'x',
    name: 'X Brewing',
    type: 'Microbrewery',
    region: 'Central',
    status: 'Open',
    address: '1 Main St',
    city: 'Baltimore',
    county: 'Baltimore City',
    state: 'MD',
    zipCode: '21201',
    phone: '410-555-0100',
    website: 'https://example.com',
    socialLinks: {},
    coordinates: { lat: 39.29, lng: -76.61 },
    description: 'Test brewery.',
    image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
    hours: [],
    structuredHours: [],
    beerStyles: ['IPA'],
    amenities: [],
    featured: false,
    lastVerified: '2026-08-01',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
    ...overrides,
  };
}

const breweries: Brewery[] = [
  makeBrewery({ id: '1', slug: 'baltimore-one', name: 'Baltimore One', city: 'Baltimore', county: 'Baltimore City' }),
  makeBrewery({ id: '2', slug: 'baltimore-two', name: 'Baltimore Two', city: 'Baltimore', county: 'Baltimore City' }),
  makeBrewery({ id: '3', slug: 'frederick-one', name: 'Frederick One', city: 'Frederick', county: 'Frederick' }),
];

describe('Directory location filters', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockReplace.mockClear();
  });

  it('filters in place when a county chip is chosen, matching the city chip behavior', () => {
    render(<BreweriesDirectoryContainer breweries={breweries} />);

    const countyChip = screen.getByRole('button', { name: /^Frederick \d+ — filter by county$/ });
    fireEvent.click(countyChip);

    expect(mockPush).toHaveBeenCalledWith('/breweries?county=Frederick', { scroll: false });
    expect(screen.getByText(/Showing/)).toHaveTextContent('of 1 breweries');
    expect(screen.getByRole('button', { name: /^Frederick \d+ — remove county filter$/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByText('Frederick One')).toBeInTheDocument();
    expect(screen.queryByText('Baltimore One')).not.toBeInTheDocument();
  });

  it('filters in place when a city chip is chosen and clears an active county', () => {
    render(<BreweriesDirectoryContainer breweries={breweries} />);

    fireEvent.click(screen.getByRole('button', { name: /^Frederick \d+ — filter by county$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Baltimore \d+ — filter by city$/ }));

    expect(mockPush).toHaveBeenLastCalledWith('/breweries?city=Baltimore', { scroll: false });
    expect(screen.getByText(/Showing/)).toHaveTextContent('of 2 breweries');
    expect(screen.getByRole('button', { name: /^Baltimore \d+ — remove city filter$/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('counts counties and cities against the other active filters', () => {
    const facetBreweries = [
      makeBrewery({ id: '1', slug: 'baltimore-dog', name: 'Baltimore Dog', city: 'Baltimore', county: 'Baltimore City', amenities: ['Dog Friendly'] }),
      makeBrewery({ id: '2', slug: 'baltimore-plain', name: 'Baltimore Plain', city: 'Baltimore', county: 'Baltimore City', amenities: [] }),
      makeBrewery({ id: '3', slug: 'frederick-dog', name: 'Frederick Dog', city: 'Frederick', county: 'Frederick', amenities: ['Dog Friendly'] }),
    ];
    render(<BreweriesDirectoryContainer breweries={facetBreweries} />);

    expect(
      screen.getByRole('button', { name: 'Baltimore City 2 — filter by county' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Baltimore 2 — filter by city' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Dog Friendly' }));

    expect(
      screen.getByRole('button', { name: 'Baltimore City 1 — filter by county' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Frederick 1 — filter by county' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Baltimore 1 — filter by city' })).toBeInTheDocument();
  });

  it('disables location chips that the current filters would empty', () => {
    const facetBreweries = [
      makeBrewery({ id: '1', slug: 'baltimore-plain', name: 'Baltimore Plain', city: 'Baltimore', county: 'Baltimore City', amenities: [] }),
      makeBrewery({ id: '2', slug: 'frederick-dog', name: 'Frederick Dog', city: 'Frederick', county: 'Frederick', amenities: ['Dog Friendly'] }),
    ];
    render(<BreweriesDirectoryContainer breweries={facetBreweries} />);

    fireEvent.click(screen.getByRole('button', { name: 'Dog Friendly' }));

    const emptiedCounty = screen.getByRole('button', {
      name: 'Baltimore City 0 — no matches with the current filters',
    });
    const emptiedCity = screen.getByRole('button', {
      name: 'Baltimore 0 — no matches with the current filters',
    });
    expect(emptiedCounty).toBeDisabled();
    expect(emptiedCity).toBeDisabled();
    expect(emptiedCounty).toHaveAttribute('title', 'No breweries match the current filters');

    const pushesAfterNeed = mockPush.mock.calls.length;
    fireEvent.click(emptiedCounty);
    fireEvent.click(emptiedCity);
    expect(mockPush).toHaveBeenCalledTimes(pushesAfterNeed);

    expect(screen.getByRole('button', { name: 'Frederick 1 — filter by county' })).toBeEnabled();
  });

  it('keeps an active location chip clickable so the filter can be removed', () => {
    render(<BreweriesDirectoryContainer breweries={breweries} />);

    fireEvent.click(screen.getByRole('button', { name: /^Frederick \d+ — filter by county$/ }));

    const active = screen.getByRole('button', { name: /^Frederick \d+ — remove county filter$/ });
    expect(active).toBeEnabled();
  });

  it('keeps city counts meaningful while a county filter is active', () => {
    const facetBreweries = [
      makeBrewery({ id: '1', slug: 'baltimore-one', name: 'Baltimore One', city: 'Baltimore', county: 'Baltimore City' }),
      makeBrewery({ id: '2', slug: 'frederick-one', name: 'Frederick One', city: 'Frederick', county: 'Frederick' }),
      makeBrewery({ id: '3', slug: 'frederick-two', name: 'Frederick Two', city: 'Frederick', county: 'Frederick' }),
    ];
    render(<BreweriesDirectoryContainer breweries={facetBreweries} />);

    fireEvent.click(screen.getByRole('button', { name: /^Frederick \d+ — filter by county$/ }));

    // Choosing a city clears the county, so its chip counts the breweries that
    // choice would reveal instead of dropping to zero.
    expect(screen.getByRole('button', { name: 'Frederick 2 — filter by city' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Baltimore 1 — filter by city' })).toBeInTheDocument();
  });

  it('spells out the active filters and lets each one be removed', () => {
    render(<BreweriesDirectoryContainer breweries={breweries} />);

    fireEvent.click(screen.getByRole('button', { name: /^Frederick \d+ — filter by county$/ }));

    const chipRow = screen.getByRole('group', { name: 'Active filters' });
    expect(within(chipRow).getByText('County: Frederick County')).toBeInTheDocument();

    fireEvent.click(within(chipRow).getByRole('button', { name: 'Remove filter County: Frederick County' }));

    expect(mockPush).toHaveBeenLastCalledWith('/breweries');
    expect(screen.queryByRole('group', { name: 'Active filters' })).not.toBeInTheDocument();
    expect(screen.getByText(/Showing/)).toHaveTextContent('of 3 breweries');
  });

  it('links to the county guide while a county filter is active', () => {
    render(<BreweriesDirectoryContainer breweries={breweries} />);

    fireEvent.click(screen.getByRole('button', { name: /^Frederick \d+ — filter by county$/ }));

    expect(
      screen.getByRole('link', { name: /Read the Frederick County guide/i })
    ).toHaveAttribute('href', '/breweries/county/frederick');
  });

  it('exposes county guides outside the footer', () => {
    render(<BreweriesDirectoryContainer breweries={breweries} />);

    expect(screen.getByText(/Read a county guide/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Baltimore City' })).toHaveAttribute(
      'href',
      '/breweries/county/baltimore-city'
    );
    expect(screen.getByRole('link', { name: 'Frederick County' })).toHaveAttribute(
      'href',
      '/breweries/county/frederick'
    );
  });

  it('links every category to its guide with a live brewery count', () => {
    const categoryBreweries = [
      makeBrewery({ id: '1', slug: 'dog-one', name: 'Dog One', amenities: ['Dog Friendly'] }),
      makeBrewery({ id: '2', slug: 'dog-two', name: 'Dog Two', amenities: ['Dog Friendly'] }),
      makeBrewery({ id: '3', slug: 'plain', name: 'Plain Brewing' }),
    ];

    render(<BreweriesDirectoryContainer breweries={categoryBreweries} />);

    const dogFriendly = screen.getByRole('link', { name: /Dog Friendly/ });
    expect(dogFriendly).toHaveAttribute('href', '/breweries/category/dog-friendly');
    expect(dogFriendly).toHaveTextContent('2');

    const microbrewery = screen.getByRole('link', { name: /Microbrewery/ });
    expect(microbrewery).toHaveAttribute('href', '/breweries/category/microbrewery');
    expect(microbrewery).toHaveTextContent('3');
  });
});
