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

There are no environment variables to set.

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

1. Create a website at `cloud.umami.is` for `marylandbeeratlasesay.com`'s domain
   and copy its website ID.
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

## Plans and limits

The Hobby plan includes 50,000 analytics events a month and does not bill for
overage — collection pauses after a three-day grace period. Speed Insights is
free on Hobby with a smaller data allowance; Speed Insights Plus (all Core Web
Vitals, detailed breakdowns, longer retention) needs Pro. Custom events through
`va.track(...)` require Pro, as do UTM parameters. If you later need "county chip clicked" or "brewery added
to trail", that is the upgrade trigger.

## Privacy

Because there are no cookies and no personal data, no consent banner is shown.
The privacy policy names Vercel as a provider and describes the hash and the
24-hour window; `app/(site)/__tests__/legal-pages.test.tsx` fails if that copy
drifts from what the code does.

## If you ever need more

The reasons to leave this setup are funnels, campaign attribution, or a link to
Google Ads. In that order, the next steps are Umami Cloud (cookieless, custom
events on the free tier), Plausible (paid, polished), or GA4 (cookies, marketing
shaped). All three would need the consent gate and privacy copy revisited.
