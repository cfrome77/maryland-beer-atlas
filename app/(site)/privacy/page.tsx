import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPageLayout, LegalSection } from '@/components/layout/legal-page-layout';
import { ContactLink } from '@/components/layout/contact-link';
import { SITE_HOST, SITE_URL } from '@/lib/seo/brand';

export const metadata: Metadata = {
  title: 'Privacy Policy | Maryland Beer Atlas',
  description:
    'How Maryland Beer Atlas collects, uses, and protects information, including browser geolocation and brewery report submissions, and your rights under the Maryland Online Data Privacy Act.',
  alternates: {
    canonical: '/privacy',
  },
  openGraph: {
    title: 'Privacy Policy | Maryland Beer Atlas',
    description:
      'Learn what information Maryland Beer Atlas collects, how it is used, which third parties are involved, and your privacy rights under Maryland law.',
    type: 'website',
    url: `${SITE_URL}/privacy`,
  },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      description="How we handle your information when you explore Maryland breweries, trails, and travel guides."
    >
      <LegalSection title="Overview">
        <p>
          Maryland Beer Atlas (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) operates{' '}
          {SITE_HOST}. This policy explains what information we collect, why we
          collect it, who we share it with, how long we keep it, and the rights you have
          under the Maryland Online Data Privacy Act (MODPA) and other applicable law.
        </p>
        <p>
          We keep the site intentionally lightweight. We do not sell personal information,
          and we do not use it for targeted advertising or profiling.
        </p>
      </LegalSection>

      <LegalSection title="Information we collect">
        <h3 className="font-semibold text-zinc-800 dark:text-zinc-200">
          Location information
        </h3>
        <p>
          The map and recommendation tools can use your browser&apos;s geolocation. Your
          precise location is requested only after you choose the &quot;Find Nearby
          (GPS)&quot; option and grant permission in your browser. We use the coordinates
          to calculate nearby breweries and return recommendations for that request. We do
          not store your coordinates in a database, and we do not track your location in
          the background. You can deny or revoke location permission at any time in your
          browser settings and still use the rest of the site.
        </p>

        <h3 className="font-semibold text-zinc-800 dark:text-zinc-200">
          Information you submit
        </h3>
        <p>
          Brewery pages include a &quot;Suggest an Edit / Report Info&quot; form. If you
          use it, you may provide a reporter name and email address, along with details
          about the correction. Both fields are optional. We use this information to review
          and verify your report and, if needed, to follow up with you.
        </p>

        <h3 className="font-semibold text-zinc-800 dark:text-zinc-200">
          Technical and server log information
        </h3>
        <p>
          Like most websites, our hosting infrastructure records standard request data such
          as IP address, browser type, device information, referring page, requested URL,
          and timestamps. We use these logs to operate, secure, and troubleshoot the site.
        </p>

        <h3 className="font-semibold text-zinc-800 dark:text-zinc-200">
          Error and diagnostics data
        </h3>
        <p>
          When something breaks, we use Sentry to capture the error message, stack trace,
          the page you were on, your browser and device type, and a timestamp. We configure
          Sentry without session replay and with user information, cookies, request headers,
          request bodies, and URL query parameters disabled. Error reports are used only to
          find and fix reliability problems.
        </p>
      </LegalSection>

      <LegalSection title="Cookies, analytics, and tracking">
        <p>
          We do not use advertising cookies, advertising pixels, or cross-site tracking
          technologies. We do not set analytics cookies, so there is no cookie banner to
          answer.
        </p>
        <p>
          We count pageviews with Vercel Web Analytics, which runs on the same hosting
          platform that serves the site. It sets no cookies and stores nothing in your
          browser. Each request is turned into a short-lived hash on Vercel&apos;s servers
          so repeat views can be counted without identifying you, and that hash is
          discarded within 24 hours. We see aggregate page counts, referring sites, and
          coarse country and device information — never a profile of an individual
          visitor.
        </p>
        <p>
          We also count a few interactions: links that take you off the site to a brewery&apos;s
          own website or to a map app, breweries you add to a trail, filters you apply in
          the directory, and search terms that returned no results. Those counts go to
          Umami, which sets no cookies and stores nothing in your browser. An event records
          only its name and a short label — the destination site, the brewery, the filter,
          or the search term — and never your name, email address, or anything you type
          into the brewery report form.
        </p>
      </LegalSection>

      <LegalSection title="How we use information">
        <ul className="list-disc space-y-2 pl-5">
          <li>Provide brewery recommendations based on a location you choose to share.</li>
          <li>Review, verify, and act on brewery corrections you submit.</li>
          <li>Operate, maintain, secure, and improve the site.</li>
          <li>Respond to questions, privacy requests, and legal obligations.</li>
          <li>Detect abuse, fraud, and security incidents.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Third parties and service providers">
        <p>
          We rely on a small number of providers to run the site. They may process limited
          technical information, such as your IP address or requested content, to deliver
          their services:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">Sanity</strong>{' '}
            hosts our content management system and delivers images from its CDN.
          </li>
          <li>
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">Sentry</strong>{' '}
            captures error reports so we can diagnose and fix broken pages.
          </li>
          <li>
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">Vercel</strong>{' '}
            hosts the site and provides the cookieless pageview counts described above.
          </li>
          <li>
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">Umami</strong>{' '}
            counts the cookieless interaction events described above.
          </li>
          <li>
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">Unsplash</strong>{' '}
            serves some brewery and editorial photography.
          </li>
          <li>
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
              Stadia Maps
            </strong>{' '}
            provides map tiles for the interactive maps by default, using OpenStreetMap
            data. Tile requests are sent to Stadia Maps. If we configure a different tile
            provider, requests go to that provider instead.
          </li>
          <li>
            <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
              GitHub
            </strong>{' '}
            hosts the project source code if you follow our repository link.
          </li>
        </ul>
        <p>
          Google Fonts are downloaded and self-hosted at build time through Next.js font
          optimization, so visiting the site does not send font requests to Google. Each
          provider handles data under its own privacy policy. We do not authorize providers
          to sell your information or use it for their own targeted advertising.
        </p>
      </LegalSection>

      <LegalSection title="How we share information">
        <p>
          We do not sell, rent, or trade personal information. We do not share personal
          information for cross-context behavioral advertising. We may share information
          with the service providers listed above, when required by law, or when necessary
          to protect our rights, users, or the public.
        </p>
      </LegalSection>

      <LegalSection title="Data retention">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Geolocation coordinates are used for the current recommendation request and are
            not retained by us in a database.
          </li>
          <li>
            Report submissions and related server logs are kept for up to 12 months for
            editorial review, verification, and abuse prevention, then deleted or
            de-identified.
          </li>
          <li>
            General server logs are kept for up to 90 days unless a longer period is needed
            for security, legal, or operational reasons.
          </li>
          <li>
            Error reports follow Sentry&apos;s retention settings. Pageview statistics follow
            Vercel&apos;s retention window for Web Analytics, and the short-lived visitor hash
            behind them is discarded within 24 hours. Neither is used for advertising.
          </li>
          <li>
            Emails you send us are kept while we handle your request and for up to 12
            months afterward.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Your Maryland privacy rights">
        <p>
          Under the Maryland Online Data Privacy Act, Maryland residents have the right to:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Confirm whether we process their personal data and access that data.</li>
          <li>Correct inaccurate personal data.</li>
          <li>Delete personal data they provided or that we obtained about them.</li>
          <li>Obtain a portable copy of their personal data.</li>
          <li>
            Opt out of the sale of personal data, targeted advertising, or profiling in
            furtherance of decisions that produce legal or similarly significant effects.
          </li>
          <li>Not be discriminated against for exercising these rights.</li>
        </ul>
        <p>
          We do not sell personal data and do not conduct targeted advertising or profiling
          as defined by MODPA, so there is currently nothing to opt out of. To exercise any
          other right, contact us at <ContactLink channel="privacy" />. We may ask for
          information needed to verify your identity before acting on a request. You may
          use an authorized agent where Maryland law allows. If we deny a request, you may
          appeal by replying to our decision.
        </p>
      </LegalSection>

      <LegalSection title="Children's privacy">
        <p>
          The site is intended for adults of legal drinking age and is not directed to
          children. We do not knowingly collect personal information from children under
          13. If you believe a child has provided information to us, contact us and we will
          delete it.
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          We use reasonable administrative and technical safeguards to protect information.
          No method of transmission or storage is completely secure, so we cannot guarantee
          absolute security.
        </p>
      </LegalSection>

      <LegalSection title="Changes to this policy">
        <p>
          We may update this policy as the site or the law changes. When we do, we will
          revise the &quot;Last updated&quot; date above. Material changes will be
          highlighted on the site.
        </p>
      </LegalSection>

      <LegalSection title="Contact us">
        <p>
          Questions about this policy or your personal information? Reach us at{' '}
          <ContactLink channel="privacy" /> or visit our{' '}
          <Link
            className="font-semibold text-amber-800 hover:underline dark:text-amber-400"
            href="/contact"
          >
            contact page
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
