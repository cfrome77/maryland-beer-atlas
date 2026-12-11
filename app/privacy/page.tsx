import type { Metadata } from 'next';
import { PageContainer } from '@/components/layout/page-container';

export const metadata: Metadata = {
  title: 'Privacy Policy | Maryland Beer Atlas',
  description:
    'How Maryland Beer Atlas handles error reports, privacy-friendly analytics, geolocation, and the information you submit through Suggest an Edit.',
  alternates: {
    canonical: '/privacy',
  },
};

const LAST_UPDATED = 'December 11, 2026';

export default function PrivacyPage() {
  return (
    <div className="bg-zinc-50 dark:bg-zinc-900">
      <PageContainer size="narrow">
        <article className="prose prose-zinc dark:prose-invert max-w-none">
          <header className="mb-10">
            <span className="inline-block rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Privacy
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 md:text-4xl">
              Privacy Policy
            </h1>
            <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
              Last updated: {LAST_UPDATED}
            </p>
          </header>

          <div className="space-y-8 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            <section>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                What this policy covers
              </h2>
              <p className="mt-3">
                Maryland Beer Atlas is a directory and travel guide for Maryland craft breweries.
                This policy explains what information the site collects, why we collect it, and the
                choices you have. We keep data collection to the minimum needed to run and improve
                the site.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Information you provide
              </h2>
              <p className="mt-3">
                When you use Suggest an Edit, you can send a correction along with an optional name
                and email address. We use that information only to review and follow up on the
                suggestion. Do not include sensitive personal information in a suggestion.
              </p>
              <p className="mt-3">
                We do not require an account, and we do not sell personal information.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Error monitoring
              </h2>
              <p className="mt-3">
                We use Sentry to capture unexpected errors so we can find and fix broken pages. An
                error report may include the error message and stack trace, the page you were on,
                your browser and device type, and a timestamp. We configure Sentry without session
                replay and without intentionally sending personal information. Error reports are
                used for debugging and reliability only.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Analytics and consent
              </h2>
              <p className="mt-3">
                We use Plausible, a privacy-friendly analytics service, to understand which pages
                are useful. Plausible does not use cookies, does not build cross-site profiles, and
                does not collect personal information. We only load analytics after you choose
                &ldquo;Accept analytics&rdquo; in the consent banner. If you decline, analytics
                stays off and the site works normally.
              </p>
              <p className="mt-3">
                Your choice is stored in your browser&apos;s local storage under the key{' '}
                <code className="rounded bg-zinc-200 px-1 py-0.5 text-xs dark:bg-zinc-800">
                  mba-analytics-consent
                </code>
                . You can change your choice at any time by clearing that value in your browser
                settings; the consent banner will appear again on your next visit.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Cookies and local storage
              </h2>
              <p className="mt-3">
                The site does not use advertising or cross-site tracking cookies. We use local
                storage only to remember your analytics consent choice. Third-party services that
                deliver content, such as Sanity for editorial images and OpenStreetMap for map
                tiles, may receive your IP address and basic request information as part of normal
                web delivery.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Location information
              </h2>
              <p className="mt-3">
                The map and recommendation features can request your browser location so we can
                show nearby breweries. Location is used in your browser to calculate distances and
                is not stored by us. You can deny the browser permission and still browse the full
                directory.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Service providers
              </h2>
              <p className="mt-3">
                We rely on service providers for hosting, content management, error monitoring,
                analytics, and map tiles. These providers process data on our behalf under their
                own terms and privacy policies. We do not authorize them to use your information
                for advertising.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Retention and security
              </h2>
              <p className="mt-3">
                Suggestion reports are kept only as long as needed to review and apply the
                correction. Error reports and aggregate analytics are retained according to the
                service providers&apos; standard retention periods. We use reasonable technical
                safeguards, but no website can guarantee absolute security.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Your rights
              </h2>
              <p className="mt-3">
                Depending on where you live, you may have the right to access, correct, or delete
                personal information we hold about you, or to opt out of certain processing. To
                make a request, email{' '}
                <a
                  href="mailto:privacy@marylandbeeratlas.com"
                  className="font-semibold text-emerald-800 underline underline-offset-2 dark:text-amber-400"
                >
                  privacy@marylandbeeratlas.com
                </a>
                . We will respond within the time required by applicable law, including the
                Maryland Online Data Privacy Act where it applies.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Children
              </h2>
              <p className="mt-3">
                The site is intended for adults of legal drinking age. We do not knowingly collect
                personal information from children.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                Changes to this policy
              </h2>
              <p className="mt-3">
                We may update this policy as the site changes. The date at the top of the page
                shows when it was last revised.
              </p>
            </section>
          </div>
        </article>
      </PageContainer>
    </div>
  );
}
