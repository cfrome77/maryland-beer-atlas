import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPageLayout, LegalSection } from '@/components/layout/legal-page-layout';
import { SITE_CONTACT_EMAIL } from '@/lib/constants/legal';
import { SITE_HOST, SITE_URL } from '@/lib/seo/brand';

export const metadata: Metadata = {
  title: 'Terms of Use | Maryland Beer Atlas',
  description:
    'The terms that govern your use of Maryland Beer Atlas, including acceptable use, user submissions, data accuracy, responsible drinking, and limitations of liability.',
  alternates: {
    canonical: '/terms',
  },
  openGraph: {
    title: 'Terms of Use | Maryland Beer Atlas',
    description:
      'Read the terms governing use of Maryland Beer Atlas, including user submissions, data accuracy, and responsible drinking.',
    type: 'website',
    url: `${SITE_URL}/terms`,
  },
};

export default function TermsOfUsePage() {
  return (
    <LegalPageLayout
      title="Terms of Use"
      description="The rules that apply when you use Maryland Beer Atlas."
    >
      <LegalSection title="Acceptance of these terms">
        <p>
          By accessing or using {SITE_HOST} (the &quot;Site&quot;), you agree to
          these Terms of Use. If you do not agree, do not use the Site.
        </p>
      </LegalSection>

      <LegalSection title="Eligibility">
        <p>
          The Site is intended for people of legal drinking age. You must be at least 21
          years old to use the Site. If you are under 21, do not use the Site.
        </p>
      </LegalSection>

      <LegalSection title="Informational purpose and data accuracy">
        <p>
          Maryland Beer Atlas is an independent editorial guide. Brewery hours, amenities,
          availability, and operational status can change without notice. We work to verify
          information, but we cannot guarantee that every detail is current or complete.
          Always confirm details directly with the brewery before you visit.
        </p>
        <p>
          The Site is not affiliated with, endorsed by, or sponsored by the breweries,
          tourism organizations, or other businesses it covers unless we say so explicitly.
        </p>
      </LegalSection>

      <LegalSection title="Responsible drinking">
        <p>
          Please drink responsibly. You must be 21 or older to drink alcohol in Maryland.
          Never drink and drive. Use a designated driver, rideshare, or public transit
          between stops. Follow all applicable laws and the rules of each venue you visit.
        </p>
      </LegalSection>

      <LegalSection title="Your submissions">
        <p>
          If you submit a correction or other content through the Site, you represent that
          the information is accurate to the best of your knowledge and that you have the
          right to share it. You grant us a non-exclusive, worldwide, royalty-free license
          to use, edit, and publish your submission for operating and improving the Site.
        </p>
        <p>
          Do not submit unlawful, misleading, defamatory, or infringing content, or content
          that contains another person&apos;s private information without permission.
        </p>
      </LegalSection>

      <LegalSection title="Intellectual property">
        <p>
          The Site&apos;s original text, design, and branding are owned by Maryland Beer
          Atlas and are protected by applicable intellectual property laws. Brewery names,
          logos, photographs, and other third-party materials remain the property of their
          respective owners. You may link to the Site and share pages for personal,
          non-commercial use.
        </p>
      </LegalSection>

      <LegalSection title="Third-party links and services">
        <p>
          The Site links to third-party websites, maps, and services. We do not control
          those services and are not responsible for their content, availability, or
          privacy practices. Your use of a third-party service is governed by that
          service&apos;s terms and policies.
        </p>
      </LegalSection>

      <LegalSection title="Disclaimer of warranties">
        <p>
          The Site is provided &quot;as is&quot; and &quot;as available.&quot; To the
          fullest extent permitted by law, we disclaim all warranties, express or implied,
          including warranties of accuracy, fitness for a particular purpose, and
          non-infringement. We do not warrant that the Site will be uninterrupted, secure,
          or error-free.
        </p>
      </LegalSection>

      <LegalSection title="Limitation of liability">
        <p>
          To the fullest extent permitted by law, Maryland Beer Atlas and its operators will
          not be liable for indirect, incidental, special, consequential, or punitive
          damages, or for lost profits or data, arising from your use of or inability to use
          the Site. This includes decisions made or trips taken based on information on the
          Site.
        </p>
      </LegalSection>

      <LegalSection title="Indemnification">
        <p>
          You agree to indemnify and hold harmless Maryland Beer Atlas and its operators
          from claims, damages, losses, and expenses arising from your violation of these
          terms or your misuse of the Site.
        </p>
      </LegalSection>

      <LegalSection title="Governing law">
        <p>
          These terms are governed by the laws of the State of Maryland, without regard to
          conflict-of-law principles. Any dispute will be brought in a court of competent
          jurisdiction in Maryland.
        </p>
      </LegalSection>

      <LegalSection title="Changes to these terms">
        <p>
          We may update these terms from time to time. The &quot;Last updated&quot; date
          above shows the current version. Continued use of the Site after a change means
          you accept the updated terms.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions about these terms? Email{' '}
          <a
            className="font-semibold text-amber-600 hover:underline dark:text-amber-400"
            href={`mailto:${SITE_CONTACT_EMAIL}`}
          >
            {SITE_CONTACT_EMAIL}
          </a>{' '}
          or visit our{' '}
          <Link
            className="font-semibold text-amber-600 hover:underline dark:text-amber-400"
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
