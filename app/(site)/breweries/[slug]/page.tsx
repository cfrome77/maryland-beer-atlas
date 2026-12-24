import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SafeImage } from "@/components/ui/safe-image";
import { PageContainer } from "@/components/layout/page-container";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Globe,
  Clock,
  Beer as BeerIcon,
  Calendar,
  ShieldCheck,
  AlertTriangle,
  Users,
  Info,
  Sparkles,
  Phone,
  Compass,
  Utensils,
  Lightbulb,
  Bookmark,
  ChevronRight,
  Tag,
} from "lucide-react";
import { contentService } from "@/lib/services/content.service";
import { safeValidateBrewery } from "@/lib/validations/schemas";
import {
  DEFAULT_OG_IMAGE,
  formatSanityOgImageUrl,
  isSupportedOgImage,
} from "@/lib/utils/og-image";
import { SITE_URL } from "@/lib/seo/brand";

export const revalidate = 60;

export async function generateStaticParams() {
  const breweries = await contentService.breweries.getAll();
  return breweries.map((brewery) => ({
    slug: brewery.slug,
  }));
}
import {
  getDataFreshnessInfo,
  getHoursFreshnessInfo,
  getVerificationScopeInfo,
  type FieldVerificationState,
} from "@/lib/utils/freshness";
import { isBreweryOpenNow } from "@/lib/utils/hours";
import { formatCountyLabel } from '@/lib/utils/county';
import { BreweryStatusBadge } from "@/components/ui/brewery-status-badge";
import { BreweryDirectionsAction } from "@/components/ui/brewery-directions-action";
import { AddToTripButton } from "@/components/trip/add-to-trip-button";
import { toTripWaypoint } from "@/lib/trip/trip";
import { getAmenityGroups, getUngroupedAmenities } from "@/lib/constants/amenity-groups";
import { AMENITY_GROUP_ICONS } from "@/components/ui/amenity-icons";
import BreweryDetailMap from "@/components/ui/brewery-detail-map";
import { SuggestEditModal } from "@/components/ui/suggest-edit-modal";
import { slugifyCounty } from "@/lib/utils/county";

interface BreweryDetailPageProps {
  params: Promise<{ slug: string }>;
}

function FieldVerificationRow({
  label,
  state,
}: {
  label: string;
  state: FieldVerificationState;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-1 border-b border-zinc-100 dark:border-zinc-850 last:border-0">
      <span className="flex items-center gap-1.5">
        {state.verified ? (
          <ShieldCheck
            className="w-3.5 h-3.5 shrink-0 text-emerald-500"
            aria-hidden="true"
          />
        ) : (
          <AlertTriangle
            className="w-3.5 h-3.5 shrink-0 text-zinc-400"
            aria-hidden="true"
          />
        )}
        <span className="text-zinc-600 dark:text-zinc-400">{label}</span>
      </span>
      <span
        className={`font-semibold ${
          state.verified
            ? "text-emerald-700 dark:text-emerald-300"
            : "text-zinc-600 dark:text-zinc-400"
        }`}
      >
        {state.verified
          ? state.checkedAt
            ? `Verified ${state.checkedAt}`
            : "Verified"
          : "Not verified"}
      </span>
    </div>
  );
}

