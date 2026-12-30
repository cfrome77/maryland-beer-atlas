import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { BreweriesDirectoryContainer } from '@/components/ui/breweries-directory-content';
import { Brewery } from '@/lib/types';

// Mock useRouter and useSearchParams
const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  useSearchParams: () => ({
    get: vi.fn(() => null),
  }),
}));

const mockBreweries: Brewery[] = [
  {
    id: '1',
    slug: 'brewery-one',
    name: 'Brewery One',
    type: 'Microbrewery',
    region: 'Central',
    status: 'Open',
    address: '123 Main St',
    city: 'Baltimore',
    county: 'Baltimore City',
    state: 'MD',
    zipCode: '21201',
    phone: '410-555-0101',
    website: 'https://breweryone.com',
    socialLinks: { instagram: 'https://instagram.com/breweryone' },
    coordinates: { lat: 39.2904, lng: -76.6122 },
    description: 'A great Baltimore Microbrewery.',
    image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
    hours: [{ day: 'Monday', hours: '4 PM - 10 PM' }],
    structuredHours: [
      { day: 'Monday', isClosed: false, periods: [{ opens: '16:00', closes: '22:00' }] },
    ],
    beerStyles: ['IPA', 'Stout'],
    amenities: ['Dog Friendly', 'Outdoor Seating'],
    featured: true,
    lastVerified: '2026-08-01',
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
  },
  {
    id: '2',
    slug: 'brewery-two',
    name: 'Brewery Two',
    type: 'Brewpub',
    region: 'Western',
    status: 'Temporarily closed',
    address: '456 West St',
    city: 'Frederick',
    county: 'Frederick',
    state: 'MD',
    zipCode: '21701',
    phone: '301-555-0102',
    website: 'https://brewerytwo.com',
    socialLinks: {},
    coordinates: { lat: 39.4143, lng: -77.4105 },
    description: 'Frederick premium Brewpub with kitchen.',
    image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
    hours: [{ day: 'Tuesday', hours: '12 PM - 10 PM' }],
    structuredHours: [],
    beerStyles: ['Pilsner', 'Sour'],
    amenities: ['Outdoor Seating'],
    featured: false,
    lastVerified: '2026-07-28',
    verificationSource: 'Community Submit',
    verificationStatus: 'Community Submitted',
  },
];

describe('BreweriesDirectoryContent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders directory with breweries lists', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    expect(screen.getByText('Brewery One')).toBeInTheDocument();
    expect(screen.getByText('Brewery Two')).toBeInTheDocument();
    expect(screen.getByText(/Showing/i)).toBeInTheDocument();
  });

  it('filters breweries based on search input', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    const searchInput = screen.getByPlaceholderText('Search by name, style, city...');
    fireEvent.change(searchInput, { target: { value: 'Frederick' } });

    expect(screen.queryByText('Brewery One')).not.toBeInTheDocument();
    expect(screen.getByText('Brewery Two')).toBeInTheDocument();
    expect(screen.getByText(/Showing/i)).toBeInTheDocument();
  });

  it('filters breweries based on region selection', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    const regionSelect = screen.getByDisplayValue('All Regions');
    fireEvent.change(regionSelect, { target: { value: 'Western' } });

    expect(screen.queryByText('Brewery One')).not.toBeInTheDocument();
    expect(screen.getByText('Brewery Two')).toBeInTheDocument();
    expect(mockPush).toHaveBeenCalledWith('/breweries?region=Western');
  });

  it('filters breweries based on county selection', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    fireEvent.click(screen.getByRole('button', { name: 'Frederick 1 — filter by county' }));

    expect(screen.queryByText('Brewery One')).not.toBeInTheDocument();
    expect(screen.getByText('Brewery Two')).toBeInTheDocument();
    expect(mockPush).toHaveBeenCalledWith('/breweries?county=Frederick', { scroll: false });
  });

  it('keeps the other filters when a county chip is selected', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    fireEvent.change(screen.getByDisplayValue('All Regions'), { target: { value: 'Western' } });
    fireEvent.click(screen.getByRole('button', { name: 'Frederick 1 — filter by county' }));

    expect(mockPush).toHaveBeenLastCalledWith('/breweries?region=Western&county=Frederick', {
      scroll: false,
    });
    expect(screen.getByText('Brewery Two')).toBeInTheDocument();
  });

  it('filters breweries based on brewery type selection', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    const typeSelect = screen.getByDisplayValue('All Brewery Types');
    fireEvent.change(typeSelect, { target: { value: 'Brewpub' } });

    expect(screen.queryByText('Brewery One')).not.toBeInTheDocument();
    expect(screen.getByText('Brewery Two')).toBeInTheDocument();
    expect(mockPush).toHaveBeenCalledWith('/breweries?type=Brewpub');
  });

  it('filters breweries based on operational status selection', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    const statusSelect = screen.getByDisplayValue('All Operational Statuses');
    fireEvent.change(statusSelect, { target: { value: 'open' } });

    expect(screen.getByText('Brewery One')).toBeInTheDocument();
    expect(screen.queryByText('Brewery Two')).not.toBeInTheDocument();
    expect(mockPush).toHaveBeenCalledWith('/breweries?status=open');
  });

  it('filters breweries using consolidated visitor need chips', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    const dogFriendlyChip = screen.getByRole('button', { name: 'Dog Friendly' });
    fireEvent.click(dogFriendlyChip);

    expect(screen.getByText('Brewery One')).toBeInTheDocument();
    expect(screen.queryByText('Brewery Two')).not.toBeInTheDocument();
    expect(mockPush).toHaveBeenCalledWith('/breweries?needs=dog-friendly');
    expect(dogFriendlyChip).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows the seven consolidated visitor needs instead of a raw amenity list', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    expect(screen.getByRole('group', { name: 'Brewery needs' })).toBeInTheDocument();
    ['Food', 'Outdoor Seating', 'Dog Friendly', 'Family Friendly', 'Live Music & Events', 'Tours & Tastings', 'Beer To-Go'].forEach((label) => {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    });
    expect(screen.queryByDisplayValue('All Amenities')).not.toBeInTheDocument();
  });

  it('displays empty state and resets filters when reset button clicked', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    const searchInput = screen.getByPlaceholderText('Search by name, style, city...');
    fireEvent.change(searchInput, { target: { value: 'Nonexistent Brewery' } });

    expect(screen.queryByText('Brewery One')).not.toBeInTheDocument();
    expect(screen.queryByText('Brewery Two')).not.toBeInTheDocument();
    expect(screen.getByText('No Breweries Found')).toBeInTheDocument();

    const resetButton = screen.getAllByRole('button', { name: 'Reset All Filters' })[0];
    fireEvent.click(resetButton);

    expect(mockPush).toHaveBeenCalledWith('/breweries');
  });

  it('changes sorting option and updates URL', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    const sortSelect = screen.getByDisplayValue('Sort: Name (A to Z)');
    fireEvent.change(sortSelect, { target: { value: 'county-asc' } });

    expect(mockPush).toHaveBeenCalledWith('/breweries?sort=county-asc');
  });

  it('filters breweries using multi-criteria filter combinations simultaneously', () => {
    render(<BreweriesDirectoryContainer breweries={mockBreweries} />);

    // Apply Region = Central
    const regionSelect = screen.getByDisplayValue('All Regions');
    fireEvent.change(regionSelect, { target: { value: 'Central' } });

    // Apply Visitor Need = Dog Friendly
    fireEvent.click(screen.getByRole('button', { name: 'Dog Friendly' }));

    // Apply Search text = Baltimore
    const searchInput = screen.getByPlaceholderText('Search by name, style, city...');
    fireEvent.change(searchInput, { target: { value: 'Baltimore' } });

    expect(screen.getByText('Brewery One')).toBeInTheDocument();
    expect(screen.queryByText('Brewery Two')).not.toBeInTheDocument();

    // Now change type to Brewpub (which conflicts with Brewery One which is Microbrewery)
    const typeSelect = screen.getByDisplayValue('All Brewery Types');
    fireEvent.change(typeSelect, { target: { value: 'Brewpub' } });

    // Expect 0 results state
    expect(screen.queryByText('Brewery One')).not.toBeInTheDocument();
    expect(screen.queryByText('Brewery Two')).not.toBeInTheDocument();
    expect(screen.getByText('No Breweries Found')).toBeInTheDocument();
  });
});

