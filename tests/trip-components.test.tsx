import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { AddToTripButton } from '@/components/trip/add-to-trip-button';
import { AddTrailToTripButton } from '@/components/trip/add-trail-to-trip-button';
import { TripDrawer } from '@/components/trip/trip-drawer';
import { openTripDrawer } from '@/lib/trip/drawer';
import { BreweryCard } from '@/components/ui/brewery-card';
import {
  MAX_TRIP_WAYPOINTS,
  TRIP_STORAGE_KEY,
  TripWaypoint,
  buildTripMapsUrl,
  toTripWaypoint,
} from '@/lib/trip/trip';
import { canonicalBreweries } from '@/lib/data/mock-data';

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
      name: 'Add to Trail: Flying Dog Brewery',
    });
    expect(addButton).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(addButton);

    const removeButton = screen.getByRole('button', {
      name: 'In Trail: Flying Dog Brewery',
    });
    expect(removeButton).toHaveAttribute('aria-pressed', 'true');
    expect(removeButton).toHaveTextContent('In Trail');
    expect(readStoredTrip()).toEqual([flyingDog]);

    fireEvent.click(removeButton);

    expect(readStoredTrip()).toEqual([]);
    expect(
      screen.getByRole('button', { name: 'Add to Trail: Flying Dog Brewery' })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('disables adding once the trip reaches the Maps stop limit', () => {
    seedTrip(makeWaypoints(MAX_TRIP_WAYPOINTS));

    render(<AddToTripButton waypoint={flyingDog} />);

    const button = screen.getByRole('button', {
      name: 'Add to Trail: Flying Dog Brewery',
    });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute(
      'title',
      `Your trail already has ${MAX_TRIP_WAYPOINTS} stops`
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

    fireEvent.click(screen.getByRole('button', { name: 'My Trail 2 stops saved — open trail planner' }));

    const panel = screen.getByRole('region', { name: 'Custom trail planner' });
    expect(within(panel).getByText('Flying Dog Brewery')).toBeInTheDocument();
    expect(within(panel).getByText('Monocacy Brewing Company')).toBeInTheDocument();
    expect(within(panel).getByText('2 of 10 stops selected')).toBeInTheDocument();

    const exportLink = within(panel).getByRole('link', {
      name: 'Open 2-stop trail in Google Maps',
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
      screen.queryByRole('button', { name: /open trail planner/ })
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Add to Trail: Flying Dog Brewery' })
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'My Trail 1 stop saved — open trail planner' })
    );

    const panel = screen.getByRole('region', { name: 'Custom trail planner' });
    expect(within(panel).getByText('1 of 10 stops selected')).toBeInTheDocument();

    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Remove Flying Dog Brewery from trail',
      })
    );

    expect(readStoredTrip()).toEqual([]);
    expect(
      within(panel).getByText(/Your trail is empty/)
    ).toBeInTheDocument();
    expect(
      within(panel).queryByRole('link', { name: /Google Maps/ })
    ).not.toBeInTheDocument();
  });

  it('clears the trip and can be collapsed', () => {
    seedTrip([flyingDog]);
    render(<TripDrawer />);

    fireEvent.click(screen.getByRole('button', { name: 'My Trail 1 stop saved — open trail planner' }));
    const panel = screen.getByRole('region', { name: 'Custom trail planner' });

    fireEvent.click(within(panel).getByRole('button', { name: 'Clear trail' }));
    expect(readStoredTrip()).toEqual([]);

    fireEvent.click(
      within(panel).getByRole('button', { name: 'Close trail planner' })
    );
    expect(
      screen.queryByRole('region', { name: 'Custom trail planner' })
    ).not.toBeInTheDocument();
  });


  it('opens from a global event and reorders stops', () => {
    seedTrip([flyingDog, monocacy]);
    render(<TripDrawer />);

    act(() => openTripDrawer());

    const panel = screen.getByRole('region', { name: 'Custom trail planner' });
    fireEvent.click(
      within(panel).getByRole('button', {
        name: 'Move Monocacy Brewing Company earlier in the trail',
      })
    );

    expect(readStoredTrip().map((waypoint) => waypoint.id)).toEqual([
      'monocacy',
      'flying-dog',
    ]);
  });

  it('picks up trip changes written by another tab', () => {
    seedTrip([flyingDog]);
    render(<TripDrawer />);

    fireEvent.click(screen.getByRole('button', { name: 'My Trail 1 stop saved — open trail planner' }));

    act(() => {
      seedTrip([flyingDog, monocacy]);
      window.dispatchEvent(
        new StorageEvent('storage', { key: TRIP_STORAGE_KEY })
      );
    });

    const panel = screen.getByRole('region', { name: 'Custom trail planner' });
    expect(within(panel).getByText('2 of 10 stops selected')).toBeInTheDocument();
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
      name: 'Add all stops: Frederick Taproom Walk',
    });
    expect(addButton).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(addButton);

    expect(readStoredTrip()).toEqual([flyingDog, monocacy]);
    const removeButton = screen.getByRole('button', {
      name: 'All stops added: Frederick Taproom Walk',
    });
    expect(removeButton).toHaveAttribute('aria-pressed', 'true');
    expect(removeButton).toHaveTextContent('All stops added');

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
        name: 'Add all stops: Frederick Taproom Walk',
      })
    );

    expect(readStoredTrip()).toEqual([flyingDog, monocacy]);
  });

  it('is disabled when the trail has no stops', () => {
    render(
      <AddTrailToTripButton trailName="Empty Trail" waypoints={[]} />
    );

    expect(
      screen.getByRole('button', { name: 'Add all stops: Empty Trail' })
    ).toBeDisabled();
  });
});

describe('BreweryCard trip integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('adds a brewery card to the trip', () => {
    const brewery = canonicalBreweries[0];
    render(<BreweryCard brewery={brewery} />);

    fireEvent.click(
      screen.getByRole('button', { name: `Add to Trail: ${brewery.name}` })
    );

    expect(readStoredTrip()).toEqual([toTripWaypoint(brewery)]);
  });
});
