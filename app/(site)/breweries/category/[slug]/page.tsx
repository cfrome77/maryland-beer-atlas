import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Tag } from 'lucide-react';
import { contentService } from '@/lib/services/content.service';
import { PageContainer } from '@/components/layout/page-container';
import { formatSanityOgImageUrl } from '@/lib/utils/og-image';
import { SITE_URL } from '@/lib/seo/brand';
import { BreweryCard } from '@/components/ui/brewery-card';
import { PaginatedGrid } from '@/components/ui/paginated-grid';
import { EmptyState } from '@/components/ui/empty-state';
import { CATEGORY_MAP } from '@/lib/constants/categories';

export { CATEGORY_MAP };

export const revalidate = 60;

export async function generateStaticParams() {
  return Object.keys(CATEGORY_MAP).map((slug) => ({ slug }));
}

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

async function getCategoryData(slug: string) {
  const categoryKey = slug.toLowerCase();
  const category = CATEGORY_MAP[categoryKey];
  if (!category) return null;

  const breweries = await contentService.breweries.getAll();
  const matchedBreweries = breweries.filter(category.filterFn);

  return {
    ...category,
    slug: categoryKey,
    breweries: matchedBreweries,
  };
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCategoryData(slug);

  if (!data) {
    return {
      title: 'Category Not Found | Maryland Beer Atlas',
    };
  }

  const countText = `${data.breweries.length} ${data.breweries.length === 1 ? 'brewery' : 'breweries'}`;
  const firstImage = data.breweries.find((b) => b.image)?.image;
  const ogImageUrl = formatSanityOgImageUrl(firstImage);

  return {
    title: `${data.title} (${data.breweries.length}) | Maryland Beer Atlas`,
    description: `${data.desc} Browse ${countText} with taproom hours, amenities, and directions.`,
    alternates: {
      canonical: `/breweries/category/${slug}`,
    },
    openGraph: {
      title: `${data.title} (${data.breweries.length}) | Maryland Beer Atlas`,
      description: data.desc,
      url: `${SITE_URL}/breweries/category/${slug}`,
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: data.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${data.title} (${data.breweries.length}) | Maryland Beer Atlas`,
      description: data.desc,
      images: [ogImageUrl],
    },
  };
}

export default async function CategoryLandingPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const data = await getCategoryData(slug);

  if (!data) {
    notFound();
  }

  const listSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: data.title,
    description: data.desc,
    numberOfItems: data.breweries.length,
    itemListElement: data.breweries.map((brewery, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Brewery',
        name: brewery.name,
        description: brewery.description,
        image: brewery.image,
        url: `${SITE_URL}/breweries/${brewery.slug}`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: brewery.address,
          addressLocality: brewery.city,
          addressRegion: 'MD',
          postalCode: brewery.zipCode,
        },
      },
    })),
  };

  return (
    <div className="py-12 bg-zinc-50 dark:bg-zinc-900 min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(listSchema) }}
      />
      <PageContainer size="default">
        {/* Back Button */}
        <Link
          href="/breweries"
          className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 dark:text-zinc-400 hover:text-amber-500 transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Directory
        </Link>

        {/* Header Block */}
        <div className="relative p-8 md:p-12 rounded-3xl bg-zinc-900 text-white overflow-hidden shadow-sm mb-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.15),transparent_45%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(34,197,94,0.06),transparent_40%)]" />
          <div className="relative z-10 space-y-4 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                {data.icon || <Tag className="w-3.5 h-3.5" />}
                {data.badge}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-zinc-800 text-zinc-200 border border-zinc-700">
                {data.breweries.length} {data.breweries.length === 1 ? 'Brewery' : 'Breweries'}
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight">
              {data.title}
            </h1>
            <p className="text-zinc-300 text-base md:text-lg leading-relaxed font-normal">
              {data.desc} Explore high-quality craft venues, taprooms, and outdoor spaces across Maryland.
            </p>
          </div>
        </div>

        {/* Brewery List Grid or Empty State */}
        {data.breweries.length > 0 ? (
          <PaginatedGrid
            id="category-brewery-grid"
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
            pageSize={24}
            itemNoun={data.breweries.length === 1 ? 'brewery' : 'breweries'}
            label={`${data.name} breweries pagination`}
            items={data.breweries.map((brewery) => (
              <BreweryCard key={brewery.id} brewery={brewery} />
            ))}
          />
        ) : (
          <EmptyState
            title={`No Breweries Found for "${data.name}"`}
            description="We currently don't have any verified active craft breweries matching this specific category. Explore other categories or view our full brewery directory."
            icon="beer"
          />
        )}
      </PageContainer>
    </div>
  );
}
