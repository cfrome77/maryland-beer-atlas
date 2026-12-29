import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { isDashboardAuthorized } from '@/lib/analytics/auth';
import { summarizeDays } from '@/lib/analytics/events';
import { getAnalyticsStore } from '@/lib/analytics/store';

export const metadata: Metadata = {
  title: 'Traffic | Maryland Beer Atlas',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

const RANGES = [7, 30, 90] as const;

async function readSummary(days: number) {
  try {
    return summarizeDays(await getAnalyticsStore().readDaily(days));
  } catch {
    return null;
  }
}

export default async function AnalyticsDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; key?: string }>;
}) {
  const params = await searchParams;
  const authorized = isDashboardAuthorized({
    authorization: (await headers()).get('authorization'),
    key: params.key,
  });

  if (!authorized) {
    return (
      <div className="site-container py-16">
        <h1 className="text-2xl font-bold text-emerald-950 dark:text-amber-50">Traffic</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          This page is private. Open it with the dashboard password: append{' '}
          <code className="rounded bg-zinc-200 px-1 py-0.5 text-xs dark:bg-zinc-800">
            ?key=&lt;ANALYTICS_DASHBOARD_PASSWORD&gt;
          </code>{' '}
          or send HTTP Basic credentials.
        </p>
      </div>
    );
  }

  const requested = Number(params.days ?? 7);
  const days = RANGES.includes(requested as (typeof RANGES)[number]) ? requested : 7;
  const summary = await readSummary(days);

  return (
    <div className="site-container py-10">
      <h1 className="text-2xl font-bold text-emerald-950 dark:text-amber-50">Traffic</h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        First-party pageviews recorded by this site. No cookies, no third-party tracker.
      </p>

      <nav className="mt-4 flex gap-2" aria-label="Range">
        {RANGES.map((range) => (
          <a
            key={range}
            href={`/admin/analytics?days=${range}${params.key ? `&key=${encodeURIComponent(params.key)}` : ''}`}
            aria-current={range === days ? 'true' : undefined}
            className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${
              range === days
                ? 'border-emerald-800 bg-emerald-800 text-white'
                : 'border-zinc-300 text-zinc-700 dark:border-zinc-700 dark:text-zinc-200'
            }`}
          >
            {range} days
          </a>
        ))}
      </nav>

      {!summary ? (
        <p className="mt-6 text-sm text-red-700 dark:text-red-400">
          Could not read analytics storage. Check the Sanity write token.
        </p>
      ) : (
        <>
          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <dt className="text-xs font-bold uppercase tracking-wide text-zinc-500">Pageviews</dt>
              <dd className="mt-1 text-3xl font-bold text-emerald-950 dark:text-amber-50">
                {summary.pageviews.toLocaleString()}
              </dd>
            </div>
            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <dt className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                Visitors (daily unique)
              </dt>
              <dd className="mt-1 text-3xl font-bold text-emerald-950 dark:text-amber-50">
                {summary.visitors.toLocaleString()}
              </dd>
            </div>
            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <dt className="text-xs font-bold uppercase tracking-wide text-zinc-500">Days recorded</dt>
              <dd className="mt-1 text-3xl font-bold text-emerald-950 dark:text-amber-50">
                {summary.days}
              </dd>
            </div>
          </dl>

          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <section>
              <h2 className="text-sm font-bold uppercase tracking-wide text-zinc-500">Top pages</h2>
              <table className="mt-3 w-full text-sm">
                <tbody>
                  {summary.topPaths.map((row) => (
                    <tr key={row.path} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="py-2 pr-4 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                        {row.path}
                      </td>
                      <td className="py-2 text-right font-semibold">{row.pageviews}</td>
                    </tr>
                  ))}
                  {summary.topPaths.length === 0 && (
                    <tr>
                      <td className="py-2 text-zinc-500">No pageviews recorded yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>

            <section>
              <h2 className="text-sm font-bold uppercase tracking-wide text-zinc-500">
                Referrers
              </h2>
              <table className="mt-3 w-full text-sm">
                <tbody>
                  {summary.topReferrers.map((row) => (
                    <tr key={row.host} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="py-2 pr-4 text-zinc-700 dark:text-zinc-300">{row.host}</td>
                      <td className="py-2 text-right font-semibold">{row.pageviews}</td>
                    </tr>
                  ))}
                  {summary.topReferrers.length === 0 && (
                    <tr>
                      <td className="py-2 text-zinc-500">Most visits arrive without a referrer.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
