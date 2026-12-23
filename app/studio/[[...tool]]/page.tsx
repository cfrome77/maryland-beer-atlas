/**
 * This route is responsible for the built-in authoring environment using Sanity Studio.
 * All routes under your studio path is handled by this file using Next.js' catch-all routes:
 * https://nextjs.org/docs/routing/dynamic-routes#catch-all-routes
 *
 * You can learn more about the next-sanity package here:
 * https://github.com/sanity-io/next-sanity
 */

import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { NextStudio, metadata as studioMetadata, viewport as studioViewport } from 'next-sanity/studio'
import config from '../../../sanity.config'

export const dynamic = 'force-static'

export const metadata: Metadata = {
  ...studioMetadata,
  title: 'Maryland Beer Atlas Studio',
  robots: {
    index: false,
    follow: false,
  },
}

export const viewport: Viewport = studioViewport

export default function StudioPage() {
  return (
    <>
      <NextStudio config={config} />
      <Link
        href="/"
        className="fixed bottom-4 right-4 z-[1000] inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900/90 px-4 py-2 text-xs font-semibold text-zinc-100 shadow-lg backdrop-blur transition-colors hover:border-amber-500 hover:text-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Maryland Beer Atlas
      </Link>
    </>
  )
}
