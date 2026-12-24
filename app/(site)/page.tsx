import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ArrowRight,
  Beer,
  BookOpen,
  Compass,
  Dog,
  Map as MapIcon,
  MapPin,
  Music,
  Route,
  Search,
  ShoppingBag,
  Trees,
  Users,
  Utensils,
} from 'lucide-react';
import { SafeImage } from '@/components/ui/safe-image';
import { contentService } from '@/lib/services/content.service';
import { PageContainer } from '@/components/layout/page-container';
import { matchesAmenityGroup } from '@/lib/constants/amenity-groups';
import { LOGO_URL, OG_IMAGE_PATH, SITE_NAME, SITE_URL } from '@/lib/seo/brand';

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Maryland Beer Atlas | Best MD Craft Breweries, Trails & Dog-Friendly Taprooms",
  description: "Discover the best breweries in Maryland. Explore curated Maryland beer trails, search dog-friendly taprooms in Frederick, Baltimore, and beyond, and map your next craft beer adventure.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Maryland Beer Atlas | Discover Maryland Craft Breweries & Trails",
    description: "Your ultimate guide to Maryland's craft beer scene. Find dog-friendly breweries, explore curated trails, and map your next destination.",
    url: SITE_URL,
    siteName: SITE_NAME,
    images: [
      {
        url: OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: "Maryland Craft Beer Brewery",
      }
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Maryland Beer Atlas | Best MD Craft Breweries & Trails",
    description: "Explore local microbreweries, map beer trails, and find dog-friendly taprooms in Maryland.",
    images: [OG_IMAGE_PATH],
  }
};

const REGIONS = ['Capital', 'Central', 'Eastern Shore', 'Southern', 'Western'] as const;

const AMENITY_SHORTCUTS = [
  { slug: 'food', label: 'Food & Food Trucks', description: 'Kitchens, food trucks, and snacks', icon: Utensils, group: 'food' },
  { slug: 'dog-friendly', label: 'Dog Friendly', description: 'Taprooms and patios that welcome dogs', icon: Dog, group: 'dog-friendly' },
  { slug: 'outdoor-seating', label: 'Outdoor Seating', description: 'Beer gardens, patios, and creek-front tables', icon: Trees, group: 'outdoor' },
  { slug: 'family-friendly', label: 'Family Friendly', description: 'Space for kids and groups', icon: Users, group: 'family-friendly' },
  { slug: 'live-music', label: 'Live Music & Events', description: 'Bands, trivia, and weekly events', icon: Music, group: 'live-music' },
  { slug: 'to-go', label: 'Beer To-Go', description: 'Cans, crowlers, and merch', icon: ShoppingBag, group: 'to-go' },
];

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-center backdrop-blur-sm">
      <dt className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</dt>
      <dd className="text-xl font-extrabold text-white">{value}</dd>
    </div>
  );
}

interface ActionCardProps {
  href: string;
  title: string;
  description: string;
  meta: string;
  icon: React.ElementType;
}

function ActionCard({ href, title, description, meta, icon: Icon }: ActionCardProps) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6 transition-all hover:border-amber-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-zinc-850 dark:bg-zinc-950 dark:hover:border-amber-500/50"
    >
      <div className="space-y-3">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-400">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <h3 className="text-lg font-bold text-zinc-900 group-hover:text-amber-800 dark:text-zinc-50 dark:group-hover:text-amber-400">
          {title}
        </h3>
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{description}</p>
      </div>
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-400">
        {meta}
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  );
}

