<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## E2E expectations for the paginated directory

`/breweries` renders 24 results per page (`DIRECTORY_PAGE_SIZE` in
`components/ui/breweries-directory-content.tsx`). With ~125 breweries, page 1
stays full for most filters, so E2E tests must assert the total from the
"Showing X of Y breweries" banner (or poll it) instead of counting cards.
A brewery's presence on page 1 depends on the active sort: `name-asc` by
default, proximity when a ZIP code is set. Pick an alphabetical first item
(such as `1623 Brewing`) when asserting offline directory content.

## Pagination

Every long list goes through `components/ui/pagination.tsx`:

- `/breweries` paginates at `DIRECTORY_PAGE_SIZE` (24) and stores the page in
  the `page` query param, so links and the back button work.
- `/map` renders 12 results per page in the side panel (`MAP_RESULTS_PAGE_SIZE`,
  compact variant). Pins still show every match; selecting a brewery jumps the
  list to that brewery's page. Paginating only resets the list's own `scrollTop`
  — do not pass `scrollTargetId`, which would `scrollIntoView` and move the page.
- Guide "Nearby Beverage Stops" paginate 6 at a time and county/category grids
  paginate at 24 via `components/ui/paginated-grid.tsx`, which renders the whole
  list when it fits on one page.
- Trails (6) and guides (5) directories are below the page size, so they render
  whole; `PaginatedGrid` keeps them covered if the content grows.

Use the shared component instead of hand-rolling controls. It renders numbered
pages from `sm` up and a "Page X of Y" counter on narrow screens, marks the
active page with `aria-current="page"`, and announces the visible range through
`aria-live="polite"` (pass `showSummary={false}` when the surrounding panel
already shows that range).

## Directory location filters

The "Browse by county or city" block in `components/ui/breweries-directory-content.tsx`
is the single location control for the directory: county chips write `?county=`
and city chips write `?city=`. Choosing a location keeps every other active
filter (search, needs, region, type, status, style, trail, ZIP) and only clears
the opposite scope — a city selection drops the county and vice versa — then
navigates with `{ scroll: false }` and scrolls to `#brewery-results` so the
visitor lands on results instead of the top of the page.

The county editorial pages at `/breweries/county/<slug>` are linked from brewery
detail pages, from the "Read a county guide" disclosure inside the location
block, and from the filter summary row while a county filter is active.
Category guide pages at `/breweries/category/<slug>` are linked from the
`#browse-by-category` grid above the results. `CATEGORY_MAP` lives in
`lib/constants/categories.tsx` so both the directory and the category route can
import it. The footer no longer hard-codes county or category link lists; it
points at `#browse-by-county-or-city` and `#browse-by-category`, so keep those
ids stable.

`#active-filters` sits directly above the results grid and lists every applied
filter as a removable chip ("County: Frederick County", "Need: Food", …). Keep
that row in sync when adding a new filter to `FilterState`: add a branch to
`activeFilterChips` so the filter is named instead of silently reducing results.

## Interactive map marker behavior

`components/ui/map-view.tsx` clusters breweries below `MAX_CLUSTER_ZOOM` (13).
At or above that zoom every brewery gets its own pin, and pins that would
overlap on screen (including shared-building records such as Key Brewing and
Monument City at 1 N Haven St) are fanned out with pixel `offset`s so both stay
clickable. Selecting a brewery from the map list flies to `MAX_CLUSTER_ZOOM + 2`
and opens that brewery's popup after markers rebuild.

## Studio route

`/studio` lives in `app/(studio)/studio/[[...tool]]/page.tsx`, in its own
`(studio)` route group so it renders full screen with no public header, footer,
offline banner, or trip drawer around it. `NextStudio` sizes `#sanity` to the
viewport (100vh, capped at 100dvh), so do not wrap it in a fixed-height panel.
The footer's "Content Studio" link (`components/layout/footer.tsx`) is the entry
point from the public site; it opens in a new tab (`target="_blank"`) so editors
keep the public site open to verify published changes. The Studio itself has no
back link. The workspace title comes from `sanity.config.ts`.

Keep public routes inside `app/(site)/`, which adds the shared chrome from
`components/layout/site-shell.tsx`. Route handlers (`app/api/*`), `robots.ts`,
`sitemap.ts`, and `manifest.ts` stay at the app root, and `/studio` keeps its
own relaxed CSP rule in `next.config.ts`.

