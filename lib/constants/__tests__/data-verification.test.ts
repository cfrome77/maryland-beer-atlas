import { describe, expect, it } from 'vitest';
import {
  DATA_OPERATIONS_OWNER,
  FRESH_THRESHOLD_DAYS,
  STALE_THRESHOLD_DAYS,
  VERIFICATION_CADENCE,
  getVerificationDueDate,
  isVerificationDue,
} from '../data-verification';
import {
  FRESH_THRESHOLD_DAYS as FRESH_THRESHOLD_DAYS_FROM_UTILS,
  STALE_THRESHOLD_DAYS as STALE_THRESHOLD_DAYS_FROM_UTILS,
} from '../../utils/freshness';

function localIsoDate(date: Date | null): string | null {
  if (!date) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('Verification cadence', () => {
  it('owns the freshness thresholds and re-exports them for existing callers', () => {
    expect(FRESH_THRESHOLD_DAYS).toBe(90);
    expect(STALE_THRESHOLD_DAYS).toBe(180);
    expect(FRESH_THRESHOLD_DAYS_FROM_UTILS).toBe(FRESH_THRESHOLD_DAYS);
    expect(STALE_THRESHOLD_DAYS_FROM_UTILS).toBe(STALE_THRESHOLD_DAYS);
  });

  it('defines an owner and cadence for status, hours, and amenities', () => {
    expect(Object.keys(VERIFICATION_CADENCE).sort()).toEqual(['amenities', 'hours', 'status']);

    for (const cadence of Object.values(VERIFICATION_CADENCE)) {
      expect(cadence.owner).toBe(DATA_OPERATIONS_OWNER);
      expect(cadence.intervalDays).toBeGreaterThan(0);
      expect(cadence.source.length).toBeGreaterThan(0);
    }

    expect(VERIFICATION_CADENCE.status.intervalDays).toBe(30);
    expect(VERIFICATION_CADENCE.hours.intervalDays).toBe(FRESH_THRESHOLD_DAYS);
    expect(VERIFICATION_CADENCE.amenities.intervalDays).toBe(STALE_THRESHOLD_DAYS);
  });

  it('calculates the due date for each field', () => {
    expect(localIsoDate(getVerificationDueDate('2026-12-14', 'status'))).toBe('2027-01-13');
    expect(localIsoDate(getVerificationDueDate('2026-12-14', 'hours'))).toBe('2027-03-14');
    expect(localIsoDate(getVerificationDueDate('2026-12-14', 'amenities'))).toBe('2027-06-12');
  });

  it('reports a field as due on or after its cadence boundary', () => {
    expect(isVerificationDue('2026-12-14', 'status', new Date('2027-01-12'))).toBe(false);
    expect(isVerificationDue('2026-12-14', 'status', new Date('2027-01-13'))).toBe(true);
    expect(isVerificationDue('2026-12-14', 'hours', new Date('2027-03-14'))).toBe(true);
  });

  it('treats missing or malformed dates as due', () => {
    expect(getVerificationDueDate(null, 'hours')).toBeNull();
    expect(getVerificationDueDate('not-a-date', 'hours')).toBeNull();
    expect(isVerificationDue(undefined, 'amenities')).toBe(true);
    expect(isVerificationDue('2026-02-30', 'hours')).toBe(true);
  });
});
