import { describe, expect, it } from 'vitest';
import { outboundHost } from '../outbound';

describe('outboundHost', () => {
  const origin = 'https://marylandbeeratlas.com';

  it('returns the host of an off-site link', () => {
    expect(outboundHost('https://www.1623brewing.com/visit', origin)).toBe('1623brewing.com');
    expect(outboundHost('https://maps.google.com/?q=brewery', origin)).toBe('maps.google.com');
  });

  it('ignores links that stay on the site', () => {
    expect(outboundHost('/breweries/1623-brewing', origin)).toBeNull();
    expect(outboundHost('https://marylandbeeratlas.com/map', origin)).toBeNull();
  });

  it('ignores non-http schemes and malformed values', () => {
    expect(outboundHost('tel:+13015551234', origin)).toBeNull();
    expect(outboundHost('mailto:hello@example.com', origin)).toBeNull();
    expect(outboundHost('https://', origin)).toBeNull();
  });
});
