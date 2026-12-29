# Deployment & Launch Runbook

This runbook is the operational procedure for taking Maryland Beer Atlas from a
green `main` branch to a healthy production deployment. It covers the production
domain, DNS, the `www` ↔ apex redirect, environment variables, Sanity CORS
origins, host configuration, the go-live checklist, and rollback.

Related documents:

- [Launch readiness](./launch-readiness.md): repository-enforced checks, production-only inputs, and opt-in services.
- [Data operations runbook](./data-operations.md): verification cadence, seeding, backup, and recovery.
- [README](../README.md): architecture, local setup, and environment variable reference.
- [`.env.example`](../.env.example): canonical list of environment variables.

## 1. Production topology

| Component | Production configuration |
|---|---|
| Application | Next.js 16 App Router, React 19, Node.js 22.22.2+ (`package.json` `engines`, `.nvmrc`) |
| Package manager | npm 10+ |
| Content | Sanity CMS, dataset `production`; the Studio is embedded at `/studio` |
| Canonical origin | `https://marylandbeeratlas.com` (apex) |
| Redirected origin | `https://www.marylandbeeratlas.com` → apex, permanent redirect |
| Health endpoint | `GET /api/health` |
| Build output | Standard Next.js server (`next build` + `next start`) |

The app is stateless. It does not need a database or persistent disk: canonical
brewery facts live in the repository and editorial content lives in Sanity. The
public API rate limiter uses Upstash Redis when `UPSTASH_REDIS_REST_URL` and
`UPSTASH_REDIS_REST_TOKEN` are set; otherwise it falls back to an in-memory
limiter scoped to one server process (`lib/utils/rate-limit.ts`). Set both
variables when running multiple instances or serverless functions.

## 2. Production domain and DNS

A domain is not required to deploy a preview. Until one is purchased, use the
host's HTTPS preview URL as `NEXT_PUBLIC_SITE_URL` and skip the DNS, TLS, and
`www` redirect steps below. Replace `marylandbeeratlas.com` with the actual
domain once it exists.

The canonical host is the apex domain. `NEXT_PUBLIC_SITE_URL` must match it
because it drives canonical links, `sitemap.xml`, `robots.txt`, Open Graph URLs,
JSON-LD, and the expected Sanity CORS origins.

1. Point the apex record at the host:

   | Type | Name | Value |
   |---|---|---|
   | `A` / `ALIAS` / `ANAME` | `@` | Host-provided apex target or IPv4 address |
   | `CNAME` | `www` | Host-provided `www` target |

   Use `ALIAS`/`ANAME` when the host requires it; do not use a bare `CNAME` on
   the apex unless the DNS provider supports flattening.

2. Issue or attach a TLS certificate that covers **both**
   `marylandbeeratlas.com` and `www.marylandbeeratlas.com`.

3. Set the production environment variable:

   ```bash
   NEXT_PUBLIC_SITE_URL=https://marylandbeeratlas.com
   ```

   Do not include a trailing slash. `lib/seo/brand.ts` normalizes the value to
   its origin, but the canonical value should already be clean.

4. Verify DNS and TLS:

   ```bash
   dig +short marylandbeeratlas.com
   dig +short www.marylandbeeratlas.com
   curl -sI https://marylandbeeratlas.com | head -n 1
   openssl s_client -connect marylandbeeratlas.com:443 \
     -servername marylandbeeratlas.com </dev/null 2>/dev/null \
     | openssl x509 -noout -subject -issuer -dates
   ```

## 3. `www` ↔ apex redirect

Production serves one canonical origin, the apex. Requests to `www` must return
a **permanent** redirect (308) to the same path and query string on the apex.
This keeps HSTS, cookies, canonical URLs, and analytics consistent.

### Host or CDN configuration (preferred)

Configure the redirect at the host or CDN so it happens before the Next.js
application. Examples:

