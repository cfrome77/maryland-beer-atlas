import React from 'react';
import { SITE_CONTACT_EMAIL, SITE_ISSUES_URL, SITE_PRIVACY_EMAIL } from '@/lib/constants/legal';

const linkClassName = 'font-semibold text-amber-800 hover:underline dark:text-amber-400';

export function defaultContactEmail(channel: 'general' | 'privacy'): string | undefined {
  return channel === 'privacy' ? SITE_PRIVACY_EMAIL : SITE_CONTACT_EMAIL;
}

interface ContactLinkProps {
  channel: 'general' | 'privacy';
  className?: string;
  /** Overrides the configured mailbox; `null` forces the issue-tracker fallback. */
  email?: string | null;
}

/**
 * Publishes the mailbox for a channel, or the repository issue tracker while
 * the project has no domain and no monitored mailbox.
 */
export function ContactLink({ channel, className = linkClassName, email }: ContactLinkProps) {
  const resolved = email === undefined ? defaultContactEmail(channel) : email;

  if (!resolved) {
    return (
      <a className={className} href={SITE_ISSUES_URL}>
        the GitHub issue tracker
      </a>
    );
  }

  return (
    <a className={className} href={`mailto:${resolved}`}>
      {resolved}
    </a>
  );
}
