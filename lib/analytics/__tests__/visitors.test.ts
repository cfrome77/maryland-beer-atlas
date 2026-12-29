import { describe, expect, it } from 'vitest';
import { visitorHash } from '../visitors';

describe('visitor hashing', () => {
  const day = new Date('2026-12-24T10:00:00Z');

  it('is stable for the same visitor, salt, and day', () => {
    expect(visitorHash('203.0.113.5', 'UA', 'salt', day)).toBe(
      visitorHash('203.0.113.5', 'UA', 'salt', day)
    );
  });

  it('cannot be linked across days', () => {
    expect(visitorHash('203.0.113.5', 'UA', 'salt', day)).not.toBe(
      visitorHash('203.0.113.5', 'UA', 'salt', new Date('2026-12-25T10:00:00Z'))
    );
  });

  it('changes with the salt', () => {
    expect(visitorHash('203.0.113.5', 'UA', 'salt', day)).not.toBe(
      visitorHash('203.0.113.5', 'UA', 'other-salt', day)
    );
  });
});
