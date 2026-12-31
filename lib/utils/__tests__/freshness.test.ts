import { describe, it, expect } from 'vitest';
import {
  getDataFreshnessInfo,
  getHoursFreshnessInfo,
  getHoursVerificationDate,
  getVerificationScopeInfo,
  FRESH_THRESHOLD_DAYS,
  STALE_THRESHOLD_DAYS,
} from '../freshness';
import { Brewery } from '../../types';

describe('Data Freshness Utility', () => {
  const referenceDate = new Date(2025, 6, 1); // 2025-07-01 local midnight

  it('categorizes brewery verified within 90 days as fresh', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: '2025-06-15', // 16 days ago relative to 2025-07-01
      verificationStatus: 'Verified',
      verificationSource: 'Official Website',
    };

    const result = getDataFreshnessInfo(brewery, referenceDate);
    expect(result.isStale).toBe(false);
    expect(result.freshnessCategory).toBe('fresh');
    expect(result.daysSinceVerified).toBe(16);
    expect(result.verificationBadge.label).toBe('Identity Verified');
    expect(result.verificationScope.scope).toBe('identity_only');
    expect(result.freshnessSummary).toContain('Identity verified 16 days ago via Official Website');
    expect(result.freshnessSummary).toContain('Hours have not been checked');
  });

  it('categorizes brewery verified between 91 and 180 days as stale', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: '2025-02-15', // ~136 days ago
      verificationStatus: 'Verified',
      verificationSource: 'Official Website',
    };

    const result = getDataFreshnessInfo(brewery, referenceDate);
    expect(result.isStale).toBe(true);
    expect(result.freshnessCategory).toBe('stale');
    expect(result.verificationBadge.label).toBe('Stale Data');
    expect(result.freshnessSummary).toContain('Identity last verified 136 days ago');
    expect(result.freshnessSummary).toContain('Hours have not been checked');
  });

  it('categorizes brewery verified over 180 days ago as outdated', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: '2024-11-01', // > 180 days ago
      verificationStatus: 'Verified',
      verificationSource: 'Official Website',
    };

    const result = getDataFreshnessInfo(brewery, referenceDate);
    expect(result.isStale).toBe(true);
    expect(result.freshnessCategory).toBe('outdated');
    expect(result.verificationBadge.label).toBe('Outdated Verification');
    expect(result.freshnessSummary).toContain('Identity last confirmed over 6 months ago');
    expect(result.freshnessSummary).toContain('Hours have not been checked');
  });

  it('categorizes status "Needs Review" as outdated regardless of date', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: '2025-06-30', // 1 day ago
      verificationStatus: 'Needs Review',
      verificationSource: 'Community Alert',
    };

    const result = getDataFreshnessInfo(brewery, referenceDate);
    expect(result.isStale).toBe(true);
    expect(result.freshnessCategory).toBe('outdated');
    expect(result.verificationBadge.label).toBe('Needs Review');
    expect(result.freshnessSummary).toContain('Data flagged for review');
  });

  it('treats a recent community submission as unverified rather than stale', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: '2025-06-25', // 6 days ago
      verificationStatus: 'Community Submitted',
    };

    const result = getDataFreshnessInfo(brewery, referenceDate);
    expect(result.isStale).toBe(true);
    expect(result.freshnessCategory).toBe('unverified');
    expect(result.verificationBadge.label).toBe('Community Submitted');
    expect(result.freshnessSummary).toContain('Community-submitted data last checked');
    expect(result.freshnessSummary).not.toContain('Exceeds');
  });

  it('handles missing or unparseable lastVerified date safely', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: '',
      verificationStatus: 'Community Submitted',
    };

    const result = getDataFreshnessInfo(brewery, referenceDate);
    expect(result.isStale).toBe(true);
    expect(result.freshnessCategory).toBe('unverified');
    expect(result.daysSinceVerified).toBeNull();
    expect(result.freshnessSummary).toContain('No verified date available');
  });
});