**Vercel** — add both domains under **Project → Settings → Domains**, then set
`www.marylandbeeratlas.com` to redirect to `marylandbeeratlas.com`. Vercel
preserves the path and issues a permanent redirect.

If the project uses repository-managed redirects, this `vercel.json` snippet is
equivalent:

```json
{
  "redirects": [
    {
      "source": "/:path*",
      "has": [{ "type": "host", "value": "www.marylandbeeratlas.com" }],
      "destination": "https://marylandbeeratlas.com/:path*",
      "permanent": true
    }
  ]
}
```

**Nginx** — add a `www` server block:

```nginx
server {
  listen 443 ssl;
  server_name www.marylandbeeratlas.com;
  return 308 https://marylandbeeratlas.com$request_uri;
}
```

Do not configure the reverse redirect (apex → `www`) as well. One canonical
direction only.

### Verify

```bash
curl -sI https://www.marylandbeeratlas.com/breweries | grep -Ei '^(HTTP|location)'
# Expect: HTTP/... 308 and Location: https://marylandbeeratlas.com/breweries

curl -sI https://marylandbeeratlas.com/breweries | head -n 1
# Expect: HTTP/... 200
```

## 4. Environment variables

`NEXT_PUBLIC_*` values are inlined into the client bundle at **build time**. Set
or change them before `npm run build`, then redeploy. Server-only values are read
at **runtime**, but changing them still requires a restart or redeploy.

### Required in production

| Variable | Scope | Value / notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Client & server | Deployed HTTPS origin. Use the host preview URL until a domain exists; replace the example `https://marylandbeeratlas.com` with the real origin. |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Client & server | Real Sanity project ID. Placeholder values fail startup validation. |
| `NEXT_PUBLIC_SANITY_DATASET` | Client & server | `production` |
| `USE_MOCK_DATA` | Server | `false`. Production rejects `true` unless `ALLOW_PRODUCTION_MOCK_DATA=true`. |
| `ALLOW_PRODUCTION_MOCK_DATA` | Server | `false`. Escape hatch for intentional demo/staging builds only; never enable on the public site. |
| `NEXT_PUBLIC_MAP_TILE_KEY` | Client & server | Production tile provider key. Stadia Maps only allows keyless requests from localhost, and startup logs a warning when it is missing. |
| `SANITY_API_WRITE_TOKEN` | Server only | Required for community report submissions. Without it, `/api/health` reports `degraded` and report writes fail. |

### Optional or feature-specific

| Variable | Scope | Notes |
|---|---|---|
| `NEXT_PUBLIC_SANITY_API_VERSION` | Client & server | Defaults to `2026-03-01`. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Client & server | Public general-contact address. Unset by default; the legal pages link to the GitHub issue tracker until you publish a mailbox you monitor. |
| `NEXT_PUBLIC_PRIVACY_EMAIL` | Client & server | Public privacy-request address. Unset by default; the legal pages link to the GitHub issue tracker until you publish a mailbox you monitor. |
| `NEXT_PUBLIC_GITHUB_URL` | Client & server | Repository link shown on the contact page. Defaults to `https://github.com/cfrome77/maryland-beer-atlas`. |
| `SANITY_API_READ_TOKEN` | Server only | Required only for private datasets or draft previews. |
| `SANITY_API_TOKEN` | Server only / CI | Alias recognized by the Sanity client and seed scripts. The release workflow uses it for audits. |
| `SANITY_REVALIDATE_SECRET` | Server only | Shared secret for `POST /api/revalidate`. Production returns 503 when unset. |
| `NEXT_PUBLIC_MAP_TILE_URL` | Client & server | Defaults to Stadia Maps `alidade_smooth` raster tiles. Must include `{z}/{x}/{y}`. The CSP allows this URL's origin for map tiles. |
| `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION` | Client & server | Keep `© OpenStreetMap contributors`. |
| `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_DSN` | Client & server | Enables Sentry reporting. Leave blank to disable. |
| `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` | Build | Uploads source maps during the build. |
| `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` / `SENTRY_TRACES_SAMPLE_RATE` | Client & server | `0`–`1`, defaults to `0`. |
| `NEXT_PUBLIC_ENABLE_SERVICE_WORKER` | Client | Optional. Production registers the service worker automatically. Set to `true` only for development or E2E runs that need offline behavior. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Server | Optional. Set both to share rate-limit counters across instances or serverless functions. Without them the limiter is per-process. |
| `DISABLE_MOCK_FALLBACK` | Server | `true` forbids mock data as a fallback when Sanity fails. The audit CLI sets it; leave unset on the deployed site. |
| `SEED_MODE` / `DRY_RUN` | Tooling | Seed-script only: `SEED_MODE=development|production` overrides the dataset-driven profile, `DRY_RUN=true` prints the plan without writing. |