function makeBreweries(count: number): Brewery[] {
  return Array.from({ length: count }, (_, index) => ({
    ...mockBreweries[0],
    id: `brewery-${index + 1}`,
    slug: `brewery-${index + 1}`,
    name: `Brewery ${String(index + 1).padStart(2, '0')}`,
  }));
}

describe('BreweriesDirectoryContent pagination', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders at most one page of cards', () => {
    render(<BreweriesDirectoryContainer breweries={makeBreweries(30)} />);

    expect(screen.getAllByRole('link', { name: /View Taproom details/ })).toHaveLength(24);
    expect(screen.getByRole('navigation', { name: 'Brewery directory pagination' })).toBeInTheDocument();
    expect(screen.queryByText('Brewery 25')).not.toBeInTheDocument();
  });

  it('does not render pagination when everything fits on one page', () => {
    render(<BreweriesDirectoryContainer breweries={makeBreweries(5)} />);

    expect(screen.queryByRole('navigation', { name: 'Brewery directory pagination' })).not.toBeInTheDocument();
  });

  it('links a result card title and thumbnail to the brewery page', () => {
    const { container } = render(<BreweriesDirectoryContainer breweries={makeBreweries(2)} />);

    expect(screen.getByRole('link', { name: 'Brewery 01' })).toHaveAttribute(
      'href',
      '/breweries/brewery-1'
    );

    const thumbnailLinks = container.querySelectorAll('a[aria-hidden="true"][href="/breweries/brewery-1"]');
    expect(thumbnailLinks).toHaveLength(1);
  });

  it('shows the next page of results and records the page in the URL', () => {
    render(<BreweriesDirectoryContainer breweries={makeBreweries(30)} />);

    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));

    expect(mockPush).toHaveBeenCalledWith('/breweries?page=2');
    expect(screen.getByText('Brewery 25')).toBeInTheDocument();
    expect(screen.queryByText('Brewery 01')).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /View Taproom details/ })).toHaveLength(6);
  });

  it('returns to the first page when a filter changes', () => {
    render(<BreweriesDirectoryContainer breweries={makeBreweries(30)} />);

    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
    fireEvent.change(screen.getByDisplayValue('All Regions'), { target: { value: 'Central' } });

    expect(mockPush).toHaveBeenLastCalledWith('/breweries?region=Central');
    expect(screen.getByText('Brewery 01')).toBeInTheDocument();
  });
});

