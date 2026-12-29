# Analytics

The site uses two Vercel products, both cookieless, both mounted by
`components/analytics/site-analytics.tsx`:

- **Web Analytics** counts pageviews, referrers, countries, devices, and browsers.
- **Speed Insights** records real-user Core Web Vitals — LCP, INP, and CLS — which
  is what tells you whether the map pages hold up on a phone.

Neither needs a consent banner, and neither writes to the Sanity dataset, so
traffic never competes with content writes for API quota.

## What it records

Pageviews, referring sites, and coarse country and device information. Vercel
turns each request into a short-lived hash on its own servers to count repeat
views, then discards it within 24 hours. No cookie, no `localStorage` entry, no
cross-site identifier, and no profile of an individual visitor.

`/studio` sits outside the public layout, so staff sessions are never counted.

## Turning it on

1. In Vercel, open the project and click **Enable** under both **Analytics** and
   **Speed Insights**. That adds the `/_vercel/insights/*` and
   `/_vercel/speed-insights/*` routes on the next deployment.
2. Deploy. `components/analytics/site-analytics.tsx` renders `<Analytics />` from
   `@vercel/analytics` whenever `VERCEL=1`, which Vercel sets for you. Locally and
   in CI that variable is absent, so nothing is requested and no debug script
   loads.

Web Analytics and Speed Insights need no environment variables. The optional
Umami events below are the only analytics configuration this project has.

## Verifying it works

1. Open the deployed site, then the project's **Analytics** tab in Vercel. The
   first pageview should appear within a minute.
2. In DevTools → Network, confirm requests to `/_vercel/insights/script.js` and
   `/_vercel/speed-insights/script.js`, plus a `POST` to `/_vercel/insights/event`
   on navigation.
3. Locally, confirm the opposite: `npm run dev`, then check that no request goes
   to `/_vercel/insights` or `va.vercel-scripts.com`.

## Interaction events (Umami, optional)

Vercel's free plan counts pageviews only, so the four interaction signals go to
Umami Cloud instead. Both are cookieless, so the consent story does not change.

Events are on when `NEXT_PUBLIC_UMAMI_WEBSITE_ID` is set and off when it is not:

1. Create a website at `cloud.umami.is` for the site's domain and copy its
   website ID.
2. Set `NEXT_PUBLIC_UMAMI_WEBSITE_ID` in Vercel for the production environment
   and redeploy. Self-hosting? Set `NEXT_PUBLIC_UMAMI_SCRIPT_URL` too.
3. The script loads with `data-auto-track="false"`, so Umami counts events only —
   Vercel keeps the pageviews. Nothing is double counted.
4. Set the variable and the CSP opens for the script origin automatically
   (`lib/security/headers.ts`); unset it and the CSP stays closed to Umami.

| Event | Fires on | Data |
| --- | --- | --- |
| `outbound` | Click on any link leaving the site: brewery website, socials, map apps | `host`, `from` (the page it left from) |
| `trail-add` | Brewery added to a trail, not removed | `brewery` |
| `filter` | A directory filter or county/city chip changes | `name`, `value` |
| `search-empty` | A search of two or more characters matches nothing | `term` |

Read them under **Events** in Umami, grouped by event name. Small volumes are
expected: a few hundred a month, not thousands.

`search-empty` records what was typed, because that is the whole point — it names
the brewery, style, or town the atlas is missing. The privacy page says so.

## Development vs production

Nothing is collected outside a Vercel build, by design. Both client components
sit behind `VERCEL=1`, which Vercel sets and nothing else does.

| Context | Web Analytics + Speed Insights | Umami events | Why |
| --- | --- | --- | --- |
| `npm run dev` | nothing | nothing | `VERCEL` and the website ID are unset |
| `npm run dev` with `VERCEL=1` | one 404 for `/_vercel/insights/script.js` | nothing | the gate only checks `VERCEL`; don't set it locally |
| `npx vitest run` | nothing | nothing | same gate |
| `npx playwright test` | nothing | nothing | mock-data dev server, no gate match |
| Local `npm run build` / `npm start` | nothing | nothing | no `VERCEL` in the local environment |
| Vercel preview deployment | counted, filed under Preview | counted, if the ID is set for Preview | see below |
| Vercel production deployment | counted | counted, if the ID is set for Production | the only context that matters |

Two consequences worth knowing:

- The Vercel dashboard's environment dropdown defaults to **Production**, so PR
  previews do not pollute the numbers you read day to day. They are recorded
  separately if you switch to **Preview** or **All Environments**.
- Umami has no such split. If `NEXT_PUBLIC_UMAMI_WEBSITE_ID` is set for the
  Preview environment, clicks on PR previews land in the same site as live
  traffic. Either scope the variable to Production only, or create a second
  Umami website for previews and set that ID on Preview.

Keep the website ID out of `.env.local`. It is not needed for anything local —
`trackEvent` no-ops without the script — and with it set, your own clicks and
filters would show up in the live event list.

`NEXT_PUBLIC_UMAMI_WEBSITE_ID` and `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` are
inlined at build time, so changing either one needs a redeploy rather than a
restart.

## Plans and limits

The Hobby plan includes 50,000 analytics events a month and does not bill for
overage — collection pauses after a three-day grace period. Speed Insights is
free on Hobby with a smaller data allowance; Speed Insights Plus (all Core Web
Vitals, detailed breakdowns, longer retention) needs Pro. Custom events through
`va.track(...)` also require Pro — which is why the interaction events above use
Umami's free tier instead. Pro is worth it only for funnels, UTM parameters, or a
longer history than either free tier keeps.

## Privacy

Both products are cookieless, so no consent banner is shown. The privacy policy
names Vercel and Umami as providers, describes the hash and Vercel's 24-hour
session window, and says that an empty-search event records the term; 
`app/(site)/__tests__/legal-pages.test.tsx` fails if that copy drifts from what
the code does.

## If you ever need more

The reasons to leave this setup are funnels, campaign attribution, or a link to
Google Ads. In that order, the next steps are PostHog (funnels and session
replay, free tier), Plausible (paid, polished, cookieless), or GA4 (cookies,
marketing shaped). PostHog and GA4 would need the consent gate and privacy copy
revisited; Plausible would not.