### Analytics (Vercel Web Analytics)

Nothing to configure beyond the dashboard.

1. Open the Vercel project and click **Enable** under **Analytics** and under
   **Speed Insights**.
2. Deploy. `components/analytics/site-analytics.tsx` loads the script whenever
   `VERCEL=1`, which Vercel sets automatically.

It is cookieless, so no consent banner and no cookie policy changes are needed
beyond naming Vercel as a provider, which the privacy page already does. Hobby
includes 50,000 events a month with no overage billing. `docs/analytics.md` has
the verification steps.

### Interaction events (Umami, optional)

Set `NEXT_PUBLIC_UMAMI_WEBSITE_ID` to the website ID from `cloud.umami.is` to
count outbound clicks, trail adds, directory filters, and empty searches. Leave
it unset and nothing loads. `NEXT_PUBLIC_UMAMI_SCRIPT_URL` overrides the script
location for a self-hosted instance. The CSP opens for that origin
automatically, so no header edits are needed.

### Google Search Console

Free, no script, and it answers the question pageviews cannot: what people
searched before they arrived.

1. Add the site as a **Domain** property and verify with the DNS TXT record.
   That covers `marylandbeeratlas.com` and `www` in one step and needs no code.
   If you would rather use the HTML-tag method, copy the token into
   `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` and redeploy; `app/layout.tsx` renders
   it as `<meta name="google-site-verification">`.
2. Submit `https://marylandbeeratlas.com/sitemap.xml`. `robots.txt` already
   advertises it, and the sitemap is generated from Sanity on every build.
3. Check three reports monthly: **Performance → Queries** (what people search),
   **Pages → Not indexed** (routes Google declined, usually thin or duplicate
   content), and **Experience → Core Web Vitals** (the map pages are the ones to
   watch).

Search Console data lags two to three days and covers Google only. Treat it as
demand data, not traffic data.

### CI-only staging variables

These are used by `npm run test:integration` and the scheduled
`Sanity Staging Integration Smoke Test` workflow. Do not set them on the
production application host.

| Variable | Notes |
|---|---|
| `SANITY_STAGING_PROJECT_ID` | Staging project ID. |
| `SANITY_STAGING_DATASET` | Defaults to `staging`. |
| `SANITY_STAGING_API_TOKEN` | Read token for the staging dataset. |
| `SANITY_STAGING_MIN_BREWERIES` | Defaults to `5`. |
| `SANITY_STAGING_MIN_TRAILS` | Defaults to `3`. |
| `SANITY_STAGING_MIN_GUIDES` | Defaults to `4`. |

### GitHub repository configuration

| Name | Type | Purpose |
|---|---|---|
| `HEALTHCHECK_URL` | Repository variable | Optional. Deployed health endpoint, for example `https://<your-domain>/api/health`. The uptime workflow has no default URL: when this is unset it exits successfully without probing or alerting. Set it after deployment, or pass `healthcheck_url` to a manual workflow run. |
| `UPTIME_ALERT_ASSIGNEE` | Repository variable | Optional GitHub username that receives new uptime alert issues. Leave unset to keep alerts unassigned. |
| `UPTIME_ALERT_WEBHOOK_URL` | Repository secret | Optional Slack- or Discord-compatible alert webhook. |