Sanity's reset is unlayered, so it outranks Tailwind's `utilities` layer. That
is why the public chrome gets its inline geometry from the unlayered
`.site-container` rule in `app/globals.css` instead of `mx-auto px-4 md:px-6`;
keep using it for any new site-wide container.

## Page layout spacing

Public pages take their horizontal geometry from `PageContainer`
(`components/layout/page-container.tsx`) instead of hand-rolled
`container mx-auto px-4 max-w-*` wrappers. Sizes: `narrow` (`max-w-4xl`, legal
copy), `default` (`max-w-6xl`, directories and the map), `article`
(`max-w-5xl`, brewery/trail/guide detail), `wide` (`max-w-7xl`), and `full`.

`PageContainer` already applies `py-8 md:py-12` plus the `site-container`
gutter, so page shells add only the background and `min-h`; a second `py-*` on
the outer wrapper doubles the space above the first heading. `PageHeader`
centres on `max-w-6xl` so hero bands line up with `PageContainer`.

`app/not-found.tsx` wraps `NotFoundContent` in `SiteShell` because unmatched
URLs never enter the `(site)` layout. `app/(site)/not-found.tsx` renders the
same content bare, since `notFound()` from a public route resolves to the
nearest not-found boundary — without that file the header, footer, and trip
drawer render twice on 404s.

## Site URL copy

Copy that names the domain reads `SITE_HOST` / `SITE_URL` from
`lib/seo/brand.ts`. Changing `NEXT_PUBLIC_SITE_URL` updates canonicals,
`sitemap.xml`, `robots.txt`, Open Graph, JSON-LD, and the legal pages
together.

Contact addresses do not derive from the host: `SITE_CONTACT_EMAIL` and
`SITE_PRIVACY_EMAIL` in `lib/constants/legal.ts` stay `undefined` until
`NEXT_PUBLIC_CONTACT_EMAIL` / `NEXT_PUBLIC_PRIVACY_EMAIL` are set, and the
legal pages then link to `SITE_ISSUES_URL` through
`components/layout/contact-link.tsx`. Publish a mailbox only when it is
actually monitored; a preview host is not a mail domain.

## Analytics

Analytics is Vercel Web Analytics and Speed Insights, both mounted by
`components/analytics/site-analytics.tsx` from the public layout. It is
cookieless and needs no consent banner, so there is no consent state to read and
nothing to gate.

The component renders `<Analytics />` and `<SpeedInsights />` only when
`VERCEL=1`. Keep that guard:
without it, `next dev` and Playwright load a debug script from
`va.vercel-scripts.com` and log a failed request on every page. The check runs on
the server in `components/layout/site-shell.tsx`, so it stays out of the client
bundle.

Do not move it out of `app/(site)/`: `/studio` deliberately has no analytics, so
staff sessions never appear in the numbers. The script is same-origin
(`/_vercel/insights/script.js`), so the CSP needs no analytics entry — do not add
one.

Interaction events use Umami Cloud in events-only mode
(`components/analytics/umami-events.tsx`, `data-auto-track="false"`), because
Vercel's free plan cannot count custom events. Unset
`NEXT_PUBLIC_UMAMI_WEBSITE_ID` disables the script and keeps the CSP closed to
its origin; set it and `lib/security/headers.ts` adds that origin to
`script-src` and `connect-src`. Four events exist — `outbound`, `trail-add`,
`filter`, `search-empty` — and `lib/analytics/umami.ts` no-ops until the script
loads, so call sites need no guard.

Nothing loads outside a Vercel build: keep `VERCEL` and the Umami website ID out
of `.env.local`, or local clicks land in the live numbers. Both `NEXT_PUBLIC_`
values are inlined at build time, so changing one needs a redeploy.

Pageviews, referrers, countries, and devices are available on Hobby; custom
events need Pro. The privacy page describes this setup in prose and
`app/(site)/__tests__/legal-pages.test.tsx` checks that the copy still matches
reality, so update both together.

## Running Playwright locally

`playwright.config.ts` starts its own dev server with
`USE_MOCK_DATA=true NEXT_PUBLIC_ENABLE_SERVICE_WORKER=true`. Stop any dev server
you started by hand first: the runner reuses a live server on port 3000 and the
offline and service-worker specs then fail because those variables are missing.

## Directory facet counts

County and city chips in `components/ui/breweries-directory-content.tsx` count
every active filter except the county/city scope, because choosing one clears
the other. Each chip therefore shows the number of results the visitor gets
after clicking it.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
