import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SafeImage } from '@/components/ui/safe-image';
import { PageContainer } from '@/components/layout/page-container';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  User,
  BookOpen,
  Star,
  MapPin,
  Route,
  Layers,
  Beer as BeerIcon,
} from 'lucide-react';
import { contentService } from '@/lib/services/content.service';
import { safeValidateTravelGuide } from '@/lib/validations/schemas';
import { formatSanityOgImageUrl } from '@/lib/utils/og-image';
import { LOGO_URL, SITE_NAME, SITE_URL } from '@/lib/seo/brand';

export const revalidate = 60;

export async function generateStaticParams() {
  const guides = await contentService.guides.getAll();
  return guides.map((guide) => ({
    slug: guide.slug,
  }));
}
import { BreweryStatusBadge } from '@/components/ui/brewery-status-badge';
import { GuideTypeBadge } from '@/components/ui/guide-type-badge';
import { getNearbyBreweriesForGuide } from '@/lib/utils/geocoding';
import { PaginatedGrid } from '@/components/ui/paginated-grid';
import { BreweryDirectionsAction } from '@/components/ui/brewery-directions-action';
import { AddToTripButton } from '@/components/trip/add-to-trip-button';
import { toTripWaypoint } from '@/lib/trip/trip';
import { formatCountyLabel } from '@/lib/utils/county';

