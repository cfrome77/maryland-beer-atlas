# Launch Readiness

This document separates what the repository already enforces from what still
requires production credentials, content access, or infrastructure. It also
records the optional/opt-in services so nothing assumes a live domain before
one exists.

## Already enforced by the repository

| Area | What is enforced | Where to verify |
|---|---|---|
| Production configuration | Missing or placeholder Sanity values abort production startup. `USE_MOCK_DATA=true` is rejected in production unless `ALLOW_PRODUCTION_MOCK_DATA=true`. | `instrumentation.ts`, `lib/config.ts` |
| Health reporting | `/api/health` reports `healthy`, `degraded`, or `unhealthy`, including mock-data use, Sanity/report-write configuration, and the rate-limit backend. | `app/api/health/route.ts` |
| Rate limiting | Redis-backed counters are shared when Upstash is configured; otherwise the limiter stays per-process. | `lib/utils/rate-limit.ts` |
| Security headers | CSP, HSTS, frame denial, MIME sniffing protection, referrer policy, and permissions policy are applied globally. | `lib/security/headers.ts`, `next.config.ts` |
| Launch environment check | `npm run verify:launch` checks required production values and common placeholder mistakes. | `scripts/verify-launch-readiness.ts` |
| Live smoke checks | `npm run verify:launch -- --live` checks health, robots, sitemap, canonical/OG tags, a brewery page, the 404 response, and the `www` redirect. | `scripts/verify-launch-readiness.ts` |
| Data audits | CI runs the strict bundled-data audit. Production mode fails closed when Sanity is unconfigured or empty. | `.github/workflows/ci.yml`, `lib/validations/quality.ts` |
| Freshness | `npm run verify:freshness` checks every canonical record against the verification cadence. | `scripts/check-data-freshness.ts` |
| Sanity seed safety | Seeding uses `createIfNotExists` and preserves editorial fields, including images. | `docs/data-operations.md` |
| Images | Curated images are guarded by a test; SVG placeholders are not emitted as social images. | `lib/data/__tests__/curated-images.test.ts`, `lib/utils/og-image.ts` |
| Accessibility | Critical and serious axe violations fail the Playwright accessibility suite across 13 public pages. | `tests/e2e/a11y.spec.ts` |
| Listing freshness | Home, directory, map, trails, and guides revalidate every 60 seconds. | `app/*/page.tsx` |
| Offline/PWA | The manifest and offline page are present; production registers the service worker automatically. | `app/manifest.ts`, `lib/pwa/service-worker.ts` |
| SEO assets | `robots.txt`, `sitemap.xml`, canonical URLs, JSON-LD, and dynamic OG images are generated from `NEXT_PUBLIC_SITE_URL`. | `app/robots.ts`, `app/sitemap.ts`, `lib/seo/brand.ts` |
| Analytics | Vercel Web Analytics and Speed Insights mount only when `VERCEL=1`; Umami events load only with `NEXT_PUBLIC_UMAMI_WEBSITE_ID`, and the CSP opens for that origin only in that case. Tests cover both gates. | `components/analytics/`, `lib/security/headers.ts` |
| Uptime monitoring | The workflow is opt-in. With no `HEALTHCHECK_URL`, it exits successfully and does not probe a placeholder domain. | `.github/workflows/uptime.yml` |

## Production-only checklist

### 1. Environment variables

Required for a public production deployment:

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | The deployed HTTPS origin. Used for canonical links, sitemap, robots, Open Graph, and JSON-LD. |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Real Sanity project ID, not a placeholder. |
| `NEXT_PUBLIC_SANITY_DATASET` | `production`. |
| `NEXT_PUBLIC_CONTACT_EMAIL` / `NEXT_PUBLIC_PRIVACY_EMAIL` | Public mailboxes shown on the legal pages. Empty by default (the pages then link to GitHub issues); set them to addresses you actually monitor once the domain exists. |
| `NEXT_PUBLIC_GITHUB_URL` | Repository link shown on the contact page. |
| `SANITY_API_WRITE_TOKEN` | Required for community report submissions. |
| `NEXT_PUBLIC_MAP_TILE_KEY` | Production map tile provider key. |
| `USE_MOCK_DATA` | `false`. |
| `ALLOW_PRODUCTION_MOCK_DATA` | Unset or `false`. |

