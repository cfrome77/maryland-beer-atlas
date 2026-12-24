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

## Studio in the site shell

`/studio` lives in `app/(site)/studio/[[...tool]]/page.tsx`, so it shares the
public header, footer, analytics, offline banner, and trip drawer rendered by
`app/(site)/layout.tsx` and `components/layout/site-shell.tsx`. Do not float a
separate back link over the Studio; the header nav is the way back. The page
opens with a compact "Content Studio" intro band and bounds the Studio to
`70dvh` (with `#sanity` forced to fill it and keep scroll chaining) so the page
scrolls naturally to the footer. Keep public routes inside `app/(site)/`; route
handlers (`app/api/*`), `robots.ts`, `sitemap.ts`, and `manifest.ts` stay at the
app root, and `/studio` keeps its own relaxed CSP rule. The workspace title
comes from `sanity.config.ts`.

Sanity Studio ships CSS that targets the whole document, so the Studio page
passes `unstable_globalStyles={false}` to `NextStudio`; without it Sanity
restyles `html`/`body`, the page scrollbars, and `b`/`strong` weights, and the
shared chrome stops matching the rest of the site. Sanity's reset is also
unlayered, so it outranks Tailwind's `utilities` layer (which lost the header
and footer their centering and padding). That is why the public chrome gets its
inline geometry from the unlayered `.site-container` rule in `app/globals.css`
instead of `mx-auto px-4 md:px-6`; keep using it for any new site-wide
container.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
