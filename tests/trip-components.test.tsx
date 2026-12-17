import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { AddToTripButton } from '@/components/trip/add-to-trip-button';
import { AddTrailToTripButton } from '@/components/trip/add-trail-to-trip-button';
import { TripDrawer } from '@/components/trip/trip-drawer';
import { BreweryCard } from '@/components/ui/brewery-card';
import {
  MAX_TRIP_WAYPOINTS,
  TRIP_STORAGE_KEY,
  TripWaypoint,
  buildTripMapsUrl,
  toTripWaypoint,
} from '@/lib/trip/trip';
import { mockBreweries } from '@/lib/data/mock-data';

const flyingDog: TripWaypoint = {
  id: 'flying-dog',
  slug: 'flying-dog-brewery',
  name: 'Flying Dog Brewery',
  address: '4607 Wedgewood Blvd',
  city: 'Frederick',
  zipCode: '21703',
  coordinates: { lat: 39.3621, lng: -77.4245 },
};

const monocacy: TripWaypoint = {
  id: 'monocacy',
  slug: 'monocacy-brewing-company',
  name: 'Monocacy Brewing Company',
  address: '1 Stadium Dr',
  city: 'Frederick',
  zipCode: '21701',
  coordinates: { lat: 39.4105, lng: -77.4381 },
};

function readStoredTrip(): TripWaypoint[] {
  return JSON.parse(window.localStorage.getItem(TRIP_STORAGE_KEY) ?? '[]');
}

function seedTrip(waypoints: TripWaypoint[]) {
  window.localStorage.setItem(TRIP_STORAGE_KEY, JSON.stringify(waypoints));
}

function makeWaypoints(count: number): TripWaypoint[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `brewery-${index}`,
    slug: `brewery-${index}`,
    name: `Brewery ${index}`,
    city: 'Baltimore',
    coordinates: { lat: 39.29 + index / 1000, lng: -76.61 - index / 1000 },
  }));
}

