import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Beer, Compass, MapPin, ShieldCheck } from 'lucide-react';
import { LegalPageLayout, LegalSection } from '@/components/layout/legal-page-layout';
import { DataAccuracyNotice, DataAttributionNotice } from '@/components/ui/trust-notices';
import {
  COUNTY_COVERAGE_GAPS,
  MARYLAND_COUNTY_JURISDICTIONS,
} from '@/lib/constants/county-coverage';
import { formatCountyLabel } from '@/lib/utils/county';
import { SITE_URL } from '@/lib/seo/brand';

export const metadata: Metadata = {
  title: 'About Maryland Beer Atlas | Independent Craft Beer Guide',
  description:
    'Learn about Maryland Beer Atlas, an independent guide to Maryland craft breweries, beer trails, and travel itineraries, and how we verify and maintain brewery information.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'About Maryland Beer Atlas',
    description:
      'An independent guide to Maryland craft breweries, curated beer trails, and travel itineraries.',
    type: 'website',
    url: `${SITE_URL}/about`,
  },
};

export default function AboutPage() {
  const coveredCount = MARYLAND_COUNTY_JURISDICTIONS.length - COUNTY_COVERAGE_GAPS.length;

  return (
    <LegalPageLayout
      title="About Maryland Beer Atlas"
      description="An independent guide to the breweries, taprooms, and beer trails that make Maryland a great place to explore."
      showLastUpdated={false}
    >
      <LegalSection title="Our mission">
        <p>
          Maryland Beer Atlas is a curated, independent guide to Maryland&apos;s craft beer
          community. We bring together a searchable brewery directory, an interactive map,
          self-guided beer trails, and regional travel guides so you can plan a great day
          out without juggling a dozen tabs.
        </p>
        <div className="grid gap-3 pt-2 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <Beer className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">
                Brewery directory
              </h3>
              <p className="text-xs leading-relaxed">
                Searchable profiles with hours, amenities, beer styles, and contact details.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">
                Interactive maps
              </h3>
              <p className="text-xs leading-relaxed">
                Explore breweries by county, region, and nearby location.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <Compass className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">
                Curated trails
              </h3>
              <p className="text-xs leading-relaxed">
                Ordered itineraries that connect breweries with nearby attractions.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">
                Verified details
              </h3>
              <p className="text-xs leading-relaxed">
                Freshness labels and field-level verification help you judge data quality.
              </p>
            </div>
          </div>
        </div>
      </LegalSection>

      <LegalSection title="How we keep information useful">
        <p>
          Brewery information changes often. We re-check listings against official brewery
          websites and public sources, and we show when details were last verified. If you
          spot something out of date, use the &quot;Suggest an Edit / Report Info&quot;
          button on any brewery page. Community reports help us correct hours, amenities,
          and status changes faster.
        </p>
        <DataAccuracyNotice />
      </LegalSection>

      <LegalSection title="Data sources and attribution">
        <p>
          Our directory combines public datasets with maintainer review. We credit the
          sources below and link to their license terms.
        </p>
        <DataAttributionNotice />
      </LegalSection>

      <LegalSection title="County coverage">
        <p>
          The directory lists breweries in {coveredCount} of Maryland&apos;s{' '}
          {MARYLAND_COUNTY_JURISDICTIONS.length} county-level jurisdictions. Where a county
          has no operating brewery, we say so instead of leaving the gap unexplained or
          filling it with a closed listing.
        </p>
        <ul className="space-y-4">
          {COUNTY_COVERAGE_GAPS.map((gap) => (
            <li key={gap.county}>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">
                {formatCountyLabel(gap.county)}
              </h3>
              <p className="text-sm leading-relaxed">{gap.summary}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Checked {gap.checkedAt} against {gap.sources.join('; ')}.
              </p>
            </li>
          ))}
        </ul>
      </LegalSection>

      <LegalSection title="Independence and editorial policy">
        <p>
          Maryland Beer Atlas is independently operated. We are not owned by a brewery,
          distributor, or tourism board, and breweries cannot pay for a better placement or
          a favorable write-up. Recommendations reflect our editorial judgment and the
          information available at the time of publication.
        </p>
      </LegalSection>

      <LegalSection title="Responsible exploration">
        <p>
          We want every trip to be a safe one. Please drink responsibly, follow the rules
          of each venue, and never drink and drive. Use a designated driver, rideshare, or
          public transit between stops. You must be 21 or older to drink alcohol in
          Maryland.
        </p>
      </LegalSection>

      <LegalSection title="Get in touch">
        <p>
          Have a correction, a trail suggestion, or a question? Visit our{' '}
          <Link
            className="font-semibold text-amber-800 hover:underline dark:text-amber-400"
            href="/contact"
          >
            contact page
          </Link>{' '}
          or review our{' '}
          <Link
            className="font-semibold text-amber-800 hover:underline dark:text-amber-400"
            href="/privacy"
          >
            privacy policy
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
