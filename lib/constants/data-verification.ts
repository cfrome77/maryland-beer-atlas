/**
 * Public freshness thresholds shared by badges, audits, and the runbook.
 *
 * This module owns the thresholds so verification copy and tooling cannot drift
 * apart. `lib/utils/freshness.ts` re-exports them for existing callers.
 */
export const FRESH_THRESHOLD_DAYS = 90;
export const STALE_THRESHOLD_DAYS = 180;

export type VerificationField = 'status' | 'hours' | 'amenities';

export interface VerificationCadence {
  field: VerificationField;
  label: string;
  intervalDays: number;
  owner: string;
  source: string;
  notes: string;
}

/**
 * Data operations owner responsible for keeping operating facts current.
 * The runbook in docs/data-operations.md names the backup owner and escalation path.
 */
export const DATA_OPERATIONS_OWNER = 'Data Operations Lead (repository maintainer)';

/**
 * Re-verification cadence for volatile operating facts.
 *
 * Hours and amenities align with the public freshness thresholds so a record is
 * re-checked before it turns stale. Status changes faster and is checked monthly.
 */
export const VERIFICATION_CADENCE: Record<VerificationField, VerificationCadence> = {
  status: {
    field: 'status',
    label: 'Operating status',
    intervalDays: 30,
    owner: DATA_OPERATIONS_OWNER,
    source: 'Official website, social media, or direct brewery contact',
    notes: 'Confirm open, temporarily closed, relocating, or permanently closed. Escalate closures immediately.',
  },
  hours: {
    field: 'hours',
    label: 'Operating hours',
    intervalDays: FRESH_THRESHOLD_DAYS,
    owner: DATA_OPERATIONS_OWNER,
    source: 'Official website, Google Business Profile, or direct brewery contact',
    notes: 'Re-check before holiday periods, daylight-saving changes, and seasonal patio hours.',
  },
  amenities: {
    field: 'amenities',
    label: 'Amenities',
    intervalDays: STALE_THRESHOLD_DAYS,
    owner: DATA_OPERATIONS_OWNER,
    source: 'Official website or recent visitor reports',
    notes: 'Confirm food trucks, dog friendliness, outdoor seating, tours, and accessibility features.',
  },
};

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseIsoDate(dateStr?: string | null): Date | null {
  if (!dateStr || !ISO_DATE_REGEX.test(dateStr)) return null;

  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

/**
 * Returns the date a verification field becomes due for review, or null when
 * the stored date is missing or malformed.
 */
export function getVerificationDueDate(
  lastVerified?: string | null,
  field: VerificationField = 'hours'
): Date | null {
  const verifiedDate = parseIsoDate(lastVerified);
  if (!verifiedDate) return null;

  const dueDate = new Date(verifiedDate);
  dueDate.setDate(dueDate.getDate() + VERIFICATION_CADENCE[field].intervalDays);
  return dueDate;
}

/**
 * Reports whether a verification field is due for review on the target date.
 * Missing or malformed verification dates are always treated as due.
 */
export function isVerificationDue(
  lastVerified: string | null | undefined,
  field: VerificationField,
  targetDate: Date = new Date()
): boolean {
  const dueDate = getVerificationDueDate(lastVerified, field);
  if (!dueDate) return true;

  const targetDay = Date.UTC(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate()
  );
  const dueDay = Date.UTC(
    dueDate.getFullYear(),
    dueDate.getMonth(),
    dueDate.getDate()
  );

  return targetDay >= dueDay;
}
