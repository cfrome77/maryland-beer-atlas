import { describe, expect, it } from 'vitest';
import { formatCountyLabel } from '../county';

describe('formatCountyLabel', () => {
  it('appends County to bare county names', () => {
    expect(formatCountyLabel('Frederick')).toBe('Frederick County');
    expect(formatCountyLabel("Prince George's")).toBe("Prince George's County");
  });

  it('does not double the suffix for Baltimore County', () => {
    expect(formatCountyLabel('Baltimore County')).toBe('Baltimore County');
  });

  it('leaves Baltimore City unchanged', () => {
    expect(formatCountyLabel('Baltimore City')).toBe('Baltimore City');
  });

  it('handles empty input', () => {
    expect(formatCountyLabel('')).toBe('');
    expect(formatCountyLabel('   ')).toBe('');
  });
});
