# Analytics runbook

Analytics is part of this application. There is no Umami, Plausible, GoatCounter,
or any other tracker: the browser posts a pageview to the site's own endpoint,
and the endpoint writes daily counters into the Sanity dataset the site already
uses for content. Nothing new to sign up for, nothing new to host, and no
third-party script for an ad blocker to recognise.

## How the pieces fit

1. `components/analytics/privacy-analytics.tsx` renders the consent banner. Once
   a visitor accepts, it beacons `{ path, referrer }` to `/api/analytics/collect`
   on mount and on every client-side navigation.
2. `app/api/analytics/collect/route.ts` validates the request, drops bots and
   excluded paths, hashes the visitor, and hands the record to the store after
   the response is sent.
3. `lib/analytics/sanity-store.ts` increments counters on one Sanity document per
   UTC day, `analytics.day.YYYY-MM-DD`. The document type is deliberately not in
   the Studio schema, so it never shows up as editorial content.
4. `app/(site)/admin/analytics/page.tsx` is the private dashboard, and
   `GET /api/analytics/report?days=30` returns the same numbers as JSON.

## What gets recorded

| Kept | Not kept |
|---|---|
| Page path, query string stripped (`/breweries`) | Full URL, including `?county=` filters |
| Referring hostname (`news.example.com`) | Full referrer URL |
| Daily visitor hash (SHA-256 of date + IP + user agent + salt) | The IP address or user agent |
| Daily totals per path and referrer | Cookies, device fingerprints, sessions |

The hash includes the UTC date, so the same person produces a different hash
tomorrow. That gives a "how many people today" number without building anything
that can follow a visitor across days. `ANALYTICS_HASH_SALT` keys the hash, so
rotate it if you want yesterday's hashes to stop matching anything at all.

`/api/*`, `/studio`, `/admin/*`, and `/_next/*` are never counted, so staff work
in the Studio and API traffic do not pollute the numbers.

## Turning it on

| Variable | Needed for | Notes |
|---|---|---|
| `NEXT_PUBLIC_ANALYTICS_ENABLED=true` | Collection | Build-time. Anything else means no banner and no requests. |
| `SANITY_API_WRITE_TOKEN` | Storage | Already required by report submissions. Without it, pageviews are accepted and dropped; the readiness check warns. |
| `ANALYTICS_HASH_SALT` | Honest hashing | `openssl rand -hex 32`. Falls back to `SANITY_REVALIDATE_SECRET`, then a project-derived constant, which is fine locally and weak in production. |
| `ANALYTICS_DASHBOARD_PASSWORD` | The dashboard | Unset keeps `/admin/analytics` closed. |
| `ANALYTICS_REPORT_TOKEN` | The JSON endpoint | Unset makes it return 503. |

`NEXT_PUBLIC_*` values are inlined at build time, so redeploy after changing the
flag.

## Verification checklist

1. Open the site in a private window. The consent banner appears at the bottom.
2. Accept, then open DevTools → Network and confirm a `POST
   /api/analytics/collect` that returns `204`. Reload: no banner, one more `POST`.
3. Navigate between pages and confirm one `POST` per navigation.
4. In the Sanity dataset, `analytics.day.<today>` should now hold counts:
   `*[_type == "analytics.day"]{date, pageviews}` in the Vision tab.
5. Open `/admin/analytics?key=<ANALYTICS_DASHBOARD_PASSWORD>` and check the
   totals, or call the JSON endpoint:

   ```
   curl -H "Authorization: Bearer $ANALYTICS_REPORT_TOKEN" \
     https://marylandbeeratlas.com/api/analytics/report?days=7
   ```

6. Confirm a cross-origin post is refused, and that `/studio` records nothing:

   ```
   curl -i -X POST https://marylandbeeratlas.com/api/analytics/collect \
     -H 'Content-Type: application/json' -H 'Origin: https://evil.example.com' \
     -d '{"path":"/breweries"}'
   # expect 403
   ```

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| No banner, no POSTs | `NEXT_PUBLIC_ANALYTICS_ENABLED` is not `true` in the build | Set it and redeploy |
| POSTs return 204 but the dashboard stays empty | No Sanity write token, or the write failed | Check `SANITY_API_WRITE_TOKEN` and the deployment logs |
| POST returns 403 | The request came from another origin | Expected; only same-origin beacons are recorded |
| POST returns 429 | More than 120 pageviews a minute from one client | Expected; nothing is lost that matters |
| Numbers look low | Ad blockers commonly stop `sendBeacon`, and bots are filtered | Accept it, or move collection server-side (see below) |
| `/admin/analytics` shows the sign-in note | No password set, or a wrong `?key=` | Set `ANALYTICS_DASHBOARD_PASSWORD` and use the matching key |
| Studio shows no analytics documents | By design: the type is not in the schema | Query them in Vision or the dashboard |

## Cost and scale

Each pageview is one Sanity mutation, and each day is one document. At a few
thousand pageviews a day that is a few thousand writes a month — well inside a
small Sanity plan — and a year of data is about 365 documents.

If traffic grows past what the plan's request quota covers, in this order:

1. Batch: buffer records in the route and flush one mutation every few seconds
   per instance. Cuts requests, keeps the same document model.
2. Sample: record one in N pageviews and scale the numbers.
3. Move the counters somewhere built for write volume (Upstash Redis is already
   an optional dependency for rate limiting) behind the same `AnalyticsStore`
   interface.

## What this deliberately does not do

No sessions, funnels, heatmaps, or campaign attribution beyond the referring
host. Those need per-visitor state that this design avoids on purpose. If you
ever want them, the answer is a real analytics product, and the store interface
means swapping the collector out does not touch the pages.

## Reference

| File | Role |
|---|---|
| `lib/analytics/events.ts` | Path normalization, bot filter, key encoding, aggregation |
| `lib/analytics/visitors.ts` | Daily-salted visitor hash |
| `lib/analytics/store.ts` | Store interface and driver selection |
| `lib/analytics/sanity-store.ts` | Daily-counter documents in Sanity |
| `lib/analytics/memory-store.ts` | In-process store for dev and tests |
| `lib/analytics/auth.ts` | Dashboard and report credentials |