Optional or deployment-specific:

| Variable | Notes |
|---|---|
| `SANITY_REVALIDATE_SECRET` | Enables the Sanity revalidation webhook. Without it the endpoint returns 503. |
| `NEXT_PUBLIC_ENABLE_SERVICE_WORKER` | Development/E2E only. Production registers the service worker automatically. |
| `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_DSN` | Enables error reporting. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Required for shared rate limits on multiple instances. |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` / `NEXT_PUBLIC_UMAMI_SCRIPT_URL` | Optional. Enables cookieless interaction events (`outbound`, `trail-add`, `filter`, `search-empty`). Unset loads nothing and keeps the CSP closed to the Umami origin. |
| Vercel Analytics and Speed Insights | Optional. Enable both in the Vercel dashboard; they need no environment variables and are cookieless, so no consent banner appears. |
| `HEALTHCHECK_URL` | GitHub repository variable. Set only after a deployed health endpoint exists. |
| `UPTIME_ALERT_ASSIGNEE` | Optional GitHub username that owns uptime alert issues. |
| `UPTIME_ALERT_WEBHOOK_URL` | Optional Slack- or Discord-compatible alert webhook. |

### 2. Sanity production content

1. Seed the production dataset.
2. Apply the curated beer/brewing images in Sanity. The seed preserves editorial
   content, so image changes in `lib/data/mock-data.ts` do not overwrite
   production images automatically.
3. Add the apex and `www` origins to Sanity CORS.
4. Point the Sanity revalidation webhook at `/api/revalidate` with the configured
   secret.

### 3. Domain and deployment URL

DNS, TLS, and the `www` → apex redirect are required only once a domain exists.
Before then, deploy to the host's preview URL and set `NEXT_PUBLIC_SITE_URL` to
that HTTPS origin so canonicals and sitemap entries are correct for the preview.

The uptime workflow does not assume a domain. Leave `HEALTHCHECK_URL` unset until
the site is reachable, then set it to the deployed `/api/health` URL. To test a
URL first, run the workflow manually with the `healthcheck_url` input.

### 4. Live verification

After deployment:

```bash
npm run verify:sanity:prod
npm run verify:launch -- --live --strict
```

Confirm `/api/health` returns `"status":"healthy"`, `"mockData":false`,
`"sanityConfigured":true`, `"reportWritesConfigured":true`, and
`"rateLimitBackend":"shared"` when multiple instances are running.

### 5. Data-quality review

Run `npm run audit:data -- --strict` (or `--mock` without Sanity credentials)
and review non-blocking findings. The categories to expect are:

- Contact gaps: breweries with no discoverable social links or missing phone
  numbers. Re-run `npm run data:social -- --verbose`, then `--write`.
- Re-verification flags: records marked unverified, needs review, or stale.
  Confirm the source and update `lastVerified` only after checking.
- Closed, inactive, or relocating breweries: confirm the status notes are
  intentional and the status badge is correct.
- Co-located breweries: distinct breweries at the same address are reported as
  informational, not duplicates.

A launch-audit snapshot from 2026-12-22 found 22 breweries without discoverable
social links, 2 records flagged for re-verification, 9 closed/inactive records,
and one intentional co-located pair. Heavy Seas was re-verified against its
official taproom page during this pass. Re-run the audit for current counts.

### 6. Operations

- Record a rollback deployment or commit.
- Configure Sanity backups and test an export.
- Assign ownership for uptime alerts, error monitoring, and data corrections.
  Set `UPTIME_ALERT_ASSIGNEE` to the uptime owner; configure Sentry alert
  recipients in Sentry itself.
- Set `HEALTHCHECK_URL` only after the health endpoint is live.

## Related documents

- [`docs/deployment.md`](./deployment.md) — full deployment runbook and go-live checklist.
- [`docs/data-operations.md`](./data-operations.md) — verification cadence, seed safety, and recovery.
- [`README.md`](../README.md) — local development, health endpoint, uptime, and PWA behavior.
