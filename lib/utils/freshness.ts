import { Brewery, VerificationStatus } from '../types';
import {
  FRESH_THRESHOLD_DAYS,
  STALE_THRESHOLD_DAYS,
  VERIFICATION_CADENCE,
} from '../constants/data-verification';

export { FRESH_THRESHOLD_DAYS, STALE_THRESHOLD_DAYS };

export type FreshnessCategory = 'fresh' | 'stale' | 'outdated' | 'unverified';

/**
 * What a record's verification actually covers. Identity checks (name,
 * location, contact details) are separate from operating checks such as hours
 * and amenities, so a directory import can be identity-verified without its
 * hours ever having been checked.
 */
export type VerificationScope =
  | 'identity_and_hours'
  | 'identity_only'
  | 'hours_only'
  | 'none';

export interface FieldVerificationState {
  verified: boolean;
  checkedAt: string | null;
  daysSinceVerified: number | null;
  isFresh: boolean;
}

export interface VerificationScopeInfo {
  identity: FieldVerificationState;
  address: FieldVerificationState;
  hours: FieldVerificationState;
  amenities: FieldVerificationState;
  scope: VerificationScope;
}

export interface VerificationBadgeInfo {
  label: string;
  variant: 'verified' | 'stale' | 'needs_review' | 'community';
  colorClass: string;
}

export interface DataFreshnessInfo {
  isStale: boolean;
  freshnessCategory: FreshnessCategory;
  daysSinceVerified: number | null;
  verificationBadge: VerificationBadgeInfo;
  freshnessSummary: string;
  verificationScope: VerificationScopeInfo;
}

export interface HoursVerificationSource {
  lastVerified?: string | null;
  verification?: {
    hours?: { verified?: boolean; checkedAt?: string | null } | null;
  } | null;
}

export interface HoursFreshnessInfo {
  verifiedAt: string | null;
  daysSinceVerified: number | null;
  freshnessCategory: FreshnessCategory;
  isFresh: boolean;
  isStale: boolean;
}

interface VerificationFieldSource {
  verified?: boolean;
  checkedAt?: string | null;
}

/**
 * Date the hours were last checked.
 *
 * Field-level hours verification wins. When a record has field-level
 * verification data but no hours entry, the record-wide `lastVerified` date
 * describes the identity check only, so it must not be presented as an hours
 * check. Records without any field-level data keep the legacy fallback.
 */
export function getHoursVerificationDate(
  brewery: HoursVerificationSource
): string | null {
  const hoursField = brewery.verification?.hours;
  if (hoursField) {
    return hoursField.verified === false ? null : hoursField.checkedAt || null;
  }

  if (brewery.verification) return null;

  return brewery.lastVerified || null;
}

/**
 * Evaluates whether displayed operating hours are still trustworthy.
 * Only hours checked within the hours cadence may be presented as current.
 */
export function getHoursFreshnessInfo(
  brewery: HoursVerificationSource,
  targetDate: Date = new Date()
): HoursFreshnessInfo {
  const verifiedAt = getHoursVerificationDate(brewery);
  const daysSinceVerified = getDaysSince(verifiedAt, targetDate);

  if (daysSinceVerified === null) {
    return {
      verifiedAt,
      daysSinceVerified: null,
      freshnessCategory: 'unverified',
      isFresh: false,
      isStale: true,
    };
  }

  if (daysSinceVerified <= VERIFICATION_CADENCE.hours.intervalDays) {
    return {
      verifiedAt,
      daysSinceVerified,
      freshnessCategory: 'fresh',
      isFresh: true,
      isStale: false,
    };
  }

  if (daysSinceVerified <= STALE_THRESHOLD_DAYS) {
    return {
      verifiedAt,
      daysSinceVerified,
      freshnessCategory: 'stale',
      isFresh: false,
      isStale: true,
    };
  }

  return {
    verifiedAt,
    daysSinceVerified,
    freshnessCategory: 'outdated',
    isFresh: false,
    isStale: true,
  };
}

/**
 * Reports which fields were actually checked. Identity, address, hours, and
 * amenities are evaluated separately so the UI can name what is verified and
 * what is still unknown.
 */
export function getVerificationScopeInfo(
  brewery: Partial<Brewery>,
  targetDate: Date = new Date()
): VerificationScopeInfo {
  const identity = evaluateField(
    resolveIdentityField(brewery),
    FRESH_THRESHOLD_DAYS,
    targetDate
  );
  const address = evaluateField(
    brewery.verification?.address,
    FRESH_THRESHOLD_DAYS,
    targetDate
  );
  const hours = evaluateField(
    resolveHoursField(brewery),
    VERIFICATION_CADENCE.hours.intervalDays,
    targetDate
  );
  const amenities = evaluateField(
    brewery.verification?.amenities,
    VERIFICATION_CADENCE.amenities.intervalDays,
    targetDate
  );

  let scope: VerificationScope = 'none';
  if (identity.verified && hours.verified) {
    scope = 'identity_and_hours';
  } else if (identity.verified) {
    scope = 'identity_only';
  } else if (hours.verified) {
    scope = 'hours_only';
  }

  return { identity, address, hours, amenities, scope };
}