Store secrets in the host's encrypted environment settings, never in the
repository. The production startup check in `instrumentation.ts` calls
`assertProductionConfig()`; a missing or placeholder Sanity project ID aborts
startup instead of serving mock content. Production also rejects
`USE_MOCK_DATA=true` unless `ALLOW_PRODUCTION_MOCK_DATA=true` is set for an
intentional demo deployment.

## 5. Sanity CORS origins

Sanity Studio and client API requests need explicit CORS origins. The expected
origins are defined in [`sanity/deployment.ts`](../sanity/deployment.ts) and
derived from `NEXT_PUBLIC_SITE_URL`:

- `http://localhost:3000`
- `http://127.0.0.1:3000`
- `https://marylandbeeratlas.com`
- `https://www.marylandbeeratlas.com`

In **Sanity Manage → Project → API → CORS origins**:

1. Add `https://marylandbeeratlas.com` and allow credentials so editors can sign
   in to the embedded Studio at `/studio`.
2. Add `https://www.marylandbeeratlas.com` and allow credentials. The `www`
   host redirects to the apex, but keeping the origin registered prevents
   failures during redirect and preview testing.
3. Add `http://localhost:3000` and `http://127.0.0.1:3000` for local development
   only. Remove any stale preview or old custom-domain origins.
4. Confirm the dataset in Sanity is named `production` and that the production
   read token (if the dataset is private) is set as `SANITY_API_READ_TOKEN`.

If the production domain changes, update `NEXT_PUBLIC_SITE_URL`, update the CORS
origins in Sanity Manage, and rerun the configuration tests:

```bash
npx vitest run lib/sanity/schemas/__tests__/sanity-config-and-seeding.test.ts
```

### On-demand revalidation webhook

In **Sanity Manage → Project → API → Webhooks**, create a webhook:

- URL: `https://marylandbeeratlas.com/api/revalidate`
- Method: `POST`
- Header: `x-revalidate-secret: <SANITY_REVALIDATE_SECRET>`
- Projection: `{ "_type": _type, "slug": slug.current }`

Then verify the endpoint rejects unauthenticated calls:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -X POST \
  https://marylandbeeratlas.com/api/revalidate
# Expect: 401 when SANITY_REVALIDATE_SECRET is configured
```

## 6. Host configuration

### Any Node host

1. Use Node.js 22.22.2 or newer and npm 10 or newer.
2. Set all required environment variables before building.
3. Install and build:

   ```bash
   npm ci
   npm run build
   ```

4. Start the server:

   ```bash
   npm start
   ```

   `next start` listens on `PORT` (default `3000`). Configure the host to route
   public traffic to that port.

5. Configure the platform health check to `GET /api/health` and expect HTTP 200
   with `"status":"healthy"`. A `degraded` status means the app is serving
   requests but mock data is active, Sanity is unconfigured, or report writes
   have no token.
6. Forward `X-Forwarded-Proto: https` (or the host equivalent) and terminate TLS
   at the load balancer or reverse proxy. The app sets HSTS, CSP, and the other
   hardening headers in `next.config.ts`.
7. Do not cache `/api/health`; the route already sends `Cache-Control: no-store`.

A minimal systemd unit for a self-managed host:

```ini
[Unit]
Description=Maryland Beer Atlas
After=network.target

[Service]
Type=simple
User=marylandbeer
WorkingDirectory=/srv/maryland-beer-atlas
EnvironmentFile=/etc/maryland-beer-atlas.env
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=5
Environment=NODE_ENV=production
Environment=PORT=3000