describe('Verification scope and badge copy', () => {
  const referenceDate = new Date(2025, 6, 1); // 2025-07-01 local midnight

  function daysAgo(days: number): string {
    const date = new Date(2025, 6, 1);
    date.setDate(date.getDate() - days);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function verifiedField(checkedAt: string, verified = true) {
    return {
      verified,
      sourceType: 'Other' as const,
      checkedAt,
      confidence: 'High' as const,
    };
  }

  it('labels directory imports as identity verified when hours were never checked', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: daysAgo(10),
      verificationStatus: 'Verified',
      verificationSource: 'Maryland Brewers Association current member directory',
      verification: {
        general: verifiedField(daysAgo(10)),
        address: verifiedField(daysAgo(10)),
      },
    };

    const result = getDataFreshnessInfo(brewery, referenceDate);

    expect(result.verificationBadge.label).toBe('Identity Verified');
    expect(result.verificationScope.scope).toBe('identity_only');
    expect(result.verificationScope.identity.verified).toBe(true);
    expect(result.verificationScope.hours.verified).toBe(false);
    expect(result.freshnessSummary).toContain('Hours have not been checked');
  });

  it('claims hours verification only when the hours field has a fresh check', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: daysAgo(10),
      verificationStatus: 'Verified',
      verificationSource: 'Official Website',
      verification: {
        general: verifiedField(daysAgo(10)),
        hours: verifiedField(daysAgo(10)),
      },
    };

    const result = getDataFreshnessInfo(brewery, referenceDate);

    expect(result.verificationBadge.label).toBe('Hours & Identity Verified');
    expect(result.verificationScope.scope).toBe('identity_and_hours');
    expect(result.freshnessSummary).toContain('Hours and identity verified 10 days ago');
  });

  it('keeps the identity label when the hours check is stale', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: daysAgo(10),
      verificationStatus: 'Verified',
      verificationSource: 'Official Website',
      verification: {
        general: verifiedField(daysAgo(10)),
        hours: verifiedField(daysAgo(120)),
      },
    };

    const result = getDataFreshnessInfo(brewery, referenceDate);

    expect(result.verificationBadge.label).toBe('Identity Verified');
    expect(result.verificationScope.hours.isFresh).toBe(false);
    expect(result.freshnessSummary).toContain('Hours were last checked 120 days ago');
  });

  it('does not reuse lastVerified as an hours check when field data exists', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: daysAgo(10),
      verification: {
        general: verifiedField(daysAgo(10)),
      },
    };

    expect(getHoursVerificationDate(brewery)).toBeNull();
    expect(getHoursFreshnessInfo(brewery, referenceDate).isFresh).toBe(false);
  });

  it('reports field-level states for identity, address, hours, and amenities', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: daysAgo(10),
      verificationStatus: 'Verified',
      verification: {
        general: verifiedField(daysAgo(10)),
        address: verifiedField(daysAgo(10)),
        amenities: verifiedField(daysAgo(200)),
      },
    };

    const scope = getVerificationScopeInfo(brewery, referenceDate);

    expect(scope.identity.verified).toBe(true);
    expect(scope.address.verified).toBe(true);
    expect(scope.hours.verified).toBe(false);
    expect(scope.amenities.verified).toBe(true);
    expect(scope.amenities.isFresh).toBe(false);
  });
});

describe('Hours Freshness Utility', () => {
  const targetDate = new Date(2025, 5, 30); // 2025-06-30 local midnight

  function daysAgo(days: number): string {
    const date = new Date(2025, 5, 30);
    date.setDate(date.getDate() - days);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  it('prefers field-level hours verification over lastVerified', () => {
    const brewery: Partial<Brewery> = {
      lastVerified: daysAgo(365),
      verification: {
        general: {
          verified: true,
          sourceType: 'Official Website',
          checkedAt: daysAgo(365),
          confidence: 'High',
        },
        hours: {
          verified: true,
          sourceType: 'Official Website',
          checkedAt: daysAgo(10),
          confidence: 'High',
        },
      },
    };

    expect(getHoursVerificationDate(brewery)).toBe(daysAgo(10));
    const result = getHoursFreshnessInfo(brewery, targetDate);
    expect(result.verifiedAt).toBe(daysAgo(10));
    expect(result.daysSinceVerified).toBe(10);
    expect(result.freshnessCategory).toBe('fresh');
    expect(result.isFresh).toBe(true);
  });

  it('falls back to lastVerified when hours verification is absent', () => {
    const brewery: Partial<Brewery> = { lastVerified: daysAgo(120) };
    expect(getHoursVerificationDate(brewery)).toBe(daysAgo(120));
    expect(getHoursFreshnessInfo(brewery, targetDate).isFresh).toBe(false);
  });

  it('treats missing verification dates as unverified and stale', () => {
    const result = getHoursFreshnessInfo({}, targetDate);
    expect(result.verifiedAt).toBeNull();
    expect(result.daysSinceVerified).toBeNull();
    expect(result.freshnessCategory).toBe('unverified');
    expect(result.isFresh).toBe(false);
    expect(result.isStale).toBe(true);
  });

  it('reuses the shared 90/180-day thresholds at every boundary', () => {
    expect(FRESH_THRESHOLD_DAYS).toBe(90);
    expect(STALE_THRESHOLD_DAYS).toBe(180);

    const expectations: Array<[number, string, boolean]> = [
      [89, 'fresh', true],
      [90, 'fresh', true],
      [91, 'stale', false],
      [179, 'stale', false],
      [180, 'stale', false],
      [181, 'outdated', false],
    ];

    for (const [days, category, isFresh] of expectations) {
      const result = getHoursFreshnessInfo({ lastVerified: daysAgo(days) }, targetDate);
      expect(result.daysSinceVerified).toBe(days);
      expect(result.freshnessCategory).toBe(category);
      expect(result.isFresh).toBe(isFresh);
      expect(result.isStale).toBe(!isFresh);
    }
  });
});
