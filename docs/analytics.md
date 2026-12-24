# Analytics runbook

The atlas ships with [Umami](https://umami.is) wired up and switched off. This
page is the whole setup: what the code does, how to point it at a cloud account
or your own instance, how to prove it works, and what to maintain afterwards.

## What the app does

`components/analytics/privacy-analytics.tsx` is the only analytics code:

- Nothing renders unless `NEXT_PUBLIC_UMAMI_WEBSITE_ID` is set at build time.
  That one value gates the tracker, the consent banner, and the privacy policy's
  analytics paragraph.
- The tracker is only fetched after a visitor picks "Accept analytics". The
  choice is stored in local storage under `mba-analytics-consent`; "Decline"
  stores `denied` and nothing is fetched.
- The script tag carries `data-website-id` and loads `defer` with
  `strategy="afterInteractive"`, so it never blocks paint.
- Umami counts App Router navigations itself by hooking `history.pushState` and
  `replaceState`, so there is no pageview call in the component. Adding one
  would double count.
- Events are posted to `/api/send` on the tracker's own origin. There is no
  `data-host-url` override, so a tracker and its collection endpoint must live
  on one host; a proxy elsewhere would need a code change.
- `/studio` sits outside `app/(site)/`, so staff sessions are not tracked. API
  routes are not pageviews either.

`lib/security/headers.ts` derives the CSP `script-src` and `connect-src` entries
from the origin of `NEXT_PUBLIC_UMAMI_SCRIPT_URL`, so pointing the variable at a
self-hosted instance updates the policy without edits.

Both analytics variables are `NEXT_PUBLIC_*`, which means Next.js inlines them
into the client bundle at build time. Change them, rebuild, redeploy; a running
`next dev` picks them up on restart.

## Cloud or self-hosted

| | Umami Cloud (Hobby) | Self-hosted |
|---|---|---|
| Cost | Free up to 100k events/month | Free software; you pay for the server |
| Limits | 1 website, 6-month retention, community support | No event limits; retention is whatever you keep |
| Extra features | Pro adds 1M events, 20 websites, 2-year retention; Business adds session replay | Everything in the MIT build, including replay, heatmaps, funnels, boards |
| Infrastructure | None | Umami app plus its own PostgreSQL database |
| Data location | Umami Cloud servers in the US and EU | Your server |

The PostgreSQL requirement only applies when you self-host Umami. That database
belongs to Umami; the atlas's Next.js app never connects to it and Sanity stays
the content source.

## Cloud setup (the short path)

1. Sign up at [cloud.umami.is](https://cloud.umami.is), add a website for the
   hostname you deploy, and copy the website UUID.
2. On the app host set:

   ```
   NEXT_PUBLIC_UMAMI_WEBSITE_ID=5c9b0e5c-1f4b-4a2e-9c3d-6f1a2b3c4d5e
   NEXT_PUBLIC_UMAMI_SCRIPT_URL=https://cloud.umami.is/script.js
   ```

3. Rebuild and redeploy. Both values are inlined, so the redeploy is the step
   that makes them real.
4. Verify with the checklist below.
5. Invite only the people who need the dashboard. Public sharing is opt-in and
   off by default; the public site never renders stats.

## Self-hosted setup

Server: Docker plus Compose, or Node 20.19+ (22 LTS recommended) and PostgreSQL
12.14+. The Umami repository ships a compose file with the app and a Postgres
container.

1. Clone [umami-software/umami](https://github.com/umami-software/umami) and
   create a `.env` with `APP_SECRET` (`openssl rand -hex 32`) and
   `TWO_FACTOR_ENCRYPTION_KEY` (another 64-character hex string) if anyone will
   use 2FA.
2. `docker compose up -d`, then open the instance. The first login is `admin` /
   `umami`; change the password immediately.
3. Add the atlas as a website and copy its UUID.
4. Point the app at it and redeploy:

   ```
   NEXT_PUBLIC_UMAMI_WEBSITE_ID=<the UUID>
   NEXT_PUBLIC_UMAMI_SCRIPT_URL=https://stats.marylandbeeratlas.com/script.js
   ```

5. Terminate TLS in front of it (Caddy or Nginx) and keep the database port
   private. Add Redis only if you need shared caching across replicas, and
   ClickHouse only at volumes where Postgres reports get slow.
6. Verify with the checklist below.

## Verification checklist

1. Load the site in a private window. The consent banner should appear at the
   bottom; if it does not, the website ID did not reach the build.
2. Open DevTools → Network. Before accepting there should be no request for
   `script.js`. Click "Accept analytics": the tracker arrives carrying
   `data-website-id`, then a `POST` to `/api/send` returns a 2xx.
   - A `4xx` on `/api/send` usually means the UUID does not exist on the
     instance the tracker came from.
   - A `404` on the script means the script URL is wrong.
   - Nothing at all usually means an ad blocker; test without one.
3. In the dashboard, the website's realtime view should show your visit within a
   minute.
4. Navigate from `/breweries` to a brewery detail page and confirm a second
   pageview appears — that proves the History API hook is working.
5. Reload: the banner stays gone because `mba-analytics-consent` is `granted`.
   To retest from scratch, clear that key.
6. Check `/studio`: no tracker request should appear there.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| No banner anywhere | `NEXT_PUBLIC_UMAMI_WEBSITE_ID` empty or not rebuilt | Set it, rebuild, redeploy |
| Banner appears, dashboard stays empty | Visitor declined, or an ad blocker swallowed the script | Check the consent key, then test without a blocker |
| `/api/send` returns 4xx | UUID missing on that instance, or tracker and instance mismatched | Re-copy the UUID from the right dashboard |
| Console shows a CSP violation | `NEXT_PUBLIC_UMAMI_SCRIPT_URL` origin differs from the script actually loaded | Point the variable at the URL you ship |
| Pageviews counted twice | A manual pageview call was added alongside Umami's history hook | Remove it |
| Preview deployments pollute production stats | Previews share the production website ID | Leave the ID unset on previews, or create a separate website |
| Query-string filters fragment page URLs | The directory uses `?county=` and `?city=` | Add `data-exclude-search="true"` if you would rather group them |

## Optional tracker attributes

The component sets only what it needs. If you want more, add attributes to the
`<Script>` tag: `data-performance="true"` for Core Web Vitals,
`data-errors="true"` for uncaught exceptions, `data-domains` to restrict
tracking to production hostnames, `data-exclude-search` to drop query strings,
and `data-do-not-track` to honour the browser's DNT flag. Custom events go
through `window.umami.track('name', { ...props })` from client code.

## Operations for self-hosters

Backups are yours. Dump the PostgreSQL database (users, websites, events) on a
schedule you would be comfortable restoring from, and keep copies off the
server. Nothing prunes old data automatically unless you configure it, so decide
your retention and enforce it.

Upgrades: pin the image tag rather than tracking `latest`, read the release
notes, then `docker compose pull && docker compose up -d`. Check the release
notes before crossing a major version.

Monitoring: nothing in the atlas depends on analytics, so a dead instance shows
up as missing stats rather than a broken site. An uptime check on the instance
is enough.

## Privacy notes

Umami is cookie-free and does not build visitor profiles. The tracker itself
stores nothing persistent in the browser: the only local-storage key it reads is
the `umami.disabled` opt-out flag, and session identity is derived on the server
from the request, so there is no client-side identifier to clear.

The privacy policy describes this deployment honestly: with no website ID it
says no analytics loads and no banner appears; with an ID it names Umami,
describes the consent banner, and mentions the local-storage consent key. The
policy reads the same environment variable the component does, so the two cannot
drift. If you ever swap tools, update the component, this page, and that
paragraph together.

Self-hosted, you are the data controller for the instance. On Umami Cloud, their
DPA applies and data stays on US or EU servers.

## Reference

| Variable | Scope | Notes |
|---|---|---|
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | Client, build time | UUID of the website in the Umami dashboard, sent as `data-website-id`. Blank disables analytics, the banner, and the policy's analytics section. |
| `NEXT_PUBLIC_UMAMI_SCRIPT_URL` | Client, build time | Tracker URL. Default `https://cloud.umami.is/script.js`. Its origin joins the CSP. Self-hosted: `https://<instance>/script.js`. |
