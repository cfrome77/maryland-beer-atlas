import { describe, expect, it } from 'vitest';
import { mockBreweries } from '../mock-data';
import { getDataFreshnessInfo } from '../../utils/freshness';

const LAUNCH_DATE = new Date('2026-12-14');

describe('Canonical mock data launch freshness', () => {
  it('marks every Verified brewery as fresh on the launch date', () => {
    const verifiedBreweries = mockBreweries.filter(
      (brewery) => brewery.verificationStatus === 'Verified'
    );

    expect(verifiedBreweries.length).toBeGreaterThan(0);
    for (const brewery of verifiedBreweries) {
      const freshness = getDataFreshnessInfo(brewery, LAUNCH_DATE);
      expect(freshness.freshnessCategory).toBe('fresh');
      expect(freshness.isStale).toBe(false);
    }
  });

  it('treats every record as checked on the launch date', () => {
    for (const brewery of mockBreweries) {
      expect(getDataFreshnessInfo(brewery, LAUNCH_DATE).daysSinceVerified).toBe(0);
    }
  });

  it('uses valid ISO verification dates that are not in the future', () => {
    for (const brewery of mockBreweries) {
      expect(brewery.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${brewery.lastVerified}T00:00:00`).getTime()).toBeLessThanOrEqual(
        LAUNCH_DATE.getTime()
      );

      for (const fieldVerification of Object.values(brewery.verification || {})) {
        if (!fieldVerification) continue;

        expect(fieldVerification.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(new Date(`${fieldVerification.checkedAt}T00:00:00`).getTime()).toBeLessThanOrEqual(
          LAUNCH_DATE.getTime()
        );
      }
    }
  });
});
