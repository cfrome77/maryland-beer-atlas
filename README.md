# Maryland Beer Atlas

Maryland Beer Atlas is a modern, full-stack Next.js web application for discovering craft breweries, beer trails, and curated local travel guides across Maryland. Designed with a mobile-first outdoor tourism aesthetic, it offers interactive mapping, directory searching, automated recommendations, structured operating hours, data freshness verification, and Sanity CMS content management.

---

## Table of Contents
- [Key Features](#key-features)
- [Technical Architecture & Design Patterns](#technical-architecture--design-patterns)
- [Data Architecture: Mock Data vs. Sanity CMS vs. Production](#data-architecture-mock-data-vs-sanity-cms-vs-production)
- [Environment Variables Configuration](#environment-variables-configuration)
- [Local Development Setup](#local-development-setup)
- [Sanity CMS Studio & Seeding Workflow](#sanity-cms-studio--seeding-workflow)
- [Data Quality & Pre-Release Auditing](#data-quality--pre-release-auditing)
- [Data Verification Cadence & Refresh Runbook](#data-verification-cadence--refresh-runbook)
- [Deployment & Launch Runbook](#deployment--launch-runbook)
- [Map Engine & Spatial Architecture](#map-engine--spatial-architecture)
- [Offline PWA & Service Worker](#offline-pwa--service-worker)
- [Testing & Quality Assurance](#testing--quality-assurance)

---

## Key Features

1. **Interactive Maryland Beer Map (`/map`)**:
   - Built on MapLibre GL JS v6 with raster tiles from a configurable production provider (Stadia Maps by default).
   - Multi-select facet filtering by Region, County, Brewery Type, and Amenities in a responsive grid.
   - Dense area marker clustering (`clusterBreweries`) and taproom popups.
   - Real-time browser geolocation positioning (`navigator.geolocation`) with proximity distance calculations.
   - Hardware-accelerated WebGL2 rendering with automatic fallback banners for unsupported hardware environments.

2. **Brewery Directory & Search (`/breweries`)**:
   - Instant text search across brewery names, cities, counties, and beer styles.
   - Multi-select filter dropdowns with keyboard navigation (ARIA listbox) and reset controls.
   - Quick preset guides (`FILTER_PRESETS`) for top experiences (e.g. Dog-Friendly, Outdoor Patios, Farmhouse Breweries).
   - Deterministic sorting by Name (A-Z/Z-A), County, City, Region, Brewery Type, Proximity/Distance, Postal Code, and Recently Verified date.
   - Debounced URL state synchronization for shareable search and filter states without browser history pollution.

3. **Brewery Detail Pages (`/breweries/[slug]`)**:
   - Merges canonical domain facts with Sanity CMS editorial descriptions, highlights, atmosphere, and recommendations.
   - Real-time "Open Now" / "Closed Now" status calculation taking into account split shifts, overnight shifts, holiday exceptions, and Maryland local time (`America/New_York`).
   - Touch-to-call phone links and direct website CTAs (intentionally avoiding outdated raw beer tap lists).
   - Operational status notes and verification badges that name the checked fields (`Hours & Identity Verified`, `Identity Verified`, `Stale Data`, `Outdated Verification`, `Community Submitted`).
   - Interactive single taproom location map (`BreweryDetailMap`) with direct links to Google Maps & Apple Maps.
   - Schema.org JSON-LD microdata (`Brewery`/`LocalBusiness`) for rich search snippets.

4. **Beer Trail Itineraries (`/trails`, `/trails/[slug]`)**:
   - Sequential, ordered taproom stops (`TrailStop[]`) with stop numbers, duration estimates, highlights, and attractions.
   - Status callouts for temporarily closed or inactive stops along the route.
   - Trip summary metric cards (distance, total duration, stop count, difficulty level, region).
   - Interactive GeoJSON LineString route overlays (`TrailMapView`) auto-fitting map bounds (`fitBounds`).

5. **Curated Travel Guides (`/guides`, `/guides/[slug]`)**:
   - 5 distinct guide types: `brewery_guide`, `regional_guide`, `trip_planning`, `curated_recommendations`, `education`.
   - Rich Portable Text content rendering with custom block styling.
   - Structured links to recommended brewery stops, related trails, and related guides.

6. **SEO & Landing Pages (`/breweries/category/[slug]`, `/breweries/county/[slug]`)**:
   - Programmatically generated SEO landing pages for all Maryland counties and brewery categories/amenities.
   - Dynamic XML sitemap (`app/sitemap.ts`) and crawler directives (`app/robots.ts`).
   - Open Graph and Twitter card social image generation using `@sanity/image-url` (`lib/utils/og-image.ts`).

7. **Smart Recommendation Engine (`/api/recommendations`)**:
   - Grounded domain recommendation algorithm (`lib/services/recommendation.service.ts`).
   - Recommends breweries based on proximity, amenities, food availability, outdoor seating, family/dog friendliness, and beer styles.
   - Excludes permanently closed locations, marks non-open locations, and visually distinguishes editorial picks from computed suggestions.

8. **Embedded Sanity Studio (`/studio`)**:
   - Integrated Sanity Studio accessible directly at `/studio`, rendered full screen outside the public site chrome, for visual content editing, Vision GROQ querying, and schema management.

9. **Offline PWA Mode**:
   - Installable manifest with a root-scoped service worker (`public/sw.js`) that keeps brewery hours, addresses, trail itineraries, and recently viewed map tiles available without a signal.
   - "Save trail for offline" control on every itinerary page caches the trail plus its brewery stop pages.
   - Offline fallback page and connectivity banner keep degraded states explicit.

---

## Technical Architecture & Design Patterns

- **Framework**: Next.js 16 (App Router) & React 19.
- **Styling**: Tailwind CSS v4, Lucide Icons, and `@base-ui/react`.
- **Domain Validation**: Zod runtime schema validation (`lib/validations/schemas.ts`) enforcing canonical data shapes.
- **Repository Pattern**: Abstract repository interfaces (`IBreweryRepository`, `ITrailRepository`, `IGuideRepository`) with concrete implementations for Mock Data (`MockBreweryRepository`, etc.) and Sanity CMS (`SanityBreweryRepository`, etc.), coordinated via `ContentService` (`lib/services/content.service.ts`).
- **Data Freshness Engine**: `lib/utils/freshness.ts` evaluates data age against 90-day (`FRESH_THRESHOLD_DAYS`) and 180-day (`STALE_THRESHOLD_DAYS`) thresholds.
- **Timezone-Aware Hours**: `lib/utils/hours.ts` evaluates current operating status using `America/New_York` timezone rules.
- **Geospatial Utilities**: `lib/utils/geocoding.ts` provides Haversine distance calculations, Maryland postal code center lookups (`MARYLAND_POSTAL_CODE_CENTERS`), and regional filtering.

---

## Data Architecture: Mock Data vs. Sanity CMS vs. Production

Maryland Beer Atlas is built with a **dual-mode repository architecture** that operates seamlessly either offline with local mock data or connected to Sanity CMS.

```
                   ┌───────────────────────────────────┐
                   │          ContentService           │
                   └─────────────────┬─────────────────┘
                                     │
           ┌─────────────────────────┴─────────────────────────┐
           ▼                                                   ▼
┌──────────────────────┐                             ┌──────────────────────┐
│  USE_MOCK_DATA=true  │                             │  USE_MOCK_DATA=false │
│ (Local Development & │                             │   (Sanity CMS Mode)  │
│  Build Verification) │                             └──────────┬───────────┘
└──────────┬───────────┘                                        │
           │                                          ┌─────────┴─────────┐
           ▼                                          ▼                   ▼
┌──────────────────────┐                    ┌──────────────────┐ ┌──────────────────┐
│ Mock Repositories    │                    │ Sanity Dataset:  │ │ Sanity Dataset:  │
│ (lib/data/mock-data) │                    │  'development'   │ │   'production'   │
└──────────────────────┘                    └──────────────────┘ └──────────────────┘
```

### 1. Mock Data Mode (`USE_MOCK_DATA=true`)
- **How it works**: Uses `MockBreweryRepository`, `MockTrailRepository`, and `MockGuideRepository` to serve static in-memory data from `lib/data/mock-data.ts`.
- **When to use**: Local development without internet/Sanity credentials, rapid offline feature development, and CI build verification.
- **Zero Dependencies**: Requires no API tokens or Sanity project IDs.

### 2. Sanity CMS Mode (`USE_MOCK_DATA=false`)
- **How it works**: Uses `SanityBreweryRepository`, `SanityTrailRepository`, and `SanityGuideRepository` to query Sanity CMS via GROQ.
- **Editorial Layer Merging**: `mergeSanityEditorialWithCanonical` merges Sanity CMS editorial fields (descriptions, highlights, atmosphere, editorial recommendations) with canonical domain facts without duplicating facts. `ContentService` passes the `canonicalBreweries` dataset into the Sanity repositories, so production reads Sanity for editorial content while required domain facts come from the bundled directory. Sanity documents with no matching canonical record are skipped with a warning.
- **Production Fails Loud**: In `NODE_ENV=production`, the Sanity repositories rethrow configuration and fetch errors instead of returning mock records. The root `app/error.tsx` boundary shows a maintenance/error state so users never see placeholder breweries, trails, or guides.
- **Development/Test Fallback**: Outside production the repositories fall back to mock data with a console warning so local development works without credentials. Production requires both `USE_MOCK_DATA=true` and `ALLOW_PRODUCTION_MOCK_DATA=true` for that behavior.
- **Startup Validation**: `instrumentation.ts` calls `assertProductionConfig()` at server startup. A production deployment without `NEXT_PUBLIC_SANITY_PROJECT_ID` fails immediately instead of serving fake content, and production rejects `USE_MOCK_DATA=true` unless `ALLOW_PRODUCTION_MOCK_DATA=true` is set deliberately.
- **Health Check**: `GET /api/health` reports configuration validity, the active dataset, record counts, and the last successful Sanity fetch timestamp. It returns HTTP 503 when the app is unhealthy and `"status":"degraded"` when mock data is active, Sanity is unconfigured, or report writes have no token.

### 3. Development vs. Production Differences

| Feature / Behavior | Development (`npm run dev`) | Production (`npm run build` / `npm start`) |
|---|---|---|
| **Default Sanity Dataset** | `development` | `production` |
| **Sanity CDN Caching** | Disabled (`useCdn: false`) for instant CMS edit previews | Enabled (`useCdn: true`) for maximum edge performance |
| **Incremental Static Regeneration (ISR)** | Page re-renders on every request | Pages pre-rendered with `revalidate = 60` seconds |
| **Unconfigured Sanity Behavior** | Falls back to mock data with a warning | Startup validation fails; repositories rethrow instead of serving mock data |
| **Sanity Project ID Fallback** | `placeholder-project-id` only as a build-evaluation shim | Real `NEXT_PUBLIC_SANITY_PROJECT_ID` required unless production mock data is explicitly allowed |
| **Data Quality Audits** | Optional CLI audit | Mandatory pre-release gate (`npm run audit:breweries -- --strict`) |

---

## Environment Variables Configuration

Copy `.env.example` to `.env.local` to configure environment variables.

```bash
cp .env.example .env.local
```

| Variable | Environment | Required? | Default | Description |
|---|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Client & Server | **Required in production** | `https://marylandbeeratlas.com` | Canonical public origin for the site. Set it to the deployed HTTPS origin, including a host preview URL before a domain exists. Changing it updates canonical links, `sitemap.xml`, `robots.txt`, Open Graph URLs, and JSON-LD structured data. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Client & Server | Optional | unset | Public general-contact address shown on the contact and terms pages. When unset, those pages link to the GitHub issue tracker. |
| `NEXT_PUBLIC_PRIVACY_EMAIL` | Client & Server | Optional | unset | Public privacy-request address shown on the contact and privacy pages. When unset, those pages link to the GitHub issue tracker. |
| `NEXT_PUBLIC_GITHUB_URL` | Client & Server | Optional | `https://github.com/cfrome77/maryland-beer-atlas` | Repository link shown on the contact page. |
| `USE_MOCK_DATA` | Shared | Optional | `false` | When set to `true`, forces the app to use local mock data (`lib/data/mock-data.ts`) instead of querying Sanity CMS. In production this also requires `ALLOW_PRODUCTION_MOCK_DATA=true`. |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Client & Server | **Required in production** | - | Your Sanity project ID (from [Sanity Manage](https://manage.sanity.io)). Placeholder values are rejected. |
| `NEXT_PUBLIC_SANITY_DATASET` | Client & Server | Recommended in production | `development` (dev) / `production` (prod) | Sanity dataset name (`development` or `production`). |
| `NEXT_PUBLIC_SANITY_API_VERSION` | Client & Server | Optional | `2026-03-01` | Sanity API version date (`YYYY-MM-DD`). |
| `SANITY_API_WRITE_TOKEN` | Server Only | Required in production | - | Secret Sanity write token (with Create/Update/Delete permissions) for dataset seeding and community report submissions. Without it, `/api/health` reports `degraded`. |
| `ALLOW_PRODUCTION_MOCK_DATA` | Server Only | Optional | `false` | Escape hatch for intentional demo/staging builds. Production rejects `USE_MOCK_DATA=true` unless this is also `true`; never enable it on the public site. |
| `SANITY_API_READ_TOKEN` | Server Only | Optional | - | Optional read token for fetching draft documents or private datasets. |
| `SANITY_API_TOKEN` | Server Only / CI | Optional | - | Alias accepted by the Sanity client and the release workflow wherever `SANITY_API_WRITE_TOKEN` / `SANITY_API_READ_TOKEN` apply. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Server Only | Optional | - | Shared store for API rate limiting. Set both or neither: with neither the limiter stays in memory (per process), which drifts on serverless or multi-instance deploys. |
| `SANITY_STAGING_PROJECT_ID` | CI Secret | Optional | - | Staging Sanity project ID used by the integration smoke test. The test is skipped when this or `SANITY_STAGING_API_TOKEN` is missing. |
| `SANITY_STAGING_DATASET` | CI Secret | Optional | `staging` | Staging dataset name queried by the integration smoke test. |
| `SANITY_STAGING_API_TOKEN` | CI Secret | Optional | - | Read token for the staging dataset used by the integration smoke test. |
| `SANITY_STAGING_MIN_BREWERIES` | CI Variable | Optional | `5` | Minimum brewery documents expected by the integration smoke test. |
| `SANITY_STAGING_MIN_TRAILS` | CI Variable | Optional | `3` | Minimum trail documents expected by the integration smoke test. |
| `SANITY_STAGING_MIN_GUIDES` | CI Variable | Optional | `4` | Minimum guide documents expected by the integration smoke test. |
| `SANITY_REVALIDATE_SECRET` | Server Only | Optional | - | Secret token for authenticating Sanity On-Demand Webhook Revalidation (`/api/revalidate`). |
| `NEXT_PUBLIC_MAP_TILE_URL` | Client & Server | Optional | `https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}.png` | Raster tile URL template for MapLibre GL JS. Must include `{z}/{x}/{y}`. Override this to switch providers (MapTiler, Stadia Maps, Protomaps, or self-hosted). |
| `NEXT_PUBLIC_MAP_TILE_KEY` | Client & Server | Required in production | - | API key for the tile provider. Stadia Maps permits keyless requests from localhost for development, but production deployments must set a key. Appended as `api_key` or substituted for a `{key}` placeholder in the URL. |
| `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION` | Client & Server | Optional | `© Stadia Maps © OpenMapTiles © OpenStreetMap contributors` | Attribution text rendered in the MapLibre attribution control. Keep the `© OpenStreetMap contributors` credit required by the provider. |
| `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_DSN` | Client & Server | Optional | - | Sentry DSN for error monitoring. Reporting is disabled when blank. |
| `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` | Build | Optional | - | Sentry organization, project, and auth token used to upload source maps during builds. |
| `NEXT_PUBLIC_ANALYTICS_DOMAIN` | Client | Optional | - | Site domain registered in Plausible, written as a bare host (`marylandbeeratlas.com`). It is sent as the tracker's `data-domain`; it is not the Plausible dashboard URL. Analytics and the consent banner stay off while it is blank. |
| `NEXT_PUBLIC_ANALYTICS_SCRIPT_URL` | Client | Optional | `https://plausible.io/js/script.js` | Location of the Plausible tracker. Point it at `https://<your-instance>/js/script.js` for self-hosted Plausible CE. Its origin is what the CSP allows for scripts and event requests, so the tracker and its `/api/event` endpoint must share one host. |
| `SEED_MODE` | Tooling | Optional | dataset-driven | `development` or `production`, overriding which dataset profile `scripts/seed-sanity.ts` seeds when the dataset name alone is ambiguous. |
| `DRY_RUN` | Tooling | Optional | `false` | `true` prints the seed plan without writing. Same as passing `--dry-run`. |
| `DISABLE_MOCK_FALLBACK` | Server Only | Optional | `false` | Forbids mock data as a fallback when Sanity fails. Set by the audit CLI so a broken CMS read can never be reported as a passing audit; leave it unset in normal deployments. |

> **Production requirement**: With `NODE_ENV=production` and `USE_MOCK_DATA=false`, the app validates configuration at startup. If `NEXT_PUBLIC_SANITY_PROJECT_ID` is missing or still a placeholder, startup fails and `GET /api/health` returns HTTP 503. Production also rejects `USE_MOCK_DATA=true` unless `ALLOW_PRODUCTION_MOCK_DATA=true` is set deliberately. The app will not silently serve mock breweries, trails, or guides.

> **Note on Map Tiles**: The app no longer loads tiles from `tile.openstreetmap.org`, whose usage policy does not permit public consumer apps at scale. Tile requests go to the provider configured by `NEXT_PUBLIC_MAP_TILE_URL` (Stadia Maps by default), with `© OpenStreetMap contributors` attribution preserved.

---

## Local Development Setup

### 1. Prerequisites
- Node.js 22.22.2 or higher (use `nvm use` to pick up the pinned version in `.nvmrc`)
- npm 10.x or higher

### 2. Installation
```bash
git clone https://github.com/cfrome77/maryland-beer-atlas.git
cd maryland-beer-atlas
npm install
```

### 3. Option A: Run Locally with Mock Data (Fastest Setup)
No API keys or CMS configuration required:

```bash
USE_MOCK_DATA=true npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Option B: Run Locally with Sanity CMS
1. Create a `.env.local` file with your Sanity credentials:
   ```env
   NEXT_PUBLIC_SANITY_PROJECT_ID=your_sanity_project_id
   NEXT_PUBLIC_SANITY_DATASET=development
   SANITY_API_WRITE_TOKEN=your_sanity_write_token
   USE_MOCK_DATA=false
   ```
2. Seed your Sanity `development` dataset with baseline documents (see below).
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
4. Access the embedded Sanity Studio at [http://localhost:3000/studio](http://localhost:3000/studio) to manage content.

---

## Sanity CMS Studio & Seeding Workflow

### Embedded Sanity Studio
The Sanity Studio is embedded directly within the Next.js App Router at `/studio` and takes over the whole viewport, without the public header, footer, or trip drawer. When running locally, open `http://localhost:3000/studio` to log in, view content structures, test GROQ queries with the Vision tool, and publish edits.

### Studio Access & Content Trust
Sanity Studio access **must be restricted to trusted editors**. Portable Text is rendered to HTML and, although attribute values and legacy HTML strings are escaped and sanitized, that defense only prevents markup injection. Anyone who can publish content can still control the editorial copy and links shown on the site. Grant Studio access through Sanity project members with the least privilege required, and review new editor invitations regularly.

### Dataset Seeding (`scripts/seed-sanity.ts`)
The repository includes an automated seed script that transforms canonical mock data into fully typed Sanity schema documents (`county`, `category`, `brewery`, `trail`, `guide`).

#### 1. Optional Images & Fallback Handling
Image fields in Sanity schemas (`brewery`, `guide`, `trail`) are configured as optional (`Rule.optional()`). During dataset seeding or Sanity Studio content entry, images are not required. When image asset references are omitted, the application automatically falls back to local repository assets (`public/images/brewery-placeholder.svg`), allowing images to be added or swapped at any time.

#### 2. Development vs. Production Seeding Modes
The seeding script supports mode separation to keep local development fast and focused:

- **Development Mode (`npm run seed:sanity:dev`)**: Seeds a curated, representative subset of data (top featured breweries spanning all Maryland regions, along with matching trails and guides) to keep local datasets lightweight.
- **Production Mode (`npm run seed:sanity:prod`)**: Seeds the complete statewide dataset of all known breweries, beer trails, and travel guides.
- **Limit Flag (`--limit=N`)**: Allows seeding an explicit maximum count of brewery documents (e.g., `--limit=5`).

```bash
# Seed development dataset (curated subset)
npm run seed:sanity:dev

# Seed production dataset (full dataset)
npm run seed:sanity:prod

# Verify production has every canonical brewery and expected county once
npm run verify:sanity:prod

# Dry-run validation mode (verifies schema documents without writing)
npm run seed:sanity:dev -- --dry-run
```

The seed is safe to re-run. Every document is staged with `createIfNotExists`, so an existing document is never replaced and editorial fields edited in Sanity Studio are preserved. A follow-up `patch` refreshes canonical fields on existing brewery, county, and category documents: brewery name, slug, brewery ID, postal code, latitude, longitude, and county reference; county name, slug, and region; category name, slug, and type. Trail and guide documents are never patched. Use the Studio to change editorial content.

`npm run verify:sanity:prod` fails when a canonical brewery or expected county document is missing, when a brewery or county appears in more than one document, when a brewery has a missing or dangling county reference, or when a brewery slug does not match the canonical directory. See [`docs/data-operations.md`](docs/data-operations.md) for the publish sequence.

#### 3. On-Demand Cache Revalidation (`/api/revalidate`)
To instantly revalidate static site pages when content is published in Sanity Studio (without waiting for the 60s ISR background window):
1. In [Sanity Manage](https://manage.sanity.io), navigate to **API** -> **Webhooks**.
2. Add a new Webhook targeting `<NEXT_PUBLIC_SITE_URL>/api/revalidate` (for example, `https://marylandbeeratlas.com/api/revalidate`).
3. Set Custom Header: `x-revalidate-secret: your_configured_secret_token`.
4. Set Projection: `{ "_type": _type, "slug": slug.current }`.

#### 4. Dataset Backup & Restore
To export or restore Sanity dataset snapshots:
```bash
# Export production dataset backup
npm run sanity:export production-backup.tar.gz

# Import backup snapshot into development dataset
npm run sanity:import production-backup.tar.gz development
```

---

## Data Quality & Pre-Release Auditing

Maryland Beer Atlas includes a CLI audit tool (`scripts/audit-brewery-data.ts`) to enforce high data quality across production records.

```bash
npm run audit:breweries
# or
npm run audit:data
```

### Audit Checks
- **Schema Validation**: Ensures all required domain fields and coordinates are present and valid.
- **Duplicate Detection**: Identifies matching brewery IDs, names, cities, or street addresses.
- **Proximity / Coordinate Check**: Flags taprooms located within 50 meters of each other for manual review.
- **Geographic Bounds**: Validates latitude/longitude fall within Maryland bounding coordinates.
- **Hours Integrity**: Flags missing or malformed 24h operating hours.
- **Verification Freshness**: Tracks data age using 90-day (`FRESH`), 180-day (`STALE`), and >180-day (`OUTDATED`) thresholds.
- **Contact & Media Info**: Audits missing website URLs, phone numbers, image assets, or social links.
- **Reference Integrity**: Verifies that all breweries referenced in trails and guides exist in the database.
- **Record Completeness Score**: Computes a 100-point score across 4 weighted categories (Mandatory Facts 40%, Hours & Status 20%, Verification & Freshness 20%, Curation 20%).

### Audit CLI Options
```bash
# Exit with code 1 if critical schema errors, duplicates, or broken references exist
npm run audit:breweries -- --strict

# Output structured JSON report for CI/CD pipelines
npm run audit:breweries -- --json

# Audit the bundled 125-record dataset without Sanity credentials
npm run audit:breweries -- --mock

# Deliberately skip the audit when Sanity is unconfigured (local use only)
npm run audit:breweries -- --allow-unconfigured
```

The production audit fails closed: a missing or placeholder `NEXT_PUBLIC_SANITY_PROJECT_ID`, an unreachable Sanity API, or an empty dataset exits non-zero. Do not pass `--allow-unconfigured` in CI or release scripts. See [`docs/data-operations.md`](docs/data-operations.md) for details.

### Social Link Enrichment

Directory records include `socialLinks` when a brewery's official site exposes them. To discover links from the remaining official websites:

```bash
# Preview proposals without changing the source data
npm run data:social -- --verbose

# Write high-confidence links, then regenerate the directory
npm run data:social -- --write
npm run data:breweries
```

The extractor reads JSON-LD `sameAs` values and footer anchors, rejects share buttons, post URLs, and unrelated accounts, and only accepts links whose handle matches the brewery name or website domain.

---

## Data Verification Cadence & Refresh Runbook

Operating status is re-checked every 30 days, operating hours every 90 days, and amenities every 180 days. The Data Operations Lead (repository maintainer) owns the schedule, with an on-call maintainer as backup. The cadence is defined in `lib/constants/data-verification.ts` and documented in [`docs/data-operations.md`](docs/data-operations.md).

Before a release, run the freshness gate:

```bash
npm run verify:freshness
```

It checks the canonical `lastVerified` and `verification.*.checkedAt` dates against the cadence and exits non-zero when a record is due. Refresh the dates after actually checking the source, then rerun the gate. The full before-launch and post-launch checklist, including backup and recovery steps, is in [`docs/data-operations.md`](docs/data-operations.md).

---

## Deployment & Launch Runbook

The production deployment procedure is documented in [`docs/deployment.md`](docs/deployment.md). The split between repository-enforced checks and production-only inputs is summarized in [`docs/launch-readiness.md`](docs/launch-readiness.md). The deployment runbook covers:

- Production domain and DNS, including the permanent `www` → apex redirect.
- Every `NEXT_PUBLIC_*` and server-only environment variable, including which values are baked in at build time.
- Sanity CORS origins (`sanity/deployment.ts`), the revalidation webhook, and dataset setup.
- Host configuration for a Node server or Vercel, including the `/api/health` check.
- The pre-deploy checks, go-live checklist (data seeded, health check green, legal pages live), and rollback procedure.
- The external-link audit that enforces `rel="noopener noreferrer"` on every `target="_blank"` anchor.

Before deploying, run the launch environment check against the production environment variables:

```bash
npm run verify:launch
```

After the deployment is live, run the public smoke checks:

```bash
npm run verify:launch -- --live
```

`--live` checks `/api/health`, `robots.txt`, `sitemap.xml`, the homepage canonical/OG tags, a brewery page, the 404 response, and the `www` redirect. Add `--strict` to fail on warnings.

---

## Map Engine & Spatial Architecture

### Map Engine & Tile Provider
- **Library**: MapLibre GL JS (`maplibre-gl` v6).
- **Tiles**: Production raster provider, Stadia Maps by default (`https://tiles.stadiamaps.com/tiles/alidade_smooth/{z}/{x}/{y}.png`). The tile URL, API key, and attribution are resolved centrally in `lib/utils/map-tiles.ts` from `NEXT_PUBLIC_MAP_TILE_URL`, `NEXT_PUBLIC_MAP_TILE_KEY`, and `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION`. Both `MapView` and `BreweryDetailMap` consume `createMapStyle()` so neither component hardcodes a tile server.
- **Attribution**: `© OpenStreetMap contributors` is always retained; the default attribution also credits Stadia Maps and OpenMapTiles.
- **Worker asset**: MapLibre's web worker is served from `public/maplibre-gl-worker.mjs`. `scripts/copy-maplibre-worker.mjs` copies it from the installed `maplibre-gl` package during `npm run dev` and `npm run build`, and `lib/utils/map-worker.ts` points MapLibre at it so the worker URL does not depend on the bundler resolving `import.meta.url`.
- **Content Security Policy**: `lib/security/headers.ts` derives the tile origin from `NEXT_PUBLIC_MAP_TILE_URL` and allows it in both `img-src` and `connect-src`, so switching providers only requires updating that variable.
- **Global Stylesheet**: `@import "maplibre-gl/dist/maplibre-gl.css";` loaded in `app/globals.css`.

### Marker Pin Stability Rules
To prevent visual jitter or displacement during zoom, pan, or hover interactions in MapLibre GL JS:
- Outer marker container DOM elements (`new maplibregl.Marker(el)`) have static positioning and zero CSS transitions or transforms.
- Hover states, scale transforms, and visual animations are applied strictly to inner child elements.
- Pulsing animations (e.g. `animate-ping`) on outer containers are prohibited.

### Map Fallback Handling
- **WebGL2 Context Check**: Component mounts synchronously test WebGL2 support. If WebGL2 is disabled or unsupported, a styled fallback banner (`AlertTriangle`) displays hardware acceleration troubleshooting steps.
- **Invalid Coordinates**: Locations with invalid coordinates (`NaN` or out-of-bounds) render fallback card UIs with plain-text addresses and direct Google Maps / Apple Maps directions links (`lib/utils/directions.ts`).

---

## Observability & Uptime Monitoring

### Error monitoring
Errors are reported to [Sentry](https://sentry.io) from `app/error.tsx`, `app/global-error.tsx`, and all API route error handlers. Set `NEXT_PUBLIC_SENTRY_DSN` (client) and `SENTRY_DSN` (server) to enable reporting. When no DSN is configured, monitoring is a no-op and the app keeps running normally.

Sentry is configured with minimized `dataCollection` (user info, cookies, headers, bodies, and query params disabled), no session replay, and no performance tracing by default. Set `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` / `SENTRY_TRACES_SAMPLE_RATE` to a value between `0` and `1` to sample traces.

### Analytics and consent
The site ships with Plausible wired up but switched off. Two client variables turn it on, and both are inlined at build time, so change them and redeploy (a local `next dev` restart is enough):

| Variable | Hosted (`plausible.io`) | Self-hosted (Plausible CE) |
|---|---|---|
| `NEXT_PUBLIC_ANALYTICS_DOMAIN` | The site you added in the dashboard, e.g. `marylandbeeratlas.com` | The same value: the domain you add to your instance |
| `NEXT_PUBLIC_ANALYTICS_SCRIPT_URL` | `https://plausible.io/js/script.js` (default) | `https://<your-instance>/js/script.js` |

The tracker is only fetched after a visitor chooses "Accept analytics" in the consent banner, and the choice is stored in local storage under `mba-analytics-consent`. Declining keeps analytics off. The [Privacy Policy](/privacy) renders the matching text: with no `NEXT_PUBLIC_ANALYTICS_DOMAIN` it states that no analytics loads and no banner appears, so policy and behaviour cannot drift apart.

`lib/security/headers.ts` derives the CSP `script-src` and `connect-src` entries from `NEXT_PUBLIC_ANALYTICS_SCRIPT_URL`, so a self-hosted instance works without editing the policy — as long as the tracker and its `/api/event` endpoint are served from the same origin. `/studio` is outside the public layout and never loads the tracker.

**Hosted setup**

1. Create a site in [plausible.io](https://plausible.io) with the domain you deploy to.
2. Set `NEXT_PUBLIC_ANALYTICS_DOMAIN` to that domain and redeploy.
3. Open the site, accept the banner, and confirm the visit shows up in the dashboard within a minute.

**Self-hosted setup (Plausible Community Edition, AGPL-3.0)**

1. Follow the [Community Edition quickstart](https://github.com/plausible/community-edition): Docker plus Compose, a CPU with SSE 4.2 or NEON, and about 2 GB of RAM for ClickHouse and Plausible.
2. Set `BASE_URL` to the public HTTPS origin you will serve (DNS must point at the server so the bundled Let's Encrypt certificate can be issued) and `SECRET_KEY_BASE` to at least 64 random bytes, then `docker compose up -d`.
3. Visit the instance, create the first user, and add the atlas domain as a site.
4. Set `NEXT_PUBLIC_ANALYTICS_SCRIPT_URL=https://<your-instance>/js/script.js` alongside `NEXT_PUBLIC_ANALYTICS_DOMAIN`, and redeploy.

Self-hosting moves backups, upgrades, bot filtering, and security patches onto you: there is no support contract and no shared bot list. Watch [releases](https://github.com/plausible/analytics/releases) and apply them, or use the hosted plan.

**Reading the numbers**

The Plausible dashboard is the admin view: only accounts on the instance can sign in, and nothing on the public site exposes stats. For numbers inside the product, add a private route or a Sanity Studio tool that queries the [Stats API](https://plausible.io/docs/stats-api) server-side with a server-only key, and never ship that key to the browser.

### Health endpoint
`GET /api/health` returns `200` with `{"status":"healthy"}` when the app is running and its content source is configured. A misconfigured production deployment returns `503`.

### Uptime alerting
`.github/workflows/uptime.yml` probes `/api/health` every 15 minutes. On failure it opens or updates a GitHub issue labeled `uptime-alert`, optionally posts to a webhook, and closes the issue automatically after recovery.

- Set the repository variable `HEALTHCHECK_URL` to the deployed health endpoint, for example `https://<your-domain>/api/health`. The workflow has no default domain: while the variable is unset it exits successfully with a summary notice and does not create alerts.
- Run the workflow manually with the `healthcheck_url` input to test a URL before saving it as a repository variable.
- Set the optional repository variable `UPTIME_ALERT_ASSIGNEE` to a GitHub username to assign new uptime alert issues to the on-call owner.
- Set the repository secret `UPTIME_ALERT_WEBHOOK_URL` to also send Slack-compatible (`text`) or Discord-compatible (`content`) alerts.

---

## Offline PWA & Service Worker

Craft beer trips often leave reliable mobile coverage behind. The app registers a root-scoped service worker (`public/sw.js`) from `ServiceWorkerRegistration` in the root layout. Registration is enabled automatically in production; development and E2E runs must opt in with `NEXT_PUBLIC_ENABLE_SERVICE_WORKER=true` so hot reloading is not cached.

### Cache strategy

| Request | Strategy | Cache |
| --- | --- | --- |
| App shell pages (`/`, `/breweries`, `/trails`, `/guides`, `/map`, `/offline`) | Precached during install | `maryland-beer-atlas-precache-*` |
| Navigations and Next.js RSC payloads | Network first, cached page fallback, then `/offline` | `maryland-beer-atlas-pages-*` |
| `/api/breweries` (Sanity-backed metadata) | Precached once, then network first with cached JSON fallback | `maryland-beer-atlas-api-*` |
| `/_next/static/*`, CSS, fonts, icons | Stale-while-revalidate | `maryland-beer-atlas-assets-*` |
| `/_next/image`, local images | Stale-while-revalidate | `maryland-beer-atlas-images-*` |
| Sanity CDN images | Stale-while-revalidate | `maryland-beer-atlas-images-*` |
| OpenStreetMap / Stadia map tiles | Cache first | `maryland-beer-atlas-tiles-*` |

Every HTML response is parsed for same-origin `/_next`, `/icons`, and `/images` references, which are cached alongside the page so a full offline reload can still load its styles, fonts, and client chunks. Cache writes are capped per cache and old `CACHE_VERSION` caches are deleted during activation.

### Saving an itinerary

Trail detail pages render a "Save trail for offline" button (`components/pwa/save-itinerary-button.tsx`). It posts a `CACHE_URLS` message to the active worker, which fetches and stores the trail page plus every brewery stop page, then replies over a `MessageChannel` when the save completes. The worker also exposes `SKIP_WAITING` for update activation.

### Offline UX

A small pre-paint script sets `data-connection` on `<html>` from `navigator.onLine` and keeps it current on `online`/`offline` events. CSS reveals the `OfflineIndicator` banner from that attribute, so the banner also works on cached pages that never hydrate. Unvisited pages fall back to `/offline`, which links to the cached brewery, trail, and map sections. Cached API requests that were never seen return `503` with `{ "offline": true }`.

### Verifying offline behavior

```bash
# Enable the worker while developing
NEXT_PUBLIC_ENABLE_SERVICE_WORKER=true USE_MOCK_DATA=true npm run dev

# Playwright mobile-viewport offline suite (network interception)
USE_MOCK_DATA=true npm run test:e2e -- --project=chromium --grep @offline
```

The E2E suite waits for `navigator.serviceWorker.ready`, warms the runtime caches, switches the browser context offline with `context.setOffline(true)`, and verifies that saved trail, brewery, and offline fallback pages still render.

---

## Testing & Quality Assurance

Maryland Beer Atlas uses a comprehensive testing strategy combining Vitest for unit & integration testing and Playwright for end-to-end (E2E) browser automation testing.

### 1. Vitest Unit & Integration Tests
```bash
# Run Vitest unit & integration test suite
npm test
```

### 2. Sanity Staging Integration Smoke Test
The integration smoke test exercises the production Sanity code path instead of mock data. It fetches breweries, trails, and guides from a staging dataset, resolves them through the Sanity repositories, and validates every record with the same Zod schemas used at runtime. The test is skipped automatically when staging credentials are absent.

```bash
# Requires SANITY_STAGING_PROJECT_ID and SANITY_STAGING_API_TOKEN
npm run test:integration
```

Set `SANITY_STAGING_DATASET` to choose the staging dataset (default `staging`). Expected document counts default to the `npm run seed:sanity:dev` subset and can be overridden with `SANITY_STAGING_MIN_BREWERIES`, `SANITY_STAGING_MIN_TRAILS`, and `SANITY_STAGING_MIN_GUIDES`. The scheduled `.github/workflows/sanity-smoke.yml` workflow runs this suite daily when the staging secrets are configured.

### 3. Playwright End-to-End (E2E) Testing
The Playwright E2E test suite validates critical interactive user flows across real browser instances in `tests/e2e`:
- **ZIP Code Proximity Search (`tests/e2e/zip-code-search.spec.ts`)**: Validates ZIP code input, distance radius selection, active search callouts, validation error handling, and clearing filters across `/breweries` and `/map`.
- **Beer Trail Filtering (`tests/e2e/trail-filtering.spec.ts`)**: Validates regional trail dropdown filtering on directory views, active trail layer toggling on the interactive map, and sequential itinerary stop navigation on `/trails` and `/trails/[slug]`.
- **Map Pin Interactions & Inspector Sync (`tests/e2e/map-interactions.spec.ts`)**: Validates MapLibre marker pin clicks, taproom popup rendering with directions links, and state synchronization between the matching breweries list and the RHS sidebar inspector panel.

```bash
# Install Playwright browser binaries
npx playwright install chromium

# Run all Playwright E2E tests headlessly
npm run test:e2e

# Run Playwright E2E tests in interactive UI mode
npx playwright test --ui

# Run a specific E2E test file
npx playwright test tests/e2e/zip-code-search.spec.ts
```

### 4. Page Object Models & Helper Fixtures
E2E tests follow the Page Object Model (POM) pattern to maintain clean, robust test code:
- `DirectoryPage` (`tests/e2e/pages/directory.page.ts`): Encapsulates search inputs, ZIP code proximity controls, filter dropdowns, and brewery card grid assertions.
- `MapPage` (`tests/e2e/pages/map.page.ts`): Encapsulates map filter controls, trail layer toggling, matching brewery list buttons, map pins, popups, and sidebar inspector panel assertions.

### 5. Code Quality & Build Checks
```bash
# Run ESLint linter
npm run lint

# Run TypeScript type check
npx tsc --noEmit

# Test production build compilation
USE_MOCK_DATA=true npm run build
```