/**
 * Parses a YYYY-MM-DD date string safely into a Date object at midnight local time.
 */
function parseDateString(dateStr?: string | null): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const parts = dateStr.trim().split('-');
  if (parts.length !== 3) return null;

  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);

  if (isNaN(year) || isNaN(month) || isNaN(day)) return null;
  return new Date(year, month, day);
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Day number for a calendar date, normalised to UTC so daylight-saving
 * transitions cannot shorten or lengthen a day and skew the difference.
 */
function dayNumber(year: number, month: number, day: number): number {
  return Date.UTC(year, month, day) / MS_PER_DAY;
}

function getDaysSince(dateStr: string | null, targetDate: Date): number | null {
  const parsedDate = parseDateString(dateStr);
  if (!parsedDate) return null;

  const targetDay = dayNumber(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate()
  );
  const verifiedDay = dayNumber(
    parsedDate.getFullYear(),
    parsedDate.getMonth(),
    parsedDate.getDate()
  );
  return Math.max(0, targetDay - verifiedDay);
}

function evaluateField(
  field: VerificationFieldSource | null | undefined,
  intervalDays: number,
  targetDate: Date
): FieldVerificationState {
  const verified = field?.verified === true;
  const checkedAt = verified ? field?.checkedAt || null : null;
  const daysSinceVerified = verified ? getDaysSince(checkedAt, targetDate) : null;

  return {
    verified,
    checkedAt,
    daysSinceVerified,
    isFresh: daysSinceVerified !== null && daysSinceVerified <= intervalDays,
  };
}

function resolveIdentityField(
  brewery: Partial<Brewery>
): VerificationFieldSource | null {
  if (brewery.verification?.general) return brewery.verification.general;
  if (brewery.verification) return null;

  if (brewery.verificationStatus === 'Verified' && brewery.lastVerified) {
    return { verified: true, checkedAt: brewery.lastVerified };
  }

  return null;
}

function resolveHoursField(
  brewery: Partial<Brewery>
): VerificationFieldSource | null {
  // Only an explicit hours check counts as hours verification. `lastVerified`
  // describes the record-wide identity check.
  return brewery.verification?.hours ?? null;
}

function formatDaysAgo(days: number | null): string {
  if (days === null) return 'at an unknown date';
  return days === 0 ? 'today' : `${days} day${days === 1 ? '' : 's'} ago`;
}

function describeHoursCheck(hours: FieldVerificationState): string {
  if (!hours.verified) return 'Hours have not been checked.';
  if (hours.daysSinceVerified === null) {
    return 'Hours were checked, but the check date is not recorded.';
  }
  return `Hours were last checked ${formatDaysAgo(hours.daysSinceVerified)} and may be out of date.`;
}

/**
 * Evaluates brewery data freshness and verification metadata against standard thresholds.
 *
 * Rules:
 * - Fresh: Verified within FRESH_THRESHOLD_DAYS (<= 90 days) and status is 'Verified'.
 * - Stale: Verified between FRESH_THRESHOLD_DAYS (91 days) and STALE_THRESHOLD_DAYS (180 days).
 * - Outdated: Verification is older than STALE_THRESHOLD_DAYS (> 180 days) OR status is 'Needs Review'.
 * - Unverified: Data status is 'Community Submitted' without direct verification or lacks valid verification date.
 *
 * The badge names what was verified. A record imported from a membership
 * directory can be identity-verified while its hours remain unchecked, so the
 * badge never claims "hours verified" unless the hours field has a fresh check.
 */
