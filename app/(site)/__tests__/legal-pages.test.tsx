import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import sitemap from '../../sitemap';
import { Footer } from '@/components/layout/footer';
import PrivacyPolicyPage, { metadata as privacyMetadata } from '../privacy/page';
import TermsOfUsePage, { metadata as termsMetadata } from '../terms/page';
import AboutPage, { metadata as aboutMetadata } from '../about/page';
import ContactPage, { metadata as contactMetadata } from '../contact/page';
import TrailsDirectoryPage from '../trails/page';
import {
  DATA_ACCURACY_DISCLAIMER,
  DATA_ATTRIBUTION_NOTE,
  DATA_ATTRIBUTION_SOURCES,
  LEGAL_LINKS,
  RESPONSIBLE_DRINKING_NOTICE,
  SITE_CONTACT_EMAIL,
  SITE_GITHUB_URL,
  SITE_ISSUES_URL,
  SITE_PRIVACY_EMAIL,
} from '@/lib/constants/legal';
import { ContactLink } from '@/components/layout/contact-link';
import { SITE_HOST } from '@/lib/seo/brand';
import { getAnalyticsWebsiteId } from '@/lib/analytics/consent';

const LEGAL_ROUTES = ['/about', '/contact', '/privacy', '/terms'];

const privacyContactHref = SITE_PRIVACY_EMAIL ? `mailto:${SITE_PRIVACY_EMAIL}` : SITE_ISSUES_URL;
const privacyContactName = SITE_PRIVACY_EMAIL ?? /the GitHub issue tracker/i;

