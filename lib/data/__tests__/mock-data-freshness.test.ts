import { describe, expect, it } from 'vitest';
import { canonicalBreweries } from '../mock-data';
import { getDataFreshnessInfo } from '../../utils/freshness';

const TODAY = new Date();
const TODAY_MIDNIGHT = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());

describe('Canonical mock data launch freshness', () => {
  it('marks every Verified brewery as fresh', () => {
    const verifiedBreweries = canonicalBreweries.filter(
      (brewery) => brewery.verificationStatus === 'Verified'
    );

    expect(verifiedBreweries.length).toBeGreaterThan(0);
    for (const brewery of verifiedBreweries) {
      const freshness = getDataFreshnessInfo(brewery, TODAY);
      expect(freshness.freshnessCategory).toBe('fresh');
      expect(freshness.isStale).toBe(false);
    }
  });

  it('reports a non-negative age for every record', () => {
    for (const brewery of canonicalBreweries) {
      const freshness = getDataFreshnessInfo(brewery, TODAY);
      expect(freshness.daysSinceVerified).not.toBeNull();
      expect(freshness.daysSinceVerified).toBeGreaterThanOrEqual(0);
    }
  });

  it('uses valid ISO verification dates that are not in the future', () => {
    for (const brewery of canonicalBreweries) {
      expect(brewery.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${brewery.lastVerified}T00:00:00`).getTime()).toBeLessThanOrEqual(
        TODAY_MIDNIGHT.getTime()
      );

      for (const fieldVerification of Object.values(brewery.verification || {})) {
        if (!fieldVerification) continue;

        expect(fieldVerification.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(new Date(`${fieldVerification.checkedAt}T00:00:00`).getTime()).toBeLessThanOrEqual(
          TODAY_MIDNIGHT.getTime()
        );
      }
    }
  });
});