[Install]
WantedBy=multi-user.target
```

### Vercel

1. Import the GitHub repository as a Next.js project.
2. Select Node.js 22.x.
3. Install command: `npm ci`. Build command: `npm run build`.
4. Add every variable from section 4 to the Production environment.
5. Add both custom domains and configure `www` to redirect to the apex
   (section 3).
6. Deploy. Vercel provides instant rollback to any previous deployment.

## 7. Release procedure

Run these steps from a clean `main` checkout.

### Pre-deploy checks

```bash
npm ci
npx tsc --noEmit
npm run lint
npm run test
npm run verify:launch
USE_MOCK_DATA=true npm run build
```

`npm run verify:launch` reads the production environment and fails on missing
credentials, placeholder Sanity values, an `http` or localhost site URL, or mock
data without the explicit escape hatch. It does not contact production.

The CI pipeline (`.github/workflows/ci.yml`) runs the same typecheck, lint, unit
test, E2E, accessibility, and build jobs. Do not deploy a red `main`.

### Release quality gate

`.github/workflows/release.yml` runs on `v*` tag pushes, before a GitHub release
is published. Push the tag, wait for the strict production data audit and
dependency audit to pass, then publish the release or promote the deployment.
Do not publish first and audit afterward.

### Prepare production content

Follow [`docs/data-operations.md`](./data-operations.md) for the full data
procedure. At minimum:

```bash
npm run verify:freshness
npm run audit:data -- --strict
npm run sanity:export production-backup.tar.gz
npm run seed:sanity:prod
npm run verify:sanity:prod
```

The seed creates missing documents with `createIfNotExists` and refreshes
canonical identity, location, and county fields on existing documents. It never
replaces a document and never overwrites editorial content. `verify:sanity:prod`
fails when a canonical brewery or expected county document is missing or
duplicated. Because the seed preserves editorial content, image changes in
`lib/data/mock-data.ts` must also be applied to the matching production Sanity
documents (Studio or a one-off patch) before launch.

### Deploy and verify

1. Deploy the built application or promote the new deployment.
2. Confirm the health endpoint:

   ```bash
   curl -fsS https://marylandbeeratlas.com/api/health | jq .
   ```

   Expect HTTP 200, `"status":"healthy"`, `"mockData":false`,
   `"sanityConfigured":true`, `"reportWritesConfigured":true`, and non-zero
   brewery, trail, and guide counts. `degraded` is not launch-ready.

3. Smoke-test the primary routes:

   ```bash
   for path in / /breweries /map /trails /guides /studio; do
     printf '%s ' "$path"
     curl -s -o /dev/null -w '%{http_code}\n' "https://marylandbeeratlas.com$path"
   done
   ```

4. Run the automated public smoke checks:

   ```bash
   npm run verify:launch -- --live
   ```

   This checks the health endpoint, `robots.txt`, `sitemap.xml`, homepage
   canonical and Open Graph tags, a brewery page, the 404 response, and the
   `www` redirect. Add `--strict` to treat warnings as failures.

5. Confirm `robots.txt` and `sitemap.xml` use the apex origin:

   ```bash
   curl -fsS https://marylandbeeratlas.com/robots.txt
   curl -fsS https://marylandbeeratlas.com/sitemap.xml | head
   ```

## 8. Go-live checklist

Copy this checklist into the release notes and check every item.

- [ ] `main` is green in CI: typecheck, lint, unit tests, E2E, accessibility, build.
- [ ] Production DNS resolves for the apex and `www`.
- [ ] TLS certificate is valid for both `marylandbeeratlas.com` and `www.marylandbeeratlas.com`.
- [ ] `https://www.marylandbeeratlas.com/<path>` returns a permanent redirect to the apex and preserves the path.
- [ ] All required environment variables are set; no placeholder Sanity project ID remains.
- [ ] `USE_MOCK_DATA` is `false` and `ALLOW_PRODUCTION_MOCK_DATA` is unset or `false`.
- [ ] `SANITY_API_WRITE_TOKEN` is set so community report submissions work.
- [ ] Production Sanity dataset is seeded and contains the expected breweries, trails, and guides.
- [ ] Production brewery images were refreshed in Sanity after the stock-photo curation pass.
- [ ] `npm run verify:sanity:prod` reports every canonical brewery and expected county exactly once.
- [ ] `npm run verify:freshness` and `npm run audit:data -- --strict` pass.
- [ ] Sanity CORS origins include the apex and `www` hosts; stale origins are removed.
- [ ] Sanity revalidation webhook points at `/api/revalidate` with the configured secret.
- [ ] `GET /api/health` returns HTTP 200 with `"status":"healthy"` and non-zero record counts.
- [ ] On a multi-instance host, `/api/health` reports `"rateLimitBackend":"shared"`.
- [ ] `npx playwright test --project=chromium` passes, including the strict critical/serious accessibility checks.
- [ ] `npm run verify:launch -- --live` passes (or every warning is reviewed).
- [ ] After deployment, set `HEALTHCHECK_URL` to the live health endpoint. The uptime workflow skips cleanly until then and does not assume a domain.
- [ ] Set `UPTIME_ALERT_ASSIGNEE` to the GitHub username that owns uptime alerts, or document why alerts stay unassigned.
- [ ] Legal pages are live and return HTTP 200: `/about`, `/contact`, `/privacy`, `/terms`.
- [ ] `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_PRIVACY_EMAIL`, and `NEXT_PUBLIC_GITHUB_URL` point to real, monitored destinations.
- [ ] Footer links to About, Contact, Privacy Policy, and Terms of Use work.
- [ ] `robots.txt` and `sitemap.xml` reference the apex origin and disallow `/api/` and `/studio`.
- [ ] Map tiles load in production with `NEXT_PUBLIC_MAP_TILE_KEY` and retain OpenStreetMap attribution.
- [ ] Sentry is either intentionally configured or intentionally disabled, Vercel **Analytics** and **Speed Insights** are enabled in the project dashboard, and `NEXT_PUBLIC_UMAMI_WEBSITE_ID` is either set (events counted) or deliberately blank.
- [ ] The external-link audit passes (no `target="_blank"` without `rel="noopener noreferrer"`):

  ```bash
  npx vitest run tests/external-links.test.ts
  ```