describe('Legal and trust pages', () => {
  it('includes every legal page in the sitemap', async () => {
    const urls = (await sitemap()).map((entry) => entry.url);

    for (const route of LEGAL_ROUTES) {
      expect(urls).toContain(`https://marylandbeeratlas.com${route}`);
    }
  });

  it('exports canonical metadata for each legal page', () => {
    expect(privacyMetadata.alternates?.canonical).toBe('/privacy');
    expect(termsMetadata.alternates?.canonical).toBe('/terms');
    expect(aboutMetadata.alternates?.canonical).toBe('/about');
    expect(contactMetadata.alternates?.canonical).toBe('/contact');

    expect(privacyMetadata.title).toContain('Privacy Policy');
    expect(termsMetadata.title).toContain('Terms of Use');
    expect(aboutMetadata.title).toContain('About');
    expect(contactMetadata.title).toContain('Contact');
  });

  it('links to every legal page from the footer', () => {
    render(<Footer />);

    for (const link of LEGAL_LINKS) {
      const links = screen.getAllByRole('link', { name: link.label });
      expect(links.some((anchor) => anchor.getAttribute('href') === link.href)).toBe(true);
    }
  });

  it('links staff to the Content Studio from the footer in a new tab', () => {
    render(<Footer />);

    const studioLink = screen.getByRole('link', { name: /Content Studio/ });
    expect(studioLink).toHaveAttribute('href', '/studio');
    expect(studioLink).toHaveAttribute('target', '_blank');
    expect(studioLink.getAttribute('rel')).toContain('noopener');
  });

  it('shows responsible-drinking and data-accuracy notices in the footer', () => {
    render(<Footer />);

    expect(
      screen.getByText(/Please drink responsibly/i)
    ).toHaveTextContent(RESPONSIBLE_DRINKING_NOTICE);
    expect(
      screen.getByText(/Hours, availability, and operational status can change/i)
    ).toHaveTextContent(DATA_ACCURACY_DISCLAIMER);
  });

  it('covers geolocation, submitted PII, third parties, retention, and MODPA rights', () => {
    render(<PrivacyPolicyPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: /Privacy Policy/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/browser&apos;s geolocation|browser's geolocation/i)).toBeInTheDocument();
    expect(screen.getByText(/reporter name and email address/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Sanity/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/OpenStreetMap/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Stadia Maps/i).length).toBeGreaterThan(0);
    expect(
      screen.queryByText(/Tile requests are sent to OpenStreetMap tile servers/i)
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByText(/Maryland Online Data Privacy Act/i).length
    ).toBeGreaterThan(0);
    expect(screen.getByText(/Data retention/i)).toBeInTheDocument();
    expect(screen.getByText(/do not sell personal information/i)).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: privacyContactName })) {
      expect(link).toHaveAttribute('href', privacyContactHref);
    }
  });

  it('names the configured site host in legal copy without breaking the sentence spacing', () => {
    render(<PrivacyPolicyPage />);

    expect(
      screen.getByText(new RegExp(`operates\\s+${SITE_HOST.replace(/\./g, '\\.')}\\.`))
    ).toBeInTheDocument();
  });

  it('describes analytics exactly as this deployment runs it', () => {
    render(<PrivacyPolicyPage />);

    if (getAnalyticsWebsiteId()) {
      expect(screen.getByText(/Accept analytics/i)).toBeInTheDocument();
      expect(screen.getByText(/mba-analytics-consent/i)).toBeInTheDocument();
    } else {
      expect(screen.getByText(/does not load any analytics service/i)).toBeInTheDocument();
      expect(screen.queryByText(/Accept analytics/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/mba-analytics-consent/i)).not.toBeInTheDocument();
    }
  });

  it('links legal copy to a mailbox when one is published and to issues otherwise', () => {
    const { unmount } = render(<ContactLink channel="general" email="hello@example.com" />);
    expect(screen.getByRole('link', { name: 'hello@example.com' })).toHaveAttribute(
      'href',
      'mailto:hello@example.com'
    );
    unmount();

    render(<ContactLink channel="general" email={null} />);
    expect(screen.getByRole('link', { name: /GitHub issue tracker/i })).toHaveAttribute(
      'href',
      SITE_ISSUES_URL
    );
  });

  it('renders terms with eligibility, responsible drinking, and accuracy disclaimers', () => {
    render(<TermsOfUsePage />);

    expect(
      screen.getByRole('heading', { level: 1, name: /Terms of Use/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/at least 21 years old/i)).toBeInTheDocument();
    expect(screen.getByText(/Informational purpose and data accuracy/i)).toBeInTheDocument();
    expect(screen.getByText(/Responsible drinking/i)).toBeInTheDocument();
    expect(screen.getByText(/Governing law/i)).toBeInTheDocument();
  });

  it('renders an about page with mission and independence details', () => {
    render(<AboutPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: /About Maryland Beer Atlas/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Our mission/i)).toBeInTheDocument();
    expect(screen.getByText(/Independence and editorial policy/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Data accuracy disclaimer')).toBeInTheDocument();
  });

  it('credits OpenStreetMap and Open Brewery DB on the about page', () => {
    render(<AboutPage />);

    const attribution = screen.getByLabelText('Data attribution');
    expect(attribution).toHaveTextContent(DATA_ATTRIBUTION_NOTE);

    for (const source of DATA_ATTRIBUTION_SOURCES) {
      const link = within(attribution).getByRole('link', { name: source.label });
      expect(link).toHaveAttribute('href', source.href);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('credits OpenStreetMap and Open Brewery DB in the site footer', () => {
    render(<Footer />);

    const attribution = screen.getByLabelText('Data attribution');
    expect(attribution).toHaveTextContent(DATA_ATTRIBUTION_NOTE);

    expect(
      within(attribution).getByRole('link', { name: '© OpenStreetMap contributors' })
    ).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
    expect(
      within(attribution).getByRole('link', { name: 'Open Brewery DB' })
    ).toHaveAttribute('href', 'https://www.openbrewerydb.org/');
  });

  it('renders contact methods for general questions, privacy requests, and corrections', () => {
    render(<ContactPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: /Contact Maryland Beer Atlas/i })
    ).toBeInTheDocument();

    if (SITE_CONTACT_EMAIL) {
      expect(
        screen.getByRole('link', { name: new RegExp(SITE_CONTACT_EMAIL) })
      ).toHaveAttribute('href', `mailto:${SITE_CONTACT_EMAIL}`);
    }
    if (SITE_PRIVACY_EMAIL) {
      expect(
        screen.getByRole('link', { name: new RegExp(SITE_PRIVACY_EMAIL) })
      ).toHaveAttribute('href', `mailto:${SITE_PRIVACY_EMAIL}`);
    }
    if (!SITE_CONTACT_EMAIL && !SITE_PRIVACY_EMAIL) {
      expect(
        screen.getByRole('link', { name: /Open an issue on GitHub/i })
      ).toHaveAttribute('href', SITE_ISSUES_URL);
      expect(screen.getByText(/have not published a mailbox yet/i)).toBeInTheDocument();
    }

    expect(
      screen.getByRole('link', { name: new RegExp(SITE_GITHUB_URL.replace(/^https?:\/\//, '')) })
    ).toHaveAttribute('href', SITE_GITHUB_URL);
  });

  it('shows the responsible-drinking and data-accuracy notices on trail pages', async () => {
    const page = await TrailsDirectoryPage();
    render(page);

    expect(screen.getByLabelText('Responsible drinking notice')).toHaveTextContent(
      RESPONSIBLE_DRINKING_NOTICE
    );
    expect(screen.getByLabelText('Data accuracy disclaimer')).toHaveTextContent(
      DATA_ACCURACY_DISCLAIMER
    );
  });
});