export function getDataFreshnessInfo(
  brewery: Partial<Brewery>,
  targetDate: Date = new Date()
): DataFreshnessInfo {
  const status: VerificationStatus = brewery.verificationStatus || 'Community Submitted';
  const verificationScope = getVerificationScopeInfo(brewery, targetDate);
  const daysSinceVerified = getDaysSince(brewery.lastVerified ?? null, targetDate);

  // 1. Check for 'Needs Review' status
  if (status === 'Needs Review') {
    return {
      isStale: true,
      freshnessCategory: 'outdated',
      daysSinceVerified,
      verificationScope,
      verificationBadge: {
        label: 'Needs Review',
        variant: 'needs_review',
        colorClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30',
      },
      freshnessSummary:
        brewery.verificationSource
          ? `Data flagged for review (Source: ${brewery.verificationSource}). Re-verification recommended before visiting.`
          : 'Data flagged for review. Re-verification recommended before visiting.',
    };
  }

  // 2. Check for missing or unverified date
  if (daysSinceVerified === null) {
    return {
      isStale: true,
      freshnessCategory: 'unverified',
      daysSinceVerified: null,
      verificationScope,
      verificationBadge: {
        label: status === 'Community Submitted' ? 'Community Submitted' : 'Unverified Data',
        variant: status === 'Community Submitted' ? 'community' : 'stale',
        colorClass: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/30',
      },
      freshnessSummary: 'No verified date available. Details have not been independently confirmed recently.',
    };
  }

  const source = brewery.verificationSource || 'Official Source';
  const verifiedAgo = formatDaysAgo(daysSinceVerified);

  // 3. Category based on days since last verification
  if (status === 'Verified' && daysSinceVerified <= FRESH_THRESHOLD_DAYS) {
    if (verificationScope.identity.verified && verificationScope.hours.isFresh) {
      return {
        isStale: false,
        freshnessCategory: 'fresh',
        daysSinceVerified,
        verificationScope,
        verificationBadge: {
          label: 'Hours & Identity Verified',
          variant: 'verified',
          colorClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
        },
        freshnessSummary: `Hours and identity verified ${verifiedAgo} via ${source}.`,
      };
    }

    if (verificationScope.identity.verified) {
      return {
        isStale: false,
        freshnessCategory: 'fresh',
        daysSinceVerified,
        verificationScope,
        verificationBadge: {
          label: 'Identity Verified',
          variant: 'verified',
          colorClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
        },
        freshnessSummary: `Identity verified ${verifiedAgo} via ${source}. ${describeHoursCheck(
          verificationScope.hours
        )}`,
      };
    }

    if (verificationScope.hours.isFresh) {
      return {
        isStale: false,
        freshnessCategory: 'fresh',
        daysSinceVerified,
        verificationScope,
        verificationBadge: {
          label: 'Hours Verified',
          variant: 'verified',
          colorClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
        },
        freshnessSummary: `Hours verified ${verifiedAgo} via ${source}. Brewery identity has not been confirmed.`,
      };
    }

    return {
      isStale: false,
      freshnessCategory: 'fresh',
      daysSinceVerified,
      verificationScope,
      verificationBadge: {
        label: 'Recently Verified',
        variant: 'verified',
        colorClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
      },
      freshnessSummary: `Verified ${verifiedAgo} via ${source}. Field-level checks are not available.`,
    };
  }

  // A recent community submission is still unverified. Age alone should not
  // label it "stale" when nobody has independently checked the record.
  if (status !== 'Verified' && daysSinceVerified <= STALE_THRESHOLD_DAYS) {
    return {
      isStale: true,
      freshnessCategory: 'unverified',
      daysSinceVerified,
      verificationScope,
      verificationBadge: {
        label: 'Community Submitted',
        variant: 'community',
        colorClass: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/30',
      },
      freshnessSummary: `Community-submitted data last checked ${verifiedAgo} (${brewery.lastVerified}). Not independently verified; confirm details before visiting.`,
    };
  }

  if (daysSinceVerified <= STALE_THRESHOLD_DAYS) {
    return {
      isStale: true,
      freshnessCategory: 'stale',
      daysSinceVerified,
      verificationScope,
      verificationBadge: {
        label: 'Stale Data',
        variant: 'stale',
        colorClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30',
      },
      freshnessSummary:
        verificationScope.identity.verified && !verificationScope.hours.verified
          ? `Identity last verified ${daysSinceVerified} days ago (${brewery.lastVerified}). Hours have not been checked. Operating details may have changed.`
          : `Last verified ${daysSinceVerified} days ago (${brewery.lastVerified}). Operating details may have changed.`,
    };
  }

  // > STALE_THRESHOLD_DAYS (> 180 days)
  return {
    isStale: true,
    freshnessCategory: 'outdated',
    daysSinceVerified,
    verificationScope,
    verificationBadge: {
      label:
        status === 'Community Submitted'
          ? 'Community Submitted (Outdated)'
          : 'Outdated Verification',
      variant: status === 'Community Submitted' ? 'community' : 'stale',
      colorClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30',
    },
    freshnessSummary:
      verificationScope.identity.verified && !verificationScope.hours.verified
        ? `Identity last confirmed over 6 months ago (${brewery.lastVerified}). Hours have not been checked. Data should be re-verified with brewery official channels.`
        : `Last confirmed over 6 months ago (${brewery.lastVerified}). Data should be re-verified with brewery official channels.`,
  };
}
