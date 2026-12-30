import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, Code2, Flag, Mail, ShieldCheck } from 'lucide-react';
import { SITE_URL } from '@/lib/seo/brand';
import { LegalPageLayout, LegalSection } from '@/components/layout/legal-page-layout';
import {
  SITE_CONTACT_EMAIL,
  SITE_GITHUB_LABEL,
  SITE_GITHUB_URL,
  SITE_ISSUES_URL,
  SITE_PRIVACY_EMAIL,
} from '@/lib/constants/legal';

export const metadata: Metadata = {
  title: 'Contact Maryland Beer Atlas | Corrections, Questions & Privacy',
  description:
    'Contact Maryland Beer Atlas with brewery corrections, trail suggestions, general questions, or privacy requests.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'Contact Maryland Beer Atlas',
    description:
      'Get in touch about brewery corrections, trail suggestions, general questions, or privacy requests.',
    type: 'website',
    url: `${SITE_URL}/contact`,
  },
};

export default function ContactPage() {
  return (
    <LegalPageLayout
      title="Contact Maryland Beer Atlas"
      description="Corrections, trail ideas, questions, and privacy requests are all welcome."
      showLastUpdated={false}
    >
      <LegalSection title="Get in touch">
        <div className="space-y-3">
          {SITE_CONTACT_EMAIL && (
            <a
              href={`mailto:${SITE_CONTACT_EMAIL}`}
              className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 transition-colors hover:border-amber-400 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <span>
                <span className="block font-semibold text-zinc-900 dark:text-zinc-50">
                  General questions and suggestions
                </span>
                <span className="text-sm text-amber-800 dark:text-amber-400">
                  {SITE_CONTACT_EMAIL}
                </span>
              </span>
            </a>
          )}
          {SITE_PRIVACY_EMAIL && (
            <a
              href={`mailto:${SITE_PRIVACY_EMAIL}`}
              className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 transition-colors hover:border-amber-400 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
              <span>
                <span className="block font-semibold text-zinc-900 dark:text-zinc-50">
                  Privacy requests
                </span>
                <span className="text-sm text-amber-800 dark:text-amber-400">
                  {SITE_PRIVACY_EMAIL}
                </span>
              </span>
            </a>
          )}
          {!SITE_CONTACT_EMAIL && !SITE_PRIVACY_EMAIL && (
            <a
              href={SITE_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 transition-colors hover:border-amber-400 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <span>
                <span className="block font-semibold text-zinc-900 dark:text-zinc-50">
                  Questions, corrections, and privacy requests
                </span>
                <span className="text-sm text-amber-800 dark:text-amber-400">
                  Open an issue on GitHub
                </span>
              </span>
            </a>
          )}
        </div>
        {!SITE_CONTACT_EMAIL && !SITE_PRIVACY_EMAIL && (
          <p className="text-sm">
            We have not published a mailbox yet. The issue tracker reaches the maintainers
            and is the fastest route for corrections, questions, and privacy requests.
          </p>
        )}
      </LegalSection>

      <LegalSection title="Report an outdated brewery listing">
        <p>
          The fastest way to correct hours, amenities, or an operational status is the{' '}
          <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
            &quot;Suggest an Edit / Report Info&quot;
          </strong>{' '}
          button on the brewery&apos;s page. Reports go straight to our editorial review
          queue. Include a link to the brewery&apos;s official page or social post when you
          can, so we can verify the change quickly.
        </p>
        <Link
          href="/breweries"
          className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-600"
        >
          <Flag className="h-4 w-4" />
          Browse the brewery directory
        </Link>
      </LegalSection>

      <LegalSection title="Source code and issues">
        <p>
          Maryland Beer Atlas is developed in the open. You can review the source, report a
          bug, or suggest a feature in our GitHub repository.
        </p>
        <a
          href={SITE_GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 font-semibold text-amber-800 hover:underline dark:text-amber-400"
        >
          <Code2 className="h-4 w-4" />
          {SITE_GITHUB_LABEL}
        </a>
      </LegalSection>

      <LegalSection title="Response times">
        <div className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-zinc-500" />
          <p className="text-sm">
            We are a small independent team. We aim to respond to general questions within
            2-3 business days and to process verified privacy requests within the timeframe
            required by Maryland law.
          </p>
        </div>
      </LegalSection>

      <LegalSection title="More information">
        <p>
          Read our{' '}
          <Link
            className="font-semibold text-amber-800 hover:underline dark:text-amber-400"
            href="/privacy"
          >
            Privacy Policy
          </Link>{' '}
          for details on data collection and your rights, or our{' '}
          <Link
            className="font-semibold text-amber-800 hover:underline dark:text-amber-400"
            href="/terms"
          >
            Terms of Use
          </Link>{' '}
          for the rules that apply to the site.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
