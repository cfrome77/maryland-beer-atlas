/**
 * The built-in Sanity Studio authoring environment, served at /studio.
 *
 * This route sits in its own `(studio)` route group rather than `(site)`, so it
 * renders full screen without the public header, footer, or trip drawer.
 * All routes under the studio path are handled by this catch-all route:
 * https://nextjs.org/docs/routing/dynamic-routes#catch-all-routes
 *
 * Learn more about the next-sanity package here:
 * https://github.com/sanity-io/next-sanity
 */

import type { Metadata } from 'next'
import { NextStudio, metadata as studioMetadata } from 'next-sanity/studio'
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
  // NextStudio sizes #sanity to the viewport (100vh, capped at 100dvh), so the
  // Studio owns the whole screen with no page chrome wrapped around it.
  return <NextStudio config={config} scheme="light" />
}
