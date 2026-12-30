function publicValue(value: string | undefined): string | undefined {
  return value?.trim() || undefined;
}

/**
 * Public inboxes stay unset until the project owns a domain and a monitored
 * mailbox; the legal pages fall back to the repository issue tracker.
 */
export const SITE_CONTACT_EMAIL = publicValue(process.env.NEXT_PUBLIC_CONTACT_EMAIL);
export const SITE_PRIVACY_EMAIL = publicValue(process.env.NEXT_PUBLIC_PRIVACY_EMAIL);

export const SITE_GITHUB_URL =
  publicValue(process.env.NEXT_PUBLIC_GITHUB_URL)?.replace(/\/$/, '') ||
  'https://github.com/cfrome77/maryland-beer-atlas';
export const SITE_GITHUB_LABEL = SITE_GITHUB_URL.replace(/^https?:\/\//, '');
export const SITE_ISSUES_URL = `${SITE_GITHUB_URL}/issues`;

export const LEGAL_LAST_UPDATED = 'December 24, 2026';

export const RESPONSIBLE_DRINKING_NOTICE =
  'Please drink responsibly. You must be 21 or older to drink alcohol in Maryland. Never drink and drive. Use a designated driver, rideshare, or public transit between trail stops.';

export const DATA_ACCURACY_DISCLAIMER =
  'Hours, availability, and operational status can change without notice. Verify details directly with the brewery before you visit. Maryland Beer Atlas is an independent guide and is not affiliated with the breweries listed.';

export const DATA_ATTRIBUTION_NOTE =
  'Brewery facts are compiled from public sources and corrected by the maintainers.';

export const DATA_ATTRIBUTION_SOURCES = [
  {
    label: '© OpenStreetMap contributors',
    href: 'https://www.openstreetmap.org/copyright',
  },
  {
    label: 'Open Brewery DB',
    href: 'https://www.openbrewerydb.org/',
  },
] as const;

export const LEGAL_LINKS = [
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Use' },
] as const;
