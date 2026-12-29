import { createHash } from 'node:crypto';
import { toUtcDate } from './events';

/**
 * Daily-salted hash: the same visitor collapses to one row per day and cannot
 * be linked across days, so no stable identifier is stored.
 */
export function visitorHash(
  ip: string,
  userAgent: string,
  salt: string,
  date: Date = new Date()
): string {
  return createHash('sha256')
    .update(`${toUtcDate(date)}|${ip}|${userAgent}|${salt}`)
    .digest('hex')
    .slice(0, 24);
}

export function getAnalyticsSalt(): string {
  return (
    process.env.ANALYTICS_HASH_SALT?.trim() ||
    process.env.SANITY_REVALIDATE_SECRET?.trim() ||
    `mba-${process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? 'local'}`
  );
}