export default async function Home() {
  const allBreweries = await contentService.breweries.getAll();
  const allTrails = await contentService.trails.getAll();
  const allGuides = await contentService.guides.getAll();

  const featuredTrail = allTrails[0];
  const latestGuide = allGuides[0];

  const countyCount = new Set(allBreweries.map((brewery) => brewery.county)).size;

  const regionCounts = REGIONS.map((region) => ({
    region,
    count: allBreweries.filter((brewery) => brewery.region === region).length,
  }));

  const cityCounts = new Map<string, number>();
  for (const brewery of allBreweries) {
    cityCounts.set(brewery.city, (cityCounts.get(brewery.city) ?? 0) + 1);
  }
  const popularCities = Array.from(cityCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8);

  const amenityShortcuts = AMENITY_SHORTCUTS.map((shortcut) => ({
    ...shortcut,
    count: allBreweries.filter((brewery) =>
      matchesAmenityGroup(brewery.amenities, shortcut.group)
    ).length,
  }));

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": SITE_NAME,
    "url": SITE_URL,
    "description": "Your ultimate directory, interactive map, curated beer trails, and expert travel guides for exploring the Maryland craft beer scene.",
    "potentialAction": {
      "@type": "SearchAction",
      "target": `${SITE_URL}/breweries?search={search_term_string}`,
      "query-input": "required name=search_term_string"
    }
  };

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": SITE_NAME,
    "url": SITE_URL,
    "logo": LOGO_URL,
    "sameAs": [
      "https://facebook.com/marylandbeeratlas",
      "https://instagram.com/marylandbeeratlas"
    ]
  };

  return (
    <div className="flex flex-col min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />

      {/* Hero with statewide search */}
      <section className="relative overflow-hidden bg-zinc-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.18),transparent_45%)]" aria-hidden="true" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.10),transparent_42%)]" aria-hidden="true" />

        <div className="container site-container relative z-10 max-w-6xl py-16 md:py-24">
          <div className="mx-auto max-w-3xl space-y-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Beer className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Maryland Craft Beer Guide
            </span>

            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
              Explore Maryland&apos;s{' '}
              <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-amber-600 bg-clip-text text-transparent">
                Craft Beer Scene
              </span>
            </h1>

            <p className="mx-auto max-w-2xl text-lg font-normal leading-relaxed text-zinc-300 md:text-xl">
              Find breweries across Maryland by city, county, region, or map. Every taproom is
              verified, mapped, and paired with curated trails and travel guides so you know what
              to expect before you arrive.
            </p>

            <form
              action="/breweries"
              method="get"
              role="search"
              className="mx-auto flex w-full max-w-xl flex-col gap-2 sm:flex-row"
            >
              <label htmlFor="home-brewery-search" className="sr-only">
                Search Maryland breweries by name, city, or beer style
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  id="home-brewery-search"
                  name="search"
                  type="search"
                  placeholder="Search brewery, city, or beer style"
                  className="min-h-[48px] w-full rounded-xl border border-zinc-700 bg-zinc-950/80 py-3 pl-11 pr-4 text-sm text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                Search
              </button>
            </form>

            <div className="flex flex-col justify-center gap-3 pt-1 sm:flex-row">
              <Link
                href="/breweries"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-zinc-900 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:w-auto"
              >
                Explore Breweries
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/map"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/70 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:w-auto"
              >
                <MapIcon className="h-4 w-4 text-amber-400" aria-hidden="true" />
                View Brewery Map
              </Link>
            </div>

            <dl className="mx-auto grid max-w-xl grid-cols-2 gap-2 pt-4 sm:grid-cols-4">
              <Stat value={allBreweries.length} label="Breweries" />
              <Stat value={countyCount} label="Counties" />
              <Stat value={allTrails.length} label="Beer Trails" />
              <Stat value={allGuides.length} label="Travel Guides" />
            </dl>
          </div>
        </div>
      </section>

      {/* Three ways to start exploring */}
      <section aria-labelledby="start-exploring-heading" className="border-t border-zinc-200 bg-zinc-50 py-16 dark:border-zinc-850 dark:bg-zinc-900">
        <PageContainer size="default" className="py-0 md:py-0">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 id="start-exploring-heading" className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
              Explore Maryland Breweries
            </h2>
            <p className="mt-2 text-sm font-normal leading-relaxed text-zinc-600 dark:text-zinc-400">
              Whether you are looking for a brewery near home or planning a beer weekend across the
              state, start with the directory, the map, or a town.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <ActionCard
              href="/breweries"
              title="Browse All Breweries"
              description="Search the complete Maryland brewery directory and filter by amenities, beer style, county, or opening hours."
              meta={`${allBreweries.length} breweries listed`}
              icon={Beer}
            />
            <ActionCard
              href="/map"
              title="Explore the Brewery Map"
              description="See every taproom on an interactive statewide map, then add stops to a custom trail."
              meta="Open the interactive map"
              icon={MapIcon}
            />
            <ActionCard
              href="/breweries#browse-by-county-or-city"
              title="Browse by County or City"
              description="Jump straight to breweries in Baltimore, Frederick, Montgomery, the Eastern Shore, and every other Maryland county."
              meta={`${countyCount} counties covered`}
              icon={MapPin}
            />
          </div>
        </PageContainer>
      </section>

      {/* Editorial overview */}
      <section aria-labelledby="maryland-guide-heading" className="border-t border-zinc-200 bg-white py-16 dark:border-zinc-850 dark:bg-zinc-950">
        <PageContainer size="default" className="py-0 md:py-0">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                Statewide coverage
              </span>
              <h2 id="maryland-guide-heading" className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
                Your Guide to Breweries in Maryland
              </h2>
              <div className="space-y-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 md:text-base">
                <p>
                  Maryland&apos;s craft beer scene reaches every corner of the state, from Baltimore
                  rowhouse taprooms and Frederick County farm breweries to Eastern Shore
                  waterfronts and Western Maryland trail towns. Maryland Beer Atlas brings those
                  taprooms together in one directory so you can plan a visit with confidence.
                </p>
                <p>
                  Brewery profiles list the details that matter before you arrive: food options,
                  outdoor seating, dog-friendly policies, family friendliness, parking, live music,
                  and current opening hours. Every record is checked against the brewery&apos;s own
                  channels and marked with a verification date.
                </p>
                <p>
                  Looking for more than a single stop? Curated beer trails string nearby taprooms
                  into walkable loops and scenic drives, and travel guides add local history,
                  restaurant recommendations, and timing advice for a full day out.
                </p>
              </div>
            </div>

            <aside className="lg:col-span-4">
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-850 dark:bg-zinc-900">
                <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-50">
                  <Compass className="h-4 w-4 text-amber-500" aria-hidden="true" />
                  Start exploring
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm font-semibold">
                  {[
                    { href: '/breweries', label: 'All Maryland breweries' },
                    { href: '/breweries#browse-by-county-or-city', label: 'Breweries by city and county' },
                    { href: '/map', label: 'Interactive brewery map' },
                    { href: '/trails', label: 'Curated beer trails' },
                    { href: '/guides', label: 'Travel guides and itineraries' },
                  ].map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-zinc-700 transition-colors hover:bg-white hover:text-amber-800 focus-visible:outline-2 focus-visible:outline-amber-500 dark:text-zinc-300 dark:hover:bg-zinc-950 dark:hover:text-amber-400"
                      >
                        {item.label}
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </PageContainer>
      </section>

      {/* Location exploration */}
      <section aria-labelledby="explore-location-heading" className="border-t border-zinc-200 bg-zinc-50 py-16 dark:border-zinc-850 dark:bg-zinc-900">
        <PageContainer size="default" className="py-0 md:py-0">
          <div className="mb-10 max-w-2xl">
            <h2 id="explore-location-heading" className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
              Explore Maryland by Location
            </h2>
            <p className="mt-2 text-sm font-normal leading-relaxed text-zinc-600 dark:text-zinc-400">
              Start with a popular brewery city or pick a region to see what is nearby.
            </p>
          </div>

          <div className="space-y-10">
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Popular brewery cities
              </h3>
              <ul className="flex flex-wrap gap-2">
                {popularCities.map(([city, count]) => (
                  <li key={city}>
                    <Link
                      href={`/breweries?city=${encodeURIComponent(city)}`}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition-colors hover:border-amber-400 hover:text-amber-800 focus-visible:outline-2 focus-visible:outline-amber-500 dark:border-zinc-850 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-amber-500/50 dark:hover:text-amber-400"
                    >
                      {city}
                      <span className="rounded-full bg-zinc-100 px-1.5 text-[10px] font-bold text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                        {count}
                      </span>
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/breweries#browse-by-county-or-city"
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-bold text-amber-800 transition-colors hover:bg-amber-500/20 focus-visible:outline-2 focus-visible:outline-amber-500 dark:text-amber-300"
                  >
                    All cities
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Explore by region
              </h3>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {regionCounts.map(({ region, count }) => (
                  <li key={region}>
                    <Link
                      href={`/breweries?region=${encodeURIComponent(region)}`}
                      className="group flex h-full flex-col justify-between gap-2 rounded-2xl border border-zinc-200 bg-white p-5 text-center transition-all hover:border-amber-400 hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-amber-500 dark:border-zinc-850 dark:bg-zinc-950 dark:hover:border-amber-500/50 dark:hover:bg-amber-950/20"
                    >
                      <span className="text-sm font-bold text-zinc-900 transition-colors group-hover:text-amber-800 dark:text-zinc-50 dark:group-hover:text-amber-400">
                        {region}
                      </span>
                      <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        {count} {count === 1 ? 'brewery' : 'breweries'}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Amenity shortcuts */}
      <section aria-labelledby="plan-visit-heading" className="border-t border-zinc-200 bg-white py-16 dark:border-zinc-850 dark:bg-zinc-950">
        <PageContainer size="default" className="py-0 md:py-0">
          <div className="mb-10 max-w-2xl">
            <h2 id="plan-visit-heading" className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
              Find a Brewery That Fits Your Plans
            </h2>
            <p className="mt-2 text-sm font-normal leading-relaxed text-zinc-600 dark:text-zinc-400">
              Bringing the dog or the family? Need dinner, a patio, or live music? Filter by what
              matters for your visit.
            </p>
          </div>

          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {amenityShortcuts.map(({ slug, label, description, icon: Icon, count }) => (
              <li key={slug}>
                <Link
                  href={`/breweries/category/${slug}`}
                  className="group flex h-full items-start gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 transition-all hover:border-amber-400 hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-amber-500 dark:border-zinc-850 dark:bg-zinc-900 dark:hover:border-amber-500/50 dark:hover:bg-amber-950/20"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-amber-800 shadow-sm dark:bg-zinc-950 dark:text-amber-400">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 space-y-0.5">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-bold text-zinc-900 group-hover:text-amber-800 dark:text-zinc-50 dark:group-hover:text-amber-400">
                        {label}
                      </span>
                      <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                        {count}
                      </span>
                    </span>
                    <span className="block text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {description}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </PageContainer>
      </section>

      {/* Plan a trip: trail and guide */}
      {(featuredTrail || latestGuide) && (
        <section aria-labelledby="plan-trip-heading" className="border-t border-zinc-200 bg-zinc-50 py-16 dark:border-zinc-850 dark:bg-zinc-900">
          <PageContainer size="default" className="py-0 md:py-0">
            <div className="mb-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="plan-trip-heading" className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
                  Plan a Craft Beer Day Out
                </h2>
                <p className="mt-2 text-sm font-normal leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Curated routes and editorial guides turn a single stop into a full itinerary.
                </p>
              </div>
              <div className="flex flex-wrap gap-4 text-sm font-bold text-amber-800 dark:text-amber-400">
                <Link href="/trails" className="inline-flex items-center gap-1.5 hover:underline">
                  All trails
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link href="/guides" className="inline-flex items-center gap-1.5 hover:underline">
                  All guides
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              {featuredTrail && (
                <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-850 dark:bg-zinc-950">
                  <div className="relative aspect-video w-full bg-zinc-100 dark:bg-zinc-900">
                    <SafeImage
                      src={featuredTrail.image}
                      alt={featuredTrail.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                    <div className="absolute left-4 top-4 z-10">
                      <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-zinc-950">
                        Featured Trail
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between space-y-6 p-6 md:p-8">
                    <div className="space-y-3">
                      <span className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        <Route className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                        {featuredTrail.distance} • {featuredTrail.duration} • {featuredTrail.breweries.length} stops
                      </span>
                      <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                        {featuredTrail.name}
                      </h3>
                      <p className="line-clamp-3 text-sm font-normal leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {featuredTrail.description}
                      </p>
                    </div>
                    <Link
                      href={`/trails/${featuredTrail.slug}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-zinc-800 dark:border-zinc-800 dark:bg-zinc-850 dark:hover:bg-zinc-800"
                    >
                      Explore Trail Itinerary
                      <ArrowRight className="h-4 w-4 text-amber-500" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              )}

              {latestGuide && (
                <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-850 dark:bg-zinc-950">
                  <div className="relative aspect-video w-full bg-zinc-100 dark:bg-zinc-900">
                    <SafeImage
                      src={latestGuide.image}
                      alt={latestGuide.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                    <div className="absolute left-4 top-4 z-10">
                      <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-zinc-950">
                        Latest Travel Guide
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between space-y-6 p-6 md:p-8">
                    <div className="space-y-3">
                      <span className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        <BookOpen className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                        By {latestGuide.author} • {latestGuide.publishDate}
                      </span>
                      <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                        {latestGuide.title}
                      </h3>
                      <p className="line-clamp-3 text-sm font-normal leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {latestGuide.description}
                      </p>
                    </div>
                    <Link
                      href={`/guides/${latestGuide.slug}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-zinc-800 dark:border-zinc-800 dark:bg-zinc-850 dark:hover:bg-zinc-800"
                    >
                      Read Travel Guide
                      <ArrowRight className="h-4 w-4 text-amber-500" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              )}
            </div>
          </PageContainer>
        </section>
      )}

      {/* Trust and about */}
      <section aria-labelledby="built-for-heading" className="border-t border-zinc-200 bg-white py-16 dark:border-zinc-850 dark:bg-zinc-950">
        <PageContainer size="default" className="py-0 md:py-0">
          <div className="mb-10 max-w-2xl">
            <h2 id="built-for-heading" className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50">
              Built for Exploring Maryland&apos;s Brewery Scene
            </h2>
            <p className="mt-2 text-sm font-normal leading-relaxed text-zinc-600 dark:text-zinc-400">
              An independent, statewide resource for anyone planning a brewery visit.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                title: 'Statewide Brewery Directory',
                description:
                  'Every brewery in one organized, searchable directory with filters that match how people plan a visit.',
                icon: Beer,
              },
              {
                title: 'Practical Visitor Information',
                description:
                  'Food, patio space, dog policies, parking, and hours — the details that decide where you go.',
                icon: MapPin,
              },
              {
                title: 'Built to Stay Current',
                description:
                  'Records carry a verification date and a link to the source, and listings can be corrected by anyone.',
                icon: Compass,
              },
            ].map(({ title, description, icon: Icon }) => (
              <div
                key={title}
                className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-850 dark:bg-zinc-900"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-base font-bold text-zinc-900 dark:text-zinc-50">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                Own or operate a Maryland brewery?
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                Send us updated hours, amenities, or photos so visitors see accurate information.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/about"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-amber-600/40 bg-white px-5 py-2.5 text-sm font-bold text-amber-800 transition-colors hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-amber-500 dark:bg-zinc-950 dark:text-amber-300 dark:hover:bg-zinc-900"
              >
                About the Atlas
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                Update a listing
              </Link>
            </div>
          </div>
        </PageContainer>
      </section>
    </div>
  );
}
