# Analytics runbook

The atlas ships with [Plausible](https://plausible.io) wired up and switched off.
This page is the whole setup: what the code does, how to point it at a hosted
account or your own instance, how to prove it works, and what to maintain
afterwards.

## What the app does

`components/analytics/privacy-analytics.tsx` is the only analytics code:

- Nothing renders unless `NEXT_PUBLIC_ANALYTICS_DOMAIN` is set at build time.
  That one value gates the tracker, the consent banner, and the privacy policy's
  analytics paragraph.
- The tracker is only fetched after a visitor picks "Accept analytics". The
  choice is stored in local storage under `mba-analytics-consent`; "Decline"
  stores `denied` and nothing is fetched, ever.
- The script tag carries `data-domain` and loads `defer` with
  `strategy="afterInteractive"`, so it never blocks paint.
- App Router navigations are reported with `window.plausible('pageview')`; the
  first load is left to Plausible itself.
- Events go to `/api/event` on the script's own origin. There is no `data-api`
  override, so a tracker and its event endpoint must live on one host. A proxy
  on another host would need code changes.
- `/studio` sits outside `app/(site)/`, so staff sessions are not tracked. API
  routes are not pageviews either.

`lib/security/headers.ts` derives the CSP `script-src` and `connect-src` entries
from the origin of `NEXT_PUBLIC_ANALYTICS_SCRIPT_URL`. Point the variable at a
self-hosted instance and the policy follows without edits.

Both analytics variables are `NEXT_PUBLIC_*`, which means Next.js inlines them
into the client bundle at build time. Change them, rebuild, redeploy; a running
`next dev` picks them up on restart.

## Hosted or self-hosted

| | Plausible Cloud | Community Edition (CE) |
|---|---|---|
| Cost | 30-day free trial, then a subscription | Free; you pay for the server |
| Releases | Continuous, several per week | Long-term release, roughly twice a year |
| Bot filtering | User-agent, referrer spam, plus ~40k data-centre IP ranges | User-agent and referrer spam only |
| Missing features | None of the plan features | No funnels, user journeys, ecommerce revenue goals, SSO, Sites API, or Data Studio connector |
| Data location | EU (Hetzner/UpCloud) | Your server, your jurisdiction |
| Support | Support from the maintainers | Community discussions only |
| Day-two work | None | Backups, uptime, capacity, upgrades, security patches |

CE is AGPL-3.0, so the code is auditable either way. Pick CE when data location
or cost matters more than the premium features and the maintenance load.

## Hosted setup

1. Start a trial at [plausible.io](https://plausible.io) and create a site for
   the hostname you deploy. Plausible matches hostnames exactly, so
   `marylandbeeratlas.com` and `www.marylandbeeratlas.com` are two sites; add
   both, or use a `*.marylandbeeratlas.com` entry for subdomains.
2. On the app host set:

   ```
   NEXT_PUBLIC_ANALYTICS_DOMAIN=marylandbeeratlas.com
   NEXT_PUBLIC_ANALYTICS_SCRIPT_URL=https://plausible.io/js/script.js
   ```

3. Rebuild and redeploy. Both values are inlined, so a redeploy is the step that
   makes them real.
4. Verify with the checklist below.
5. Lock the dashboard down: invite only the people who need it, turn on 2FA, and
   keep the dashboard URL out of public pages. The dashboard is the admin view;
   the public site never renders stats.

## Self-hosted setup (Community Edition)

Server: x86-64 or ARM CPU with SSE 4.2 or NEON (ClickHouse requires it), 2 GB of
RAM minimum, Docker plus Compose, a DNS record pointing at the box, and ports 80
and 443 open.

1. Clone the pinned release:

   ```bash
   git clone -b v3.2.2 --single-branch https://github.com/plausible/community-edition plausible-ce
   cd plausible-ce
   ```

2. Write `.env`. `BASE_URL` must be the exact public origin, because it drives
   link generation and cross-site WebSocket checks:

   ```
   BASE_URL=https://stats.marylandbeeratlas.com
   SECRET_KEY_BASE=<openssl rand -base64 48>
   HTTP_PORT=80
   HTTPS_PORT=443
   ```

   With `HTTP_PORT=80` and `HTTPS_PORT=443`, the container issues and renews its
   own Let's Encrypt certificate. Behind Nginx or Caddy, skip those two and
   follow the wiki's reverse-proxy guide instead.

3. Start it:

   ```bash
   docker compose up -d
   ```

4. Open `BASE_URL`, create the first user, and add the atlas hostname as a site.
5. Keep registration closed. `DISABLE_REGISTRATION` defaults to `invite_only`,
   so only invited addresses can join; set it to `true` once the accounts exist.
   If you want password resets and email verification, configure the mailer
   (`MAILER_ADAPTER`, `MAILER_EMAIL`, `SMTP_HOST_ADDR`, `SMTP_HOST_PORT`,
   `SMTP_USER_NAME`, `SMTP_USER_PWD`) and `ENABLE_EMAIL_VERIFICATION=true`.
   Set `TOTP_VAULT_KEY` if anyone will use 2FA.
6. Point the site at the instance and redeploy:

   ```
   NEXT_PUBLIC_ANALYTICS_DOMAIN=marylandbeeratlas.com
   NEXT_PUBLIC_ANALYTICS_SCRIPT_URL=https://stats.marylandbeeratlas.com/js/script.js
   ```

7. Verify with the checklist below.

## Verification checklist

1. Load the site in a private window. The consent banner should appear at the
   bottom; if it does not, the domain variable did not reach the build.
2. Open DevTools → Network. Before accepting, there should be no request to
   `script.js`. Click "Accept analytics": the tracker arrives with
   `?data-domain=...`, then a `POST` to `/api/event` returns `202`.
   - `400` means the `data-domain` value does not match a site in the dashboard.
   - `404` means the script URL is wrong (self-hosted: check `BASE_URL`).
   - Nothing at all usually means an ad blocker; test in a window without one.
3. In the dashboard, the site's realtime view should show your visit within a
   minute.
4. Reload: the banner stays gone because `mba-analytics-consent` is `granted`.
   To retest from scratch, clear that key.
5. Check `/studio`: no tracker request should appear there.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| No banner anywhere | `NEXT_PUBLIC_ANALYTICS_DOMAIN` empty or not rebuilt | Set it, rebuild, redeploy |
| Banner appears, dashboard stays empty | Visitor declined, or an ad blocker swallowed the script | Check the consent key, then test without a blocker |
| `POST /api/event` returns 400 | Hostname mismatch between `data-domain` and the dashboard site | Add the hostname, or fix the variable |
| Console shows a CSP violation | `NEXT_PUBLIC_ANALYTICS_SCRIPT_URL` origin differs from the script actually loaded | Point the variable at the URL you ship |
| Preview deployments pollute production stats | Preview and production share one domain value | Leave analytics unset on previews, or give previews their own site |
| Counts look doubled | Two trackers, or a proxy plus the direct script | Load the tracker once |

## Operations for self-hosters

Backups are yours. The compose stack keeps state in four volumes: `db-data`
(PostgreSQL: users, sites, settings), `event-data` and `event-logs` (ClickHouse:
the analytics rows), and `plausible-data` (uploads, temp files). Snapshot or dump
them on a schedule you would be comfortable restoring from, and store the copies
off the server.

Upgrades: pin the image tag in `compose.yml` rather than tracking `latest`, read
the release notes for the version you are moving to, then `git pull` the new tag
branch and `docker compose up -d`. Major versions can carry data migrations;
the release notes spell out the extra steps.

Monitoring: nothing in the atlas depends on analytics, so a dead instance shows
up as missing stats rather than a broken site. An uptime check on `BASE_URL` is
enough to notice.

## Privacy notes

Plausible is cookie-free and does not build visitor profiles, which is why the
banner offers a plain accept/decline instead of granular toggles. The privacy
policy describes this deployment honestly: with no domain set it says no
analytics loads and no banner appears; with a domain set it describes the banner,
the tracker, and the local-storage key. Keep that page and the code in step — the
policy reads the same environment variable the component does.

If you self-host, you are the data controller for the instance. If you use
Plausible Cloud, their DPA and EU hosting apply.

## Reference

| Variable | Scope | Notes |
|---|---|---|
| `NEXT_PUBLIC_ANALYTICS_DOMAIN` | Client, build time | Bare host registered in Plausible, sent as `data-domain`. Blank disables analytics, the banner, and the policy's analytics section. |
| `NEXT_PUBLIC_ANALYTICS_SCRIPT_URL` | Client, build time | Tracker URL. Default `https://plausible.io/js/script.js`. Its origin joins the CSP. Self-hosted: `https://<instance>/js/script.js`. |

The tracker file name selects optional behaviour: `script.js` sends pageviews
only, while variants such as `script.file-downloads.outbound-links.js` or
`script.tagged-events.js` add goals. The app itself only calls
`plausible('pageview')`, so switching files is safe but not required.
