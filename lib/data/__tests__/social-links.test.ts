import { describe, expect, it } from 'vitest';
import { extractSocialLinks } from '../breweries/social-links';

const attaboy = { name: 'Attaboy Beer', website: 'https://attaboybeer.com' };

describe('extractSocialLinks', () => {
  it('prefers the brewery handle over third-party and share links', () => {
    const html = `
      <a href="https://www.facebook.com/sharer/sharer.php?u=https://attaboybeer.com">Share</a>
      <a href="https://www.instagram.com/anchor.pictures/">Photographer</a>
      <a href="https://www.instagram.com/attaboybeer/">Instagram</a>
      <a href="https://www.facebook.com/attaboybeer">Facebook</a>
    `;

    expect(extractSocialLinks(html, attaboy)).toEqual({
      facebook: 'https://facebook.com/attaboybeer',
      instagram: 'https://instagram.com/attaboybeer',
    });
  });

  it('reads sameAs links from JSON-LD', () => {
    const html = `
      <script type="application/ld+json">
        {
          "@type": "Brewery",
          "sameAs": [
            "https://www.instagram.com/1623brewingco/",
            "https://x.com/1623brewing"
          ]
        }
      </script>
    `;

    expect(extractSocialLinks(html, { name: '1623 Brewing', website: 'https://1623brewing.com' })).toEqual({
      instagram: 'https://instagram.com/1623brewingco',
      twitter: 'https://x.com/1623brewing',
    });
  });

  it('normalizes protocol-relative and http links', () => {
    const html = `
      <a href="//facebook.com/7LocksBrewing/?ref=footer">Facebook</a>
      <a href="http://instagram.com/7LocksBrewing">Instagram</a>
    `;

    expect(extractSocialLinks(html, { name: '7 Locks Brewing', website: 'https://7locksbrewing.com' })).toEqual({
      facebook: 'https://facebook.com/7LocksBrewing',
      instagram: 'https://instagram.com/7LocksBrewing',
    });
  });

  it('ignores unrelated and post links', () => {
    const html = `
      <a href="https://instagram.com/p/Cabc123/">Post</a>
      <a href="https://instagram.com/someotherbrewery/">Other brewery</a>
      <a href="https://facebook.com/events/1234">Event</a>
    `;

    expect(extractSocialLinks(html, attaboy)).toEqual({});
  });
});
