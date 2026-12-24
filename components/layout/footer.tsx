import Link from 'next/link';
import {
  AlertTriangle,
  Beer,
  ExternalLink,
  Heart,
  MapPin,
  PenLine,
  ShieldCheck,
} from 'lucide-react';
import {
  DATA_ACCURACY_DISCLAIMER,
  LEGAL_LINKS,
  RESPONSIBLE_DRINKING_NOTICE,
} from '@/lib/constants/legal';
import { DataAttributionNotice } from '@/components/ui/trust-notices';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-emerald-950/10 dark:border-zinc-800 bg-zinc-950 text-zinc-300">
      {/* Outdoor graphic line */}
      <div className="h-1.5 w-full bg-gradient-to-r from-emerald-800 via-amber-500 to-amber-700" />

      <div className="container site-container py-16 max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">

          {/* Brand Info */}
          <div className="md:col-span-5 space-y-5">
            <Link
              href="/"
              className="flex items-center space-x-2.5 text-zinc-50 group focus-visible:outline-2 focus-visible:outline-amber-500 rounded-lg w-fit"
              aria-label="Maryland Beer Atlas Home"
            >
              <div className="bg-emerald-800 text-amber-400 p-2 rounded-xl group-hover:bg-emerald-900 group-hover:text-amber-300 transition-colors shadow-sm">
                <Beer className="w-4 h-4 fill-current" />
              </div>
              <span className="font-extrabold text-lg tracking-tight">
                Maryland <span className="text-amber-500">Beer Atlas</span>
              </span>
            </Link>
            <p className="text-sm text-zinc-400 max-w-md leading-relaxed font-normal">
              Establishing the ultimate curated guide to Maryland&apos;s vibrant craft beer community. Explore beautiful farm breweries, historic taprooms, and dynamic beer trails across our state.
            </p>
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <MapPin className="w-3.5 h-3.5 text-amber-500" />
              <span>Mapping local craft beer across Maryland</span>
            </div>
          </div>

          {/* Core Navigation Links */}
          <div className="md:col-span-4 space-y-4">
            <h3 className="text-xs font-bold text-zinc-50 uppercase tracking-widest border-l-2 border-amber-500 pl-2.5">
              Explore Atlas
            </h3>
            <ul className="space-y-2 text-sm font-medium">
              <li>
                <Link href="/breweries" className="text-zinc-400 hover:text-amber-400 transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 rounded px-1 -mx-1 py-0.5">
                  Brewery Directory
                </Link>
              </li>
              <li>
                <Link href="/breweries#browse-by-county-or-city" className="text-zinc-400 hover:text-amber-400 transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 rounded px-1 -mx-1 py-0.5">
                  Browse by county
                </Link>
              </li>
              <li>
                <Link href="/breweries#browse-by-category" className="text-zinc-400 hover:text-amber-400 transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 rounded px-1 -mx-1 py-0.5">
                  Browse by category
                </Link>
              </li>
              <li>
                <Link href="/map" className="text-zinc-400 hover:text-amber-400 transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 rounded px-1 -mx-1 py-0.5">
                  Interactive Map
                </Link>
              </li>
              <li>
                <Link href="/trails" className="text-zinc-400 hover:text-amber-400 transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 rounded px-1 -mx-1 py-0.5">
                  Curated Beer Trails
                </Link>
              </li>
              <li>
                <Link href="/guides" className="text-zinc-400 hover:text-amber-400 transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 rounded px-1 -mx-1 py-0.5">
                  Travel Guides
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Trust Links */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-xs font-bold text-zinc-50 uppercase tracking-widest border-l-2 border-amber-500 pl-2.5">
              Legal &amp; Trust
            </h3>
            <ul className="space-y-2 text-sm font-medium">
              {LEGAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-zinc-400 hover:text-amber-400 transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 rounded px-1 -mx-1 py-0.5"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Safety & Accuracy Notices */}
        <div className="mt-10 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <p className="leading-relaxed">{RESPONSIBLE_DRINKING_NOTICE}</p>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-xs text-zinc-400">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            <p className="leading-relaxed">
              <strong className="font-semibold text-zinc-200">Data accuracy:</strong>{' '}
              {DATA_ACCURACY_DISCLAIMER}
            </p>
          </div>
        </div>

        <DataAttributionNotice tone="dark" className="mt-3 border-zinc-800 bg-zinc-900/60 text-zinc-400" />

        {/* Staff entry point into the Sanity Studio. Opens in a new tab so the
            public site stays available for verifying published changes. */}
        <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
          <Link
            href="/studio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1.5 font-semibold text-zinc-300 transition-colors hover:border-amber-500/40 hover:text-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            Content Studio
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </Link>
          <span>Staff sign-in for managing breweries, trails, and guides.</span>
        </div>

        {/* Divider */}
        <div className="border-t border-zinc-800 my-10" />

        {/* Copyright */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <div>
            &copy; {currentYear} Maryland Beer Atlas. All rights reserved.
          </div>
          <nav aria-label="Legal and trust" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-medium">
            {LEGAL_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-amber-400 transition-colors">
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center space-x-1.5 font-medium">
            <span>Made with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-current animate-pulse" />
            <span>for the Maryland Craft Beer Community.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