describe('AddToTripButton', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('toggles a brewery into the persisted trip', () => {
    render(<AddToTripButton waypoint={flyingDog} />);

    const addButton = screen.getByRole('button', {
      name: 'Add Flying Dog Brewery to trip',
    });
    expect(addButton).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(addButton);

    const removeButton = screen.getByRole('button', {
      name: 'Remove Flying Dog Brewery from trip',
    });
    expect(removeButton).toHaveAttribute('aria-pressed', 'true');
    expect(removeButton).toHaveTextContent('In Trip');
    expect(readStoredTrip()).toEqual([flyingDog]);

    fireEvent.click(removeButton);

    expect(readStoredTrip()).toEqual([]);
    expect(
      screen.getByRole('button', { name: 'Add Flying Dog Brewery to trip' })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('disables adding once the trip reaches the Maps stop limit', () => {
    seedTrip(makeWaypoints(MAX_TRIP_WAYPOINTS));

    render(<AddToTripButton waypoint={flyingDog} />);

    const button = screen.getByRole('button', {
      name: 'Add Flying Dog Brewery to trip',
    });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute(
      'title',
      `Your trip already has ${MAX_TRIP_WAYPOINTS} stops`
    );
  });
});

describe('TripDrawer', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders nothing while the trip is empty', () => {
    const { container } = render(<TripDrawer />);
    expect(container).toBeEmptyDOMElement();
  });

  it('lists selected waypoints and exports a multi-stop Google Maps link', () => {
    seedTrip([flyingDog, monocacy]);
    render(<TripDrawer />);

    fireEvent.click(screen.getByRole('button', { name: 'Open trip planner (2 stops)' }));

    const panel = screen.getByRole('region', { name: 'Trip planner' });
    expect(within(panel).getByText('Flying Dog Brewery')).toBeInTheDocument();
    expect(within(panel).getByText('Monocacy Brewing Company')).toBeInTheDocument();
    expect(within(panel).getByText('2 stops selected')).toBeInTheDocument();

    const exportLink = within(panel).getByRole('link', {
      name: 'Open 2-stop trip in Google Maps',
    });
    expect(exportLink).toHaveAttribute('href', buildTripMapsUrl([flyingDog, monocacy]));
    expect(exportLink).toHaveAttribute('target', '_blank');
    expect(exportLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('stays in sync with add buttons and removes stops', () => {
    render(
      <>
        <AddToTripButton waypoint={flyingDog} />
        <TripDrawer />
      </>
    );

    expect(
      screen.queryByRole('button', { name: /Open trip planner/ })
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Add Flying Dog Brewery to trip' })
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Open trip planner (1 stop)' })
    );

    const panel = screen.getByRole('region', { name: 'Trip planner' });
    expect(within(panel).getByText('1 stop selected')).toBeInTheDocument();

    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Remove Flying Dog Brewery from trip',
      })
    );

    expect(readStoredTrip()).toEqual([]);
    expect(
      within(panel).getByText(/Your trip is empty/)
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole('link', { name: /Google Maps/ })
    ).not.toBeInTheDocument();
  });

  it('clears the trip and can be collapsed', () => {
    seedTrip([flyingDog]);
    render(<TripDrawer />);

    fireEvent.click(screen.getByRole('button', { name: 'Open trip planner (1 stop)' }));
    const panel = screen.getByRole('region', { name: 'Trip planner' });

    fireEvent.click(within(panel).getByRole('button', { name: 'Clear trip' }));
    expect(readStoredTrip()).toEqual([]);

    fireEvent.click(
      within(panel).getByRole('button', { name: 'Close trip planner' })
    );
    expect(
      screen.queryByRole('region', { name: 'Trip planner' })
    ).not.toBeInTheDocument();
  });

  it('picks up trip changes written by another tab', () => {
    seedTrip([flyingDog]);
    render(<TripDrawer />);

    fireEvent.click(screen.getByRole('button', { name: 'Open trip planner (1 stop)' }));

    act(() => {
      seedTrip([flyingDog, monocacy]);
      window.dispatchEvent(
        new StorageEvent('storage', { key: TRIP_STORAGE_KEY })
      );
    });

    const panel = screen.getByRole('region', { name: 'Trip planner' });
    expect(within(panel).getByText('2 stops selected')).toBeInTheDocument();
    expect(within(panel).getByText('Monocacy Brewing Company')).toBeInTheDocument();
  });
});

describe('AddTrailToTripButton', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('adds every trail stop and then removes them', () => {
    render(
      <AddTrailToTripButton
        trailName="Frederick Taproom Walk"
        waypoints={[flyingDog, monocacy]}
      />
    );

    const addButton = screen.getByRole('button', {
      name: 'Add Frederick Taproom Walk stops to trip',
    });
    expect(addButton).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(addButton);

    expect(readStoredTrip()).toEqual([flyingDog, monocacy]);
    const removeButton = screen.getByRole('button', {
      name: 'Remove Frederick Taproom Walk stops from trip',
    });
    expect(removeButton).toHaveAttribute('aria-pressed', 'true');
    expect(removeButton).toHaveTextContent('Trail in Trip');

    fireEvent.click(removeButton);
    expect(readStoredTrip()).toEqual([]);
  });

  it('fills in only the stops that are missing', () => {
    seedTrip([flyingDog]);

    render(
      <AddTrailToTripButton
        trailName="Frederick Taproom Walk"
        waypoints={[flyingDog, monocacy]}
      />
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Add Frederick Taproom Walk stops to trip',
      })
    );

    expect(readStoredTrip()).toEqual([flyingDog, monocacy]);
  });

  it('is disabled when the trail has no stops', () => {
    render(
      <AddTrailToTripButton trailName="Empty Trail" waypoints={[]} />
    );

    expect(
      screen.getByRole('button', { name: 'Add Empty Trail stops to trip' })
    ).toBeDisabled();
  });
});

describe('BreweryCard trip integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('adds a brewery card to the trip', () => {
    const brewery = mockBreweries[0];
    render(<BreweryCard brewery={brewery} />);

    fireEvent.click(
      screen.getByRole('button', { name: `Add ${brewery.name} to trip` })
    );

    expect(readStoredTrip()).toEqual([toTripWaypoint(brewery)]);
  });
});
