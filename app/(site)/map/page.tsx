import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { PageContainer } from '@/components/layout/page-container';
import { contentService } from '@/lib/services/content.service';
import { InteractiveMapContent } from '@/components/ui/interactive-map-content';
import { SITE_URL } from '@/lib/seo/brand';

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Interactive Maryland Beer Map | Locate MD Craft Breweries",
  description: "Use our interactive map of Maryland to locate and explore craft breweries throughout the state. Filter by region to plan your perfect taproom tour.",
  alternates: {
    canonical: "/map",
  },
  openGraph: {
    title: "Interactive Maryland Beer Map | Locate MD Craft Breweries",
    description: "Map and locate Maryland's craft breweries geographically. Plan routes and filter by region with our interactive map.",
    type: "website",
    url: `${SITE_URL}/map`,
  }
};

export default async function InteractiveMapPage() {
  const breweries = await contentService.breweries.getAll();
  const trails = await contentService.trails.getAll();

  return (
    <div className="bg-zinc-50 dark:bg-zinc-900 min-h-screen">
      <PageContainer size="default">
        {/* Page Title & Header */}
        <div className="text-left mb-8">
          <h1 className="text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
            Interactive Maryland Beer Map
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400 mt-2 text-base max-w-3xl">
            Locate craft breweries across Maryland. Filter by what you need, tap a marker, and add stops to your custom trail.
          </p>
        </div>

        {/* Interactive Map Component Content */}
        <Suspense fallback={<div className="py-12 text-center text-sm font-semibold text-zinc-500">Loading map...</div>}>
          <InteractiveMapContent breweries={breweries} trails={trails} />
        </Suspense>
      </PageContainer>
    </div>
  );
}
