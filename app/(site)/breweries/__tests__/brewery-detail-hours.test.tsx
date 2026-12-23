import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import BreweryDetailPage from '@/app/(site)/breweries/[slug]/page';
import type { Brewery } from '@/lib/types';

const { mockState } = vi.hoisted(() => ({
  mockState: { brewery: null as Brewery | null },
}));

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('Not Found');
  },
}));

vi.mock('@/lib/services/content.service', () => ({
  contentService: {
    breweries: {
      getBySlug: async (slug: string) =>
        mockState.brewery?.slug === slug ? mockState.brewery : null,
    },
  },
}));

function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function makeBrewery(overrides: Partial<Brewery> = {}): Brewery {
  return {
    id: 'hours-test-brewery',
    slug: 'hours-test-brewery',
    name: 'Hours Test Brewery',
    type: 'Microbrewery',
    region: 'Central',
    status: 'Open',
    address: '123 Main St',
    city: 'Baltimore',
    county: 'Baltimore City',
    state: 'MD',
    zipCode: '21201',
    phone: '410-555-0100',
    website: 'https://example.com',
    socialLinks: {},
    coordinates: { lat: 39.29, lng: -76.61 },
    description: 'A brewery used to test hours presentation.',
    image: 'https://images.unsplash.com/photo-1550345332-09e3ac987658',
    hours: [{ day: 'Monday', hours: '4:00 PM - 9:00 PM' }],
    structuredHours: [
      { day: 'Monday', isClosed: false, periods: [{ opens: '16:00', closes: '21:00' }] },
    ],
    beerStyles: ['IPA'],
    amenities: ['Tasting Room'],
    featured: false,
    lastVerified: isoDaysAgo(10),
    verificationSource: 'Official Website',
    verificationStatus: 'Verified',
    ...overrides,
  };
}

async function renderPage(brewery: Brewery) {
  mockState.brewery = brewery;
  const pageJsx = await BreweryDetailPage({
    params: Promise.resolve({ slug: brewery.slug }),
  });
  const { container } = render(pageJsx);
  const jsonLdScript = container.querySelector('script[type="application/ld+json"]');
  const schema = JSON.parse(jsonLdScript?.textContent || '{}');
  return { container, schema };
}

describe('Brewery detail page hours freshness', () => {
  beforeEach(() => {
    mockState.brewery = null;
  });

  it('shows the hours table, verification line, and JSON-LD for recently verified hours', async () => {
    const verifiedAt = isoDaysAgo(10);
    const { schema } = await renderPage(
      makeBrewery({
        lastVerified: verifiedAt,
        verification: {
          general: {
            verified: true,
            sourceType: 'Official Website',
            checkedAt: verifiedAt,
            confidence: 'High',
          },
          hours: {
            verified: true,
            sourceType: 'Official Website',
            checkedAt: verifiedAt,
            confidence: 'High',
          },
        },
      })
    );

    expect(screen.getByText('Monday')).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`Hours last verified on ${verifiedAt}`))).toBeInTheDocument();
    expect(screen.getByText(/Confirm\s+with the brewery before visiting/)).toBeInTheDocument();
    expect(schema.openingHoursSpecification).toHaveLength(1);
    expect(schema.openingHoursSpecification[0].dayOfWeek).toBe('Monday');
  });

  it('hides stale hours, shows the fallback panel, and suppresses JSON-LD and Open Now', async () => {
    const staleDate = isoDaysAgo(120);
    const { schema } = await renderPage(
      makeBrewery({
        lastVerified: staleDate,
        verification: {
          general: {
            verified: true,
            sourceType: 'Official Website',
            checkedAt: staleDate,
            confidence: 'High',
          },
          hours: {
            verified: true,
            sourceType: 'Official Website',
            checkedAt: staleDate,
            confidence: 'High',
          },
        },
      })
    );

    expect(screen.queryByText('Monday')).not.toBeInTheDocument();
    expect(screen.getByText('Hours not recently verified')).toBeInTheDocument();
    expect(
      screen.getByText(/Structured hours are recorded but have not been recently verified/i)
    ).toBeInTheDocument();
    expect(screen.queryByText('Open Now')).not.toBeInTheDocument();
    expect(screen.getAllByText('Hours Unavailable').length).toBeGreaterThan(0);
    expect(schema).not.toHaveProperty('openingHoursSpecification');
  });

  it('separates identity verification from unverified hours for directory imports', async () => {
    const verifiedAt = isoDaysAgo(10);
    const { schema } = await renderPage(
      makeBrewery({
        lastVerified: verifiedAt,
        verificationSource: 'Maryland Brewers Association current member directory',
        verification: {
          general: {
            verified: true,
            sourceType: 'Other',
            checkedAt: verifiedAt,
            confidence: 'High',
          },
          address: {
            verified: true,
            sourceType: 'Other',
            checkedAt: verifiedAt,
            confidence: 'High',
          },
        },
      })
    );

    expect(screen.getByText('Identity Verified')).toBeInTheDocument();
    expect(screen.queryByText('Hours & Identity Verified')).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Hours have not been verified. Only the brewery identity and address have been checked.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText('Monday')).not.toBeInTheDocument();
    expect(screen.queryByText('Open Now')).not.toBeInTheDocument();
    expect(schema).not.toHaveProperty('openingHoursSpecification');
  });

  it('keeps the existing fallback panel and suppresses JSON-LD when hours are missing', async () => {
    const { schema } = await renderPage(
      makeBrewery({
        lastVerified: isoDaysAgo(10),
        hours: [],
        structuredHours: null,
      })
    );

    expect(
      screen.getByText(/Structured hours are not recorded for this location/i)
    ).toBeInTheDocument();
    expect(screen.queryByText('Hours not recently verified')).not.toBeInTheDocument();
    expect(screen.queryByText('Open Now')).not.toBeInTheDocument();
    expect(schema).not.toHaveProperty('openingHoursSpecification');
  });

  it.each(['Seasonal', 'Relocating', 'Temporarily closed', 'Permanently closed', 'Closed'] as const)(
    'shows the status notice instead of hours for %s records',
    async (status) => {
      const { schema } = await renderPage(
        makeBrewery({
          status,
          lastVerified: isoDaysAgo(10),
          statusNotes: `Current status: ${status}.`,
        })
      );

      expect(screen.queryByText('Monday')).not.toBeInTheDocument();
      expect(screen.queryByText('Open Now')).not.toBeInTheDocument();
      expect(screen.getByText(new RegExp(`Operating status: ${status}`))).toBeInTheDocument();
      expect(screen.getAllByText(`Current status: ${status}.`).length).toBeGreaterThan(0);
      expect(schema).not.toHaveProperty('openingHoursSpecification');
    }
  );
});
