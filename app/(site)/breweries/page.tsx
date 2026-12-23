import React from 'react';
import type { Metadata } from 'next';
import { contentService } from '@/lib/services/content.service';
import { toDirectoryEntries, toDirectoryTrails } from '@/lib/utils/directory-brewery';
import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/ui/page-header';
import { BreweriesDirectoryContainer } from '@/components/ui/breweries-directory-content';
import { SITE_URL } from '@/lib/seo/brand';

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Maryland Brewery Directory | Find Local MD Craft Breweries",
  description: "Browse and filter Maryland craft breweries by region, county, brewery type, and amenities. Search for dog-friendly breweries or find your new favorite taproom.",
  alternates: {
    canonical: "/breweries",
  },
  openGraph: {
    title: "Maryland Brewery Directory | Find Local MD Craft Breweries",
    description: "Complete database of Maryland's craft breweries. Filter by county, region, amenities (like dog friendly), or type to map out your next visit.",
    type: "website",
    url: `${SITE_URL}/breweries`,
  }
};

export default async function BreweriesDirectoryPage() {
  const breweries = toDirectoryEntries(await contentService.breweries.getAll());
  const trails = toDirectoryTrails(await contentService.trails.getAll());

  const breadcrumbs = [
    { label: 'Directory', href: '/breweries' },
  ];

  return (
    <div className="bg-zinc-50 dark:bg-zinc-900 min-h-screen flex flex-col">
      {/* Refactored PageHeader */}
      <PageHeader
        title="Maryland Brewery Directory"
        description="Explore and filter through our comprehensive atlas of local Maryland breweries. Search by style, region, or city to find your next perfect pint."
        breadcrumbs={breadcrumbs}
        badge="Brewery Atlas"
      />

      {/* PageContainer structure */}
      <PageContainer size="default">
        <BreweriesDirectoryContainer breweries={breweries} trails={trails} />
      </PageContainer>
    </div>
  );
}