- [ ] A rollback target (previous deployment or previous commit) is recorded.

## 9. Rollback

Choose the smallest rollback that fixes the problem.

### Application rollback

- **Vercel**: open **Deployments**, select the last known-good deployment, and
  promote it to Production.
- **Self-managed host**: redeploy the previous commit or image, then restart the
  service and confirm `/api/health`.

Because `NEXT_PUBLIC_*` values are baked into the build, reverting an environment
variable also requires a rebuild or redeploy.

### Content rollback

- Revert the specific documents in Sanity Studio, then trigger `/api/revalidate`
  or wait for the 60-second ISR window.
- For a bad seed or bulk edit, restore the export taken before the change:

  ```bash
  npm run sanity:import production-backup.tar.gz production
  ```

  Review the import prompt carefully. The export is the recovery point; take a
  fresh export before any destructive content operation.

### Configuration rollback

1. Revert the changed environment variable in the host settings.
2. Redeploy so build-time values are regenerated.
3. Re-run the health check and the smoke-test routes.

### After any rollback

```bash
curl -fsS https://marylandbeeratlas.com/api/health | jq .
```

Confirm HTTP 200, `"status":"healthy"`, and expected record counts. The uptime
workflow closes open `uptime-alert` issues automatically after recovery.

## 10. External link audit

Every anchor that opens a new tab must include both `noopener` and `noreferrer`
in `rel`. The regression test in `tests/external-links.test.ts` scans `app/`,
`components/`, `lib/`, `sanity/`, and `scripts/` for `target="_blank"` anchors and
fails when `rel="noopener noreferrer"` is missing.

Run it locally with:

```bash
npx vitest run tests/external-links.test.ts
```

To inspect the links manually:

```bash
grep -rn -A3 'target="_blank"' app components lib sanity scripts
```
