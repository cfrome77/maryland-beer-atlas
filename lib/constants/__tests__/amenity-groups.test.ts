import { describe, expect, it } from 'vitest';
import {
  AMENITY_GROUPS,
  AMENITY_GROUP_IDS,
  getAmenityGroup,
  getAmenityGroupByLabel,
  getAmenityGroups,
  getUngroupedAmenities,
  matchesAmenityGroup,
} from '../amenity-groups';
import { BREWERY_AMENITIES } from '../amenities';

describe('visitor-facing amenity groups', () => {
  it('uses stable, unique ids and covers every group with at least one raw amenity', () => {
    expect(new Set(AMENITY_GROUP_IDS).size).toBe(AMENITY_GROUPS.length);
    AMENITY_GROUPS.forEach((group) => {
      expect(group.members.length).toBeGreaterThan(0);
    });
  });

  it('maps only raw amenities that exist in the canonical taxonomy', () => {
    const canonical = new Set<string>(BREWERY_AMENITIES);
    AMENITY_GROUPS.forEach((group) => {
      group.members.forEach((member) => {
        expect(canonical.has(member)).toBe(true);
      });
    });
  });

  it('does not assign a raw amenity to more than one group', () => {
    const seen = new Map<string, string>();
    AMENITY_GROUPS.forEach((group) => {
      group.members.forEach((member) => {
        expect(seen.has(member)).toBe(false);
        seen.set(member, group.id);
      });
    });
  });

  it('returns matching groups in canonical order and ignores unknown values', () => {
    const groups = getAmenityGroups([
      'Dog Friendly',
      'Food Trucks',
      'Outdoor Patio',
      'Historic Memorabilia',
    ]);

    expect(groups.map((group) => group.id)).toEqual([
      'food',
      'outdoor',
      'dog-friendly',
    ]);
  });

  it('matches group ids and resolves labels for URL/back-compat lookups', () => {
    expect(matchesAmenityGroup(['Food Vendors'], 'food')).toBe(true);
    expect(matchesAmenityGroup(['Food Vendors'], 'outdoor')).toBe(false);
    expect(matchesAmenityGroup(['Food Vendors'], 'unknown')).toBe(false);

    expect(getAmenityGroup('dog-friendly')?.label).toBe('Dog Friendly');
    expect(getAmenityGroupByLabel('Live Music & Events')?.id).toBe('live-music');
    expect(getAmenityGroupByLabel('Live Music')?.id).toBe('live-music');
    expect(getAmenityGroup('missing')).toBeUndefined();
  });

  it('lists raw amenities that are not represented by a visitor need', () => {
    expect(
      getUngroupedAmenities([
        'Dog Friendly',
        'Historic Memorabilia',
        'Sustainable Focus',
      ])
    ).toEqual(['Historic Memorabilia', 'Sustainable Focus']);
  });
});