export async function generateMetadata({
  params,
}: BreweryDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const rawBrewery = await contentService.breweries.getBySlug(slug);

  if (!rawBrewery) {
    return {
      title: "Brewery Not Found | Maryland Beer Atlas",
    };
  }

  const validationResult = safeValidateBrewery(rawBrewery);
  if (!validationResult.success) {
    return {
      title: "Brewery Not Found | Maryland Beer Atlas",
    };
  }
  const brewery = validationResult.data;

  const isDogFriendly = brewery.amenities?.some((a) =>
    a.toLowerCase().includes("dog friendly"),
  );
  const dogFriendlyText = isDogFriendly ? "Dog-friendly taproom. " : "";
  const stylesText = brewery.beerStyles?.length
    ? `Specialty styles: ${brewery.beerStyles.join(", ")}. `
    : "";

  const hasBreweryImage = isSupportedOgImage(brewery.image);
  const ogImageUrl = hasBreweryImage
    ? formatSanityOgImageUrl(brewery.image)
    : null;

  return {
    title: `${brewery.name} | ${brewery.city}, MD Craft Brewery Details`,
    description: `Visit ${brewery.name} in ${brewery.city}, MD (${formatCountyLabel(brewery.county)}). ${dogFriendlyText}${stylesText}View hours, amenities, interactive map, and editorial guide.`,
    alternates: {
      canonical: `/breweries/${slug}`,
    },
    openGraph: {
      title: `${brewery.name} | ${brewery.city}, MD Brewery`,
      description: brewery.description,
      type: "website",
      siteName: "Maryland Beer Atlas",
      url: `${SITE_URL}/breweries/${slug}`,
      ...(ogImageUrl
        ? {
            images: [
              {
                url: ogImageUrl,
                width: 1200,
                height: 630,
                alt: brewery.name,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${brewery.name} | ${brewery.city}, MD Brewery`,
      description: brewery.description,
      ...(ogImageUrl ? { images: [ogImageUrl] } : {}),
    },
  };
}

export default async function BreweryDetailPage({
  params,
}: BreweryDetailPageProps) {
  const { slug } = await params;
  const rawBrewery = await contentService.breweries.getBySlug(slug);

  if (!rawBrewery) {
    notFound();
  }

  const validationResult = safeValidateBrewery(rawBrewery);
  if (!validationResult.success) {
    console.error(
      `[BreweryDetailPage] Invalid brewery data for slug "${slug}":`,
      validationResult.formattedError
    );
    notFound();
  }
  const brewery = validationResult.data;

  const openStatus = isBreweryOpenNow(brewery);
  const freshness = getDataFreshnessInfo(brewery);
  const hoursFreshness = getHoursFreshnessInfo(brewery);
  const verificationScope = getVerificationScopeInfo(brewery);
  const hasStructuredHours = Boolean(brewery.structuredHours?.length);
  const showHoursTable = openStatus.category === "open" && hoursFreshness.isFresh;
  const showStatusNotice =
    openStatus.category === "permanently_closed" ||
    openStatus.category === "temporarily_closed";
  const includeOpeningHoursSpecification =
    showHoursTable && Boolean(brewery.hours?.length);
  const countySlug = slugifyCounty(brewery.county);

  // Social links filter
  const socialSameAs: string[] = [];
  if (brewery.socialLinks?.facebook)
    socialSameAs.push(brewery.socialLinks.facebook);
  if (brewery.socialLinks?.instagram)
    socialSameAs.push(brewery.socialLinks.instagram);
  if (brewery.socialLinks?.twitter)
    socialSameAs.push(brewery.socialLinks.twitter);

  const socialImageUrl = isSupportedOgImage(brewery.image)
    ? formatSanityOgImageUrl(brewery.image)
    : DEFAULT_OG_IMAGE;

  // Schema.org JSON-LD
  const brewerySchema = {
    "@context": "https://schema.org",
    "@type": ["Brewery", "LocalBusiness"],
    name: brewery.name,
    description: brewery.description,
    image: socialImageUrl,
    telephone: brewery.phone || undefined,
    url: brewery.website || undefined,
    sameAs: socialSameAs.length > 0 ? socialSameAs : undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: brewery.address,
      addressLocality: brewery.city,
      addressRegion: brewery.state || "MD",
      postalCode: brewery.zipCode,
      addressCountry: "US",
    },
    geo: brewery.coordinates
      ? {
          "@type": "GeoCoordinates",
          latitude: brewery.coordinates.lat,
          longitude: brewery.coordinates.lng,
        }
      : undefined,
    openingHoursSpecification: includeOpeningHoursSpecification
      ? brewery.hours.map((item) => {
          const parts = item.hours.split(" - ");
          return {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: item.day,
            opens: parts[0] || "",
            closes: parts[1] || "",
          };
        })
      : undefined,
    servesCuisine: "Craft Beer",
    amenityFeature: brewery.amenities
      ? brewery.amenities.map((a) => ({
          "@type": "LocationFeatureSpecification",
          name: a,
          value: true,
        }))
      : [],
  };

  return (
    <article className="bg-zinc-50 dark:bg-zinc-900 min-h-screen text-zinc-900 dark:text-zinc-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(brewerySchema) }}
      />
      <PageContainer size="article" className="space-y-6">
        {/* Navigation / Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center justify-between"
        >
          <Link
            href="/breweries"
            className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 dark:text-zinc-400 hover:text-amber-500 dark:hover:text-amber-400 transition-colors py-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Brewery Directory
          </Link>

          <div className="hidden sm:flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <Link href="/breweries" className="hover:underline">
              Breweries
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link
              href={`/breweries/county/${countySlug}`}
              className="hover:underline"
            >
              {formatCountyLabel(brewery.county)}
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate max-w-[180px]">
              {brewery.name}
            </span>
          </div>
        </nav>

        {/* Hero Card Area */}
        <header className="bg-white dark:bg-zinc-950 rounded-3xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-md">
          <div className="relative w-full bg-zinc-900 flex flex-col items-center justify-between p-6 md:p-8 gap-12 text-center">
            <SafeImage
              src={brewery.image}
              alt={brewery.imageAlt ?? brewery.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 1024px"
              className="object-cover"
              showIconFallbackOnFailure
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/60 to-transparent" />

            {/* Top Group: Chips & Name */}
            <div className="relative z-10 flex flex-col items-center gap-3 w-full">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500 text-zinc-950 shadow-sm shrink-0">
                  {brewery.type}
                </span>
                <div className="shrink-0">
                  <BreweryStatusBadge
                    brewery={brewery}
                    size="md"
                    showDetail={false}
                  />
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-white backdrop-blur-md border border-white/20 shrink-0">
                  {brewery.region} Region
                </span>
                <Link
                  href={`/breweries/county/${countySlug}`}
                  className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/25 text-emerald-300 hover:bg-emerald-500/40 backdrop-blur-md border border-emerald-500/30 transition-colors shrink-0"
                >
                  {formatCountyLabel(brewery.county)}
                </Link>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight drop-shadow-md">
                {brewery.name}
              </h1>
            </div>

            {/* Bottom Group: Address & Action Buttons */}
            <div className="relative z-10 flex flex-col items-center justify-center gap-4 pt-8 w-full">
              <div className="flex items-center justify-center gap-2 text-zinc-300 text-xs sm:text-sm font-medium">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {brewery.address}, {brewery.city}, MD {brewery.zipCode}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
                <BreweryDirectionsAction
                  brewery={brewery}
                  variant="primary"
                  size="lg"
                  preferredApp="both"
                />

                {brewery.website && (
                  <a
                    href={brewery.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 text-white font-bold text-sm border border-zinc-700/60 transition-all backdrop-blur-md flex items-center gap-1.5 active:scale-95"
                  >
                    <Globe className="w-4 h-4 text-amber-400" />
                    Website
                  </a>
                )}

                {brewery.phone && (
                  <a
                    href={`tel:${brewery.phone.replace(/\D/g, "")}`}
                    className="px-4 py-2.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 text-white font-semibold text-sm border border-zinc-700/60 transition-all backdrop-blur-md flex items-center gap-1.5 active:scale-95"
                  >
                    <Phone className="w-4 h-4 text-amber-400" />
                    <span className="hidden sm:inline">{brewery.phone}</span>
                    <span className="sm:hidden">Call</span>
                  </a>
                )}

                <AddToTripButton
                  waypoint={toTripWaypoint(brewery)}
                  label="Add to Trail"
                  selectedLabel="In Trail"
                  className="min-h-[42px] px-4 text-sm"
                />
              </div>
            </div>
          </div>
        </header>

        {brewery.imageCredit && (
          <p className="px-2 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
            {brewery.imageIsRepresentative ? "Representative photo" : "Photo"}:{" "}
            {brewery.imageCredit}
            {brewery.imageLicense && brewery.imageLicenseUrl ? (
              <>
                {" · "}
                <a
                  href={brewery.imageLicenseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-dotted hover:text-amber-800 dark:hover:text-amber-400"
                >
                  {brewery.imageLicense}
                </a>
              </>
            ) : null}
            {brewery.imageSourceUrl ? (
              <>
                {" · "}
                <a
                  href={brewery.imageSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-dotted hover:text-amber-800 dark:hover:text-amber-400"
                >
                  Source
                </a>
              </>
            ) : null}
            {brewery.imageIsRepresentative
              ? " · Licensed stock image, not a photo of this brewery."
              : null}
          </p>
        )}

        {/* Main Content Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Column */}
          <div className="lg:col-span-8 space-y-8">
            {/* Operating Notice Banner */}
            {openStatus.category !== "open" && (
              <div
                className={`p-5 rounded-2xl border space-y-2 ${
                  openStatus.category === "permanently_closed"
                    ? "bg-rose-500/10 border-rose-500/25 text-rose-900 dark:text-rose-300"
                    : openStatus.category === "temporarily_closed"
                      ? "bg-amber-500/10 border-amber-500/25 text-amber-900 dark:text-amber-300"
                      : "bg-zinc-500/10 border-zinc-500/25 text-zinc-800 dark:text-zinc-300"
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>Operating Notice</span>
                </div>
                <p className="text-sm leading-relaxed">
                  {openStatus.category === "hours_unavailable"
                    ? "Structured operating hours for this location are currently unverified. Re-verification directly with official brewery channels is recommended before visiting."
                    : brewery.statusNotes || openStatus.reason}
                </p>
                {brewery.statusUpdatedAt && (
                  <span className="block text-[10px] text-zinc-500">
                    Notice last updated: {brewery.statusUpdatedAt}
                  </span>
                )}
              </div>
            )}

            {/* About / Editorial Storytelling Section */}
            <section className="p-6 md:p-8 rounded-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 dark:border-zinc-850 pb-4">
                <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
                  About the Brewery
                </h2>
                <div className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>
                    Last Verified: {brewery.lastVerified || "Unverified"}
                  </span>
                </div>
              </div>

              {brewery.description ? (
                <p className="text-zinc-700 dark:text-zinc-300 text-base leading-relaxed">
                  {brewery.description}
                </p>
              ) : (
                <p className="text-zinc-500 dark:text-zinc-400 text-sm italic">
                  Editorial narrative description for {brewery.name} is
                  currently being updated by our editors.
                </p>
              )}

              {/* Editor Notes & Curated Badges if available */}
              {brewery.curatedContent && (
                <div className="mt-4 p-4 rounded-2xl bg-amber-500/5 dark:bg-amber-950/20 border border-amber-500/20 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                    <Bookmark className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Editor&apos;s Notes</span>
                  </div>
                  {brewery.curatedContent.editorNotes && (
                    <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed italic">
                      &ldquo;{brewery.curatedContent.editorNotes}&rdquo;
                    </p>
                  )}
                  {brewery.curatedContent.curatedTags &&
                    brewery.curatedContent.curatedTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {brewery.curatedContent.curatedTags.map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-900 dark:text-amber-300 border border-amber-500/25"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                </div>
              )}
            </section>

            <details className="space-y-4">
              <summary className="cursor-pointer rounded-2xl border border-zinc-200 bg-white px-5 py-4 text-sm font-extrabold text-zinc-900 shadow-sm transition-colors hover:border-amber-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:hover:border-amber-500/50">
                More about {brewery.name}
              </summary>
              <div className="space-y-8 pt-4">
            {/* Useful Highlights & Atmosphere Section */}
            {((brewery.highlights && brewery.highlights.length > 0) ||
              (brewery.atmosphere && brewery.atmosphere.length > 0)) && (
              <section className="p-6 md:p-8 rounded-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-6 shadow-sm">
                <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  Useful Highlights &amp; Atmosphere
                </h2>

                {brewery.highlights && brewery.highlights.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-extrabold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Key Highlights
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {brewery.highlights.map((highlight, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 flex items-start gap-2.5"
                        >
                          <span className="p-1.5 rounded-xl bg-amber-500/10 text-amber-500 shrink-0">
                            <Sparkles className="w-4 h-4" />
                          </span>
                          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 leading-snug">
                            {highlight}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {brewery.atmosphere && brewery.atmosphere.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-850">
                    <h3 className="text-xs font-extrabold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-amber-500" />
                      Atmosphere &amp; Ambiance Tags
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {brewery.atmosphere.map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Staff Recommendations / Editorial Picks Section */}
            {brewery.editorialRecommendations &&
              brewery.editorialRecommendations.length > 0 && (
                <section className="p-6 md:p-8 rounded-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-6 shadow-sm">
                  <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
                    <Compass className="w-5 h-5 text-amber-500" />
                    Editorial Recommendations &amp; Staff Picks
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {brewery.editorialRecommendations.map((rec, idx) => {
                      const isBeer = rec.category === "beer";
                      const isFood = rec.category === "food";
                      const isTiming = rec.category === "timing";

                      return (
                        <div
                          key={idx}
                          className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`p-1.5 rounded-lg shrink-0 ${
                                isBeer
                                  ? "bg-amber-500/15 text-amber-800 dark:text-amber-400"
                                  : isFood
                                    ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                                    : isTiming
                                      ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
                                      : "bg-purple-500/15 text-purple-600 dark:text-purple-400"
                              }`}
                            >
                              {isBeer && <BeerIcon className="w-4 h-4" />}
                              {isFood && <Utensils className="w-4 h-4" />}
                              {isTiming && <Clock className="w-4 h-4" />}
                              {!isBeer && !isFood && !isTiming && (
                                <Lightbulb className="w-4 h-4" />
                              )}
                            </span>
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                              {rec.category === "beer"
                                ? "Must-Try Draft"
                                : rec.category === "food"
                                  ? "Food & Bite"
                                  : rec.category === "timing"
                                    ? "Best Time to Visit"
                                    : "Local Tip"}
                            </span>
                          </div>
                          <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                            {rec.title}
                          </h3>
                          {rec.notes && (
                            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                              {rec.notes}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

            {/* Live Tap List CTA */}
            <section className="p-6 rounded-3xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-zinc-900/10 dark:from-amber-500/10 dark:to-zinc-950 border border-amber-500/20 space-y-4 shadow-sm">
              <div className="flex flex-col md:flex-row items-start gap-4">
                <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-800 dark:text-amber-400 shrink-0">
                  <BeerIcon className="w-6 h-6 fill-current" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-extrabold text-zinc-950 dark:text-zinc-50">
                    Looking for what&apos;s on tap today?
                  </h2>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Tap lists rotate rapidly. Check {brewery.name}&apos;s
                    official channels for up-to-the-minute draft, bottle, and
                    can releases!
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1 pl-0 md:pl-16">
                {brewery.website && (
                  <a
                    href={brewery.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-zinc-950 text-sm font-bold transition-colors shadow-sm"
                  >
                    <Globe className="w-4 h-4" />
                    Visit Official Website
                  </a>
                )}
                {brewery.socialLinks?.facebook && (
                  <a
                    href={brewery.socialLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-750 text-zinc-800 dark:text-zinc-200 text-sm font-semibold border border-zinc-200 dark:border-zinc-700 transition-colors"
                  >
                    Facebook
                  </a>
                )}
                {brewery.socialLinks?.instagram && (
                  <a
                    href={brewery.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-750 text-zinc-800 dark:text-zinc-200 text-sm font-semibold border border-zinc-200 dark:border-zinc-700 transition-colors"
                  >
                    Instagram
                  </a>
                )}
                {brewery.socialLinks?.twitter && (
                  <a
                    href={brewery.socialLinks.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-750 text-zinc-800 dark:text-zinc-200 text-sm font-semibold border border-zinc-200 dark:border-zinc-700 transition-colors"
                  >
                    X
                  </a>
                )}
              </div>
            </section>

              </div>
            </details>

            {/* Specialty Beer Styles & Amenities */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Beer Styles */}
              <div className="p-6 rounded-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
                <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                  Specialty Beer Styles
                </h2>
                {brewery.beerStyles && brewery.beerStyles.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {brewery.beerStyles.map((style, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1.5 rounded-xl text-xs bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-400 font-bold"
                      >
                        {style}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 italic">
                    No specific specialty styles recorded.
                  </p>
                )}
              </div>

              {/* Taproom Amenities */}
              <div className="p-6 rounded-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
                <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                  Taproom Amenities
                </h2>
                {brewery.amenities && brewery.amenities.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {getAmenityGroups(brewery.amenities).map((group) => {
                        const Icon = AMENITY_GROUP_ICONS[group.id as keyof typeof AMENITY_GROUP_ICONS];
                        return (
                          <span
                            key={group.id}
                            title={group.description}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-400 font-bold"
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            {group.label}
                          </span>
                        );
                      })}
                    </div>
                    {getUngroupedAmenities(brewery.amenities).length > 0 && (
                      <details className="pt-2">
                        <summary className="cursor-pointer text-[11px] font-bold text-zinc-500 dark:text-zinc-400 hover:text-amber-800 dark:hover:text-amber-400">
                          All features
                        </summary>
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {getUngroupedAmenities(brewery.amenities).map((amenity) => (
                            <span
                              key={amenity}
                              className="px-2 py-1 rounded-lg text-[11px] bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 font-medium"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 italic">
                    No amenities specified for this location.
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Sidebar Column */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Interactive Map & Location Card */}
            <section className="p-6 rounded-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
              <h2 className="font-extrabold text-base text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-amber-500" />
                Map &amp; Location
              </h2>

              <BreweryDetailMap brewery={brewery} />

              <div className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-400 pt-2 border-t border-zinc-100 dark:border-zinc-850">
                <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-850">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-300">
                    County
                  </span>
                  <Link
                    href={`/breweries/county/${countySlug}`}
                    className="font-bold text-emerald-800 dark:text-emerald-300 hover:underline"
                  >
                    {formatCountyLabel(brewery.county)}
                  </Link>
                </div>

                {brewery.phone && (
                  <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-850">
                    <span className="font-semibold text-zinc-800 dark:text-zinc-300">
                      Phone
                    </span>
                    <a
                      href={`tel:${brewery.phone.replace(/\D/g, "")}`}
                      className="font-bold text-amber-800 dark:text-amber-400 hover:underline"
                    >
                      {brewery.phone}
                    </a>
                  </div>
                )}

                {brewery.website && (
                  <div className="flex justify-between py-1">
                    <span className="font-semibold text-zinc-800 dark:text-zinc-300">
                      Website
                    </span>
                    <a
                      href={brewery.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-amber-800 dark:text-amber-400 hover:underline truncate max-w-[140px]"
                    >
                      Official Link
                    </a>
                  </div>
                )}
              </div>
            </section>

            {/* Operating Hours Card */}
            <section className="p-6 rounded-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-base text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-500" />
                  Hours of Operation
                </h2>
                <BreweryStatusBadge brewery={brewery} size="sm" />
              </div>

              {showStatusNotice ? (
                <div className="p-4 rounded-2xl bg-zinc-500/10 border border-zinc-500/20 text-xs text-zinc-800 dark:text-zinc-300 space-y-2">
                  <p className="font-bold">
                    Operating status: {brewery.status}
                  </p>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                    {brewery.statusNotes || openStatus.reason}
                  </p>
                </div>
              ) : showHoursTable ? (
                <div className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                  {(brewery.structuredHours ?? []).map((item, idx) => {
                    const formatTime = (t: string) => {
                      const [h, m] = t.split(":");
                      const hour = parseInt(h, 10);
                      const ampm = hour >= 12 ? "PM" : "AM";
                      const formattedHour = hour % 12 || 12;
                      return `${formattedHour}:${m} ${ampm}`;
                    };

                    return (
                      <div
                        key={idx}
                        className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-850 last:border-0"
                      >
                        <span className="font-semibold text-zinc-800 dark:text-zinc-300">
                          {item.day}
                        </span>
                        <span className="text-right">
                          {item.isClosed ? (
                            <span className="text-rose-600 dark:text-rose-400 font-bold">
                              Closed
                            </span>
                          ) : item.periods && item.periods.length > 0 ? (
                            item.periods.map((p, pIdx) => (
                              <span
                                key={pIdx}
                                className="block font-medium text-zinc-900 dark:text-zinc-100"
                              >
                                {formatTime(p.opens)} - {formatTime(p.closes)}
                              </span>
                            ))
                          ) : (
                            <span className="text-zinc-500">Open</span>
                          )}
                        </span>
                      </div>
                    );
                  })}

                  {brewery.holidayExceptions &&
                    brewery.holidayExceptions.length > 0 && (
                      <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
                        <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                          Upcoming Holiday Schedule
                        </span>
                        {brewery.holidayExceptions.map((ex, exIdx) => (
                          <div
                            key={exIdx}
                            className="text-xs text-zinc-500 dark:text-zinc-400 flex justify-between py-0.5"
                          >
                            <span>
                              {ex.date} {ex.notes && `(${ex.notes})`}
                            </span>
                            <span className="font-bold text-rose-600 dark:text-rose-400">
                              {ex.isClosed ? "Closed" : "Special Hours"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                  <p className="pt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                    Hours last verified on {hoursFreshness.verifiedAt}. Confirm
                    with the brewery before visiting.
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-300 space-y-2">
                  {hasStructuredHours && (
                    <p className="text-[10px] font-bold uppercase tracking-wider">
                      Hours not recently verified
                    </p>
                  )}
                  <p className="font-bold">
                    {hasStructuredHours
                      ? "Structured hours are recorded but have not been recently verified."
                      : "Structured hours are not recorded for this location."}
                  </p>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                    Please check the brewery&apos;s website or call ahead to
                    verify current hours before visiting.
                  </p>
                </div>
              )}
            </section>

            {/* Data Verification & Freshness Sidebar Card */}
            <section
              className={`p-6 rounded-3xl border space-y-4 shadow-sm ${
                freshness.freshnessCategory === "fresh"
                  ? "bg-emerald-500/5 dark:bg-emerald-950/10 border-emerald-500/20"
                  : freshness.freshnessCategory === "stale"
                    ? "bg-amber-500/5 dark:bg-amber-950/10 border-amber-500/20"
                    : freshness.freshnessCategory === "outdated"
                      ? "bg-rose-500/5 dark:bg-rose-950/10 border-rose-500/20"
                      : "bg-indigo-500/5 dark:bg-indigo-950/10 border-indigo-500/20"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {freshness.freshnessCategory === "fresh" && (
                  <ShieldCheck className="w-5 h-5 text-emerald-800 dark:text-emerald-300 shrink-0" />
                )}
                {(freshness.freshnessCategory === "stale" ||
                  freshness.freshnessCategory === "outdated") && (
                  <AlertTriangle
                    className={`w-5 h-5 shrink-0 ${
                      freshness.freshnessCategory === "outdated"
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-amber-800 dark:text-amber-400"
                    }`}
                  />
                )}
                {freshness.freshnessCategory === "unverified" && (
                  <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                )}
                <h2 className="font-extrabold text-base text-zinc-900 dark:text-zinc-50">
                  Data Verification &amp; Freshness
                </h2>
              </div>

              <div className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-400">
                <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-850">
                  <span className="font-medium text-zinc-800 dark:text-zinc-300">
                    Verification Badge
                  </span>
                  <span
                    className={`inline-flex max-w-[65%] items-center justify-center rounded-full px-2.5 py-0.5 text-center text-[10px] font-bold uppercase leading-tight tracking-wider ${
                      freshness.freshnessCategory === "fresh"
                        ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300"
                        : freshness.freshnessCategory === "stale"
                          ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300"
                          : freshness.freshnessCategory === "outdated"
                            ? "bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300"
                            : "bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300"
                    }`}
                  >
                    {freshness.verificationBadge.label}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-850">
                  <span className="font-medium text-zinc-800 dark:text-zinc-300">
                    Status
                  </span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {brewery.verificationStatus || "Community Submitted"}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-850">
                  <span className="font-medium text-zinc-800 dark:text-zinc-300">
                    Last Verified
                  </span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {brewery.lastVerified || "None Recorded"}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-850">
                  <span className="font-medium text-zinc-800 dark:text-zinc-300">
                    Source
                  </span>
                  <span
                    className="text-zinc-950 dark:text-zinc-200 truncate max-w-[150px] font-medium"
                    title={brewery.verificationSource || "Community submission"}
                  >
                    {brewery.verificationSource || "Community submission"}
                  </span>
                </div>
              </div>

              {/* Freshness summary box */}
              <div className="p-3 rounded-2xl bg-zinc-500/10 border border-zinc-200/50 dark:border-zinc-800/50 text-[11px] leading-relaxed font-medium">
                {freshness.freshnessSummary}
              </div>

              {/* Suggest an Edit / Report Outdated Info CTA */}
              <div className="pt-2">
                <SuggestEditModal
                  breweryId={brewery.id}
                  brewerySlug={brewery.slug}
                  breweryName={brewery.name}
                  initialAmenities={brewery.amenities}
                  variant="outline"
                  size="md"
                  buttonText="Suggest an Edit / Report Info"
                  className="w-full"
                />
              </div>

              {/* Field Verifications */}
              {brewery.verification && (
                <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                  <span className="block text-[10px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Field-Level Verification
                  </span>
                  <div className="space-y-0.5 text-xs">
                    <FieldVerificationRow
                      label="Identity"
                      state={verificationScope.identity}
                    />
                    <FieldVerificationRow
                      label="Address"
                      state={verificationScope.address}
                    />
                    <FieldVerificationRow
                      label="Hours"
                      state={verificationScope.hours}
                    />
                    <FieldVerificationRow
                      label="Amenities"
                      state={verificationScope.amenities}
                    />
                  </div>

                  <p className="text-[10px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {verificationScope.hours.verified
                      ? verificationScope.hours.checkedAt
                        ? `Hours were last checked ${verificationScope.hours.checkedAt}.`
                        : "Hours have been checked, but the check date is not recorded."
                      : "Hours have not been verified. Only the brewery identity and address have been checked."}
                  </p>

                  <div className="text-[10px] text-zinc-600 dark:text-zinc-400 pt-1.5 space-y-1 bg-zinc-500/5 p-2 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 mt-1">
                    <div className="flex justify-between">
                      <span>Confidence Level:</span>
                      <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                        {brewery.verification.general.confidence}
                      </span>
                    </div>
                    {brewery.verification.general.sourceUrl && (
                      <div className="flex justify-between">
                        <span>Verification Link:</span>
                        <a
                          href={brewery.verification.general.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-amber-800 dark:text-amber-400 hover:underline truncate max-w-[120px]"
                        >
                          Official Link
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed pt-1 flex gap-1.5 items-start border-t border-zinc-200 dark:border-zinc-800">
                <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                <span>
                  Verification badges name the fields that were checked. Hours
                  are re-verified separately; confirm them with the brewery
                  before visiting.
                </span>
              </p>
            </section>
          </aside>
        </div>
      </PageContainer>
    </article>
  );
}