interface GuideDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: GuideDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const rawGuide = await contentService.guides.getBySlug(slug);

  if (!rawGuide) {
    return {
      title: 'Guide Not Found | Maryland Beer Atlas',
    };
  }

  const validationResult = safeValidateTravelGuide(rawGuide);
  if (!validationResult.success) {
    return {
      title: 'Guide Not Found | Maryland Beer Atlas',
    };
  }
  const guide = validationResult.data;

  const title = guide.seo?.metaTitle || `${guide.title} | Maryland Beer Guide`;
  const description = guide.seo?.metaDescription || guide.description;
  const rawOgImage = guide.seo?.ogImage || guide.image;
  const ogImageUrl = formatSanityOgImageUrl(rawOgImage);

  return {
    title,
    description,
    keywords: guide.seo?.keywords || guide.categories || ['Maryland Beer', 'Brewery Guide'],
    robots: guide.seo?.noIndex ? { index: false, follow: false } : undefined,
    alternates: {
      canonical: `/guides/${slug}`,
    },
    openGraph: {
      title,
      description,
      type: 'article',
      url: `${SITE_URL}/guides/${slug}`,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: guide.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function GuideDetailPage({ params }: GuideDetailPageProps) {
  const { slug } = await params;
  const rawGuide = await contentService.guides.getBySlug(slug);

  if (!rawGuide) {
    notFound();
  }

  const validationResult = safeValidateTravelGuide(rawGuide);
  if (!validationResult.success) {
    console.error(`[GuideDetailPage] Invalid guide data for slug "${slug}":`, validationResult.formattedError);
    notFound();
  }
  const guide = validationResult.data;

  // Query nearby craft breweries within 5 miles of guide stops or location
  const allBreweries = await contentService.breweries.getAll();
  const nearbyBreweries = getNearbyBreweriesForGuide(guide, allBreweries, 5.0);

  // Schema.org BlogPosting / Article JSON-LD Schema
  const guideSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: guide.seo?.metaTitle || guide.title,
    description: guide.seo?.metaDescription || guide.description,
    image: [guide.seo?.ogImage || guide.image],
    datePublished: new Date(guide.publishDate).toISOString().split('T')[0] || guide.publishDate,
    author: {
      '@type': 'Person',
      name: guide.author,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: LOGO_URL,
      },
    },
    keywords: (guide.seo?.keywords || guide.categories || []).join(', '),
    about: guide.recommendedStops.map((b) => ({
      '@type': 'Brewery',
      name: b.name,
      address: `${b.address}, ${b.city}, MD ${b.zipCode}`,
    })),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/guides/${slug}`,
    },
  };

  return (
    <div className="bg-zinc-50 dark:bg-zinc-900 min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(guideSchema) }}
      />
      <PageContainer size="article">
        {/* Back Navigation */}
        <Link
          href="/guides"
          className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 dark:text-zinc-400 hover:text-amber-500 transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Travel Guides
        </Link>

        {/* Article Container */}
        <article className="bg-white dark:bg-zinc-950 rounded-3xl border border-zinc-200 dark:border-zinc-850 overflow-hidden shadow-sm mb-10">
          {/* Cover Photo */}
          <div className="relative aspect-[21/9] w-full bg-zinc-100 dark:bg-zinc-900">
            <SafeImage
              src={guide.image}
              alt={guide.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 1024px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/30 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 md:bottom-8 md:left-8 md:right-8 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500 text-zinc-950 shadow-sm inline-block">
                  {guide.region} Region
                </span>
                <GuideTypeBadge type={guide.guideType} />
                {guide.county && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-zinc-900/90 text-zinc-200 border border-zinc-700 backdrop-blur-sm">
                    {formatCountyLabel(guide.county)}
                  </span>
                )}
              </div>
              <h1 className="text-2xl md:text-4xl font-extrabold text-white tracking-tight leading-tight">
                {guide.title}
              </h1>
            </div>
          </div>

          <div className="p-6 md:p-10 space-y-8">
            {/* Meta bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-zinc-500 dark:text-zinc-400 border-b border-zinc-100 dark:border-zinc-850 pb-6">
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                  <User className="w-4 h-4 text-amber-500" />
                  By {guide.author}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5 font-medium">
                  <Calendar className="w-4 h-4 text-amber-500" />
                  Published {guide.publishDate}
                </span>
              </div>

              {/* Category Tags */}
              {Array.isArray(guide.categories) && guide.categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {guide.categories.map((cat, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-full text-xs font-medium bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300">
                      #{cat}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Article Content & Sidebars */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Content Body & Media Gallery */}
              <div className="lg:col-span-8 space-y-8">
                {/* Prose Content */}
                <div
                  className="prose dark:prose-invert max-w-none text-zinc-700 dark:text-zinc-300 text-sm md:text-base leading-relaxed space-y-4"
                  dangerouslySetInnerHTML={{ __html: guide.content }}
                />

                {/* Photo Gallery if provided */}
                {Array.isArray(guide.gallery) && guide.gallery.length > 0 && (
                  <div className="space-y-4 pt-6 border-t border-zinc-100 dark:border-zinc-850">
                    <h3 className="font-bold text-lg text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <Layers className="w-5 h-5 text-amber-500" />
                      Editorial Photo Gallery
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {guide.gallery.map((photo, idx) => (
                        <figure key={idx} className="space-y-1.5">
                          <div className="relative aspect-video rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-900">
                            <SafeImage
                              src={photo.url}
                              alt={photo.alt || `Photo ${idx + 1}`}
                              fill
                              sizes="(max-width: 640px) 100vw, 400px"
                              className="object-cover"
                            />
                          </div>
                          {photo.caption && (
                            <figcaption className="text-xs text-zinc-500 dark:text-zinc-400 font-medium text-center">
                              {photo.caption}
                            </figcaption>
                          )}
                        </figure>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Expert Advice, Recommended Brewery Stops, Related Trails & Guides */}
              <div className="lg:col-span-4 space-y-6">
                {/* Expert Advice / Tips */}
                {Array.isArray(guide.tips) && guide.tips.length > 0 && (
                  <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-4">
                    <h3 className="font-bold text-sm text-amber-800 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Star className="w-4.5 h-4.5 fill-current" />
                      Expert Advice
                    </h3>
                    <ul className="space-y-3 text-xs text-zinc-700 dark:text-zinc-300">
                      {guide.tips.map((tip, idx) => (
                        <li key={idx} className="flex gap-2 items-start leading-relaxed">
                          <span className="shrink-0 text-amber-500 font-bold">&#8226;</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Recommended Brewery Stops */}
                {Array.isArray(guide.recommendedStops) && guide.recommendedStops.length > 0 && (
                  <div className="p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 space-y-4">
                    <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-50 uppercase tracking-wider flex items-center gap-1.5">
                      <BookOpen className="w-4.5 h-4.5 text-amber-500" />
                      Recommended Brewery Stops ({guide.recommendedStops.length})
                    </h3>
                    <div className="space-y-4">
                      {guide.recommendedStops.map((brewery) => (
                        <div
                          key={brewery.id}
                          className="p-3.5 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <Link
                                href={`/breweries/${brewery.slug}`}
                                className="font-bold text-sm text-zinc-900 dark:text-zinc-100 hover:text-amber-500 transition-colors block leading-tight"
                              >
                                {brewery.name}
                              </Link>
                              <div className="flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                                <MapPin className="w-3 h-3 text-amber-500 shrink-0" />
                                <span>{brewery.city}, MD</span>
                              </div>
                            </div>
                            <BreweryStatusBadge brewery={brewery} size="sm" />
                          </div>

                          <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                            {brewery.description}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-850">
                            <AddToTripButton waypoint={toTripWaypoint(brewery)} variant="compact" label="Add to Trail" selectedLabel="In Trail" />
                            <Link
                              href={`/breweries/${brewery.slug}`}
                              className="text-xs font-semibold text-amber-800 dark:text-amber-400 hover:underline inline-flex items-center gap-1"
                            >
                              View Details &rarr;
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Related Beer Trails */}
                {Array.isArray(guide.relatedTrails) && guide.relatedTrails.length > 0 && (
                  <div className="p-6 rounded-2xl bg-blue-500/5 border border-blue-500/20 space-y-4">
                    <h3 className="font-bold text-sm text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Route className="w-4.5 h-4.5" />
                      Associated Beer Trails
                    </h3>
                    <div className="space-y-3">
                      {guide.relatedTrails.map((trail) => (
                        <div key={trail.id} className="p-3 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1">
                          <Link
                            href={`/trails/${trail.slug}`}
                            className="font-bold text-xs text-zinc-900 dark:text-zinc-100 hover:text-blue-500 transition-colors block"
                          >
                            {trail.name}
                          </Link>
                          <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                            <span>{trail.distance}</span>
                            <span>•</span>
                            <span>{trail.duration}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Related Guides */}
                {Array.isArray(guide.relatedGuides) && guide.relatedGuides.length > 0 && (
                  <div className="p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 space-y-4">
                    <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-50 uppercase tracking-wider flex items-center gap-1.5">
                      <BookOpen className="w-4.5 h-4.5 text-amber-500" />
                      Related Guides
                    </h3>
                    <div className="space-y-3">
                      {guide.relatedGuides.map((relGuide) => (
                        <div key={relGuide.slug} className="p-3 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1">
                          <Link
                            href={`/guides/${relGuide.slug}`}
                            className="font-bold text-xs text-zinc-900 dark:text-zinc-100 hover:text-amber-500 transition-colors block leading-tight"
                          >
                            {relGuide.title}
                          </Link>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                            {relGuide.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>
        </article>

        {/* Nearby breweries, laid out full width like the trail pages */}
        {nearbyBreweries.length > 0 && (
          <section
            aria-labelledby="nearby-breweries-heading"
            className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-850 dark:bg-zinc-950 md:p-8"
            data-testid="guide-nearby-breweries-section"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                Extended Route Exploration
              </span>
              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                5-Mile Radius
              </span>
            </div>
            <h2
              id="nearby-breweries-heading"
              className="mt-1 flex items-center gap-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50"
            >
              <BeerIcon className="h-6 w-6 text-amber-500" aria-hidden="true" />
              Nearby Beverage Stops ({nearbyBreweries.length})
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Expand your itinerary with additional craft breweries within 5 miles of this
              guide&apos;s featured stops.
            </p>

            <PaginatedGrid
              as="ul"
              id="nearby-breweries-grid"
              className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2"
              pageSize={6}
              itemNoun="nearby stops"
              label="Nearby beverage stops pagination"
              items={nearbyBreweries.map(({ brewery, distanceMiles }) => (
                <li key={brewery.id}>
                  <article
                    aria-label={`Nearby brewery: ${brewery.name}`}
                    className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 transition-all hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="mb-1 inline-block rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-400">
                            {distanceMiles} miles away
                          </span>
                          <h3 className="text-base font-bold leading-snug text-zinc-900 dark:text-zinc-100">
                            <Link
                              href={`/breweries/${brewery.slug}`}
                              className="transition-colors hover:text-amber-500"
                            >
                              {brewery.name}
                            </Link>
                          </h3>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
                            <span>
                              {brewery.city}, MD ({formatCountyLabel(brewery.county)})
                            </span>
                          </p>
                        </div>
                        <BreweryStatusBadge brewery={brewery} size="sm" />
                      </div>

                      <p className="line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {brewery.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
                      <div className="flex flex-wrap items-center gap-2">
                        <BreweryDirectionsAction
                          brewery={brewery}
                          variant="secondary"
                          size="sm"
                          preferredApp="both"
                          label="Directions"
                        />
                        <AddToTripButton
                          waypoint={toTripWaypoint(brewery)}
                          variant="compact"
                          label="Add"
                          selectedLabel="Added"
                        />
                      </div>
                      <Link
                        href={`/breweries/${brewery.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline dark:text-amber-400"
                      >
                        View details <span aria-hidden="true">&rarr;</span>
                      </Link>
                    </div>
                  </article>
                </li>
              ))}
            />
          </section>
        )}
      </PageContainer>
    </div>
  );
}
