/**
 * This route is responsible for the built-in authoring environment using Sanity Studio.
 * All routes under your studio path is handled by this file using Next.js' catch-all routes:
 * https://nextjs.org/docs/routing/dynamic-routes#catch-all-routes
 *
 * The Studio lives inside the `(site)` route group so it shares the public header
 * and footer instead of floating its own back link over a full-screen app.
 *
 * You can learn more about the next-sanity package here:
 * https://github.com/sanity-io/next-sanity
 */

import type { Metadata } from 'next'
import { PenLine } from 'lucide-react'
import { NextStudio, metadata as studioMetadata } from 'next-sanity/studio'
import { PageContainer } from '@/components/layout/page-container'
import config from '../../../../sanity.config'

export const dynamic = 'force-static'

export const metadata: Metadata = {
  ...studioMetadata,
  title: 'Maryland Beer Atlas Studio',
  robots: {
    index: false,
    follow: false,
  },
}

export default function StudioPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-zinc-800 bg-zinc-900 text-zinc-50">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.16),transparent_50%)]"
          aria-hidden="true"
        />
        <PageContainer size="default" className="relative z-10 py-6 md:py-8">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
              Staff workspace
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
              Content Studio
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
              Manage breweries, trails, guides, and community reports. Published changes
              appear on the public atlas.
            </p>
          </div>
        </PageContainer>
      </section>

      <div className="flex-1 bg-zinc-50 py-6 dark:bg-zinc-900">
        <PageContainer size="default" className="py-0 md:py-0">
          {/* NextStudio hard-codes #sanity to 100vh inline; fit it to this panel and let scroll chaining reach the footer. */}
          <div className="h-[70dvh] min-h-[560px] overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 [&>#sanity]:!h-full [&>#sanity]:!max-h-none [&>#sanity]:!overscroll-auto">
            {/* Keep the Studio's styling inside this panel: its default global styles restyle the document
                (html background, body scrollbar gutter, scrollbars, b/strong weights) and make the shared
                header and footer render differently from the rest of the site. */}
            {/* The public site is light-only (`dark:` keys off a `.dark` class nothing sets), so pin the
                Studio to the same scheme instead of letting it follow the OS. */}
            <NextStudio
              config={config}
              scheme="light"
              unstable_globalStyles={false}
            />
          </div>
        </PageContainer>
      </div>
    </>
  )
}
