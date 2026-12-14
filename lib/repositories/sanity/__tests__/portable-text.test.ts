import { describe, it, expect } from 'vitest';
import { portableTextToHtml } from '../guide';

function parse(html: string): HTMLDivElement {
  const container = document.createElement('div');
  container.innerHTML = html;
  return container;
}

describe('portableTextToHtml attribute hardening', () => {
  it('escapes quotes and markup in image attributes so they cannot break out', () => {
    const html = portableTextToHtml([
      {
        _type: 'image',
        asset: { url: 'https://example.com/photo.jpg" onerror="alert(1)' },
        alt: '"><script>alert("alt")</script>',
        caption: '<img src=x onerror=alert("caption")>',
      },
    ]);

    expect(html).not.toContain('onerror="alert(1)"');
    expect(html).not.toContain('<script>');

    const container = parse(html);
    const img = container.querySelector('img')!;
    expect(img).not.toBeNull();
    expect(img.getAttribute('onerror')).toBeNull();
    expect(img.getAttribute('src')).toBe('https://example.com/photo.jpg" onerror="alert(1)');
    expect(img.getAttribute('alt')).toBe('"><script>alert("alt")</script>');
    expect(container.querySelector('script')).toBeNull();

    const caption = container.querySelector('figcaption')!;
    expect(caption.textContent).toBe('<img src=x onerror=alert("caption")>');
    expect(caption.querySelector('img')).toBeNull();
  });

  it('drops images with dangerous URL schemes', () => {
    expect(
      portableTextToHtml([{ _type: 'image', asset: { url: 'javascript:alert(1)' }, alt: 'x' }])
    ).toBe('');
    expect(
      portableTextToHtml([
        { _type: 'image', asset: { url: 'data:text/html;base64,PHNjcmlwdD4=' }, alt: 'x' },
      ])
    ).toBe('');
    expect(
      portableTextToHtml([{ _type: 'image', asset: { url: 'java\nscript:alert(1)' }, alt: 'x' }])
    ).toBe('');
  });
});

describe('portableTextToHtml inline links', () => {
  it('renders links from markDefs', () => {
    const html = portableTextToHtml([
      {
        _type: 'block',
        style: 'normal',
        markDefs: [{ _key: 'brewery-link', _type: 'link', href: 'https://example.com/breweries' }],
        children: [
          { _type: 'span', text: 'Read our ' },
          { _type: 'span', text: 'brewery guide', marks: ['brewery-link'] },
          { _type: 'span', text: ' today.' },
        ],
      },
    ]);

    expect(html).toBe(
      '<p>Read our <a href="https://example.com/breweries" rel="noopener noreferrer">brewery guide</a> today.</p>'
    );
  });

  it('combines links with text decorations', () => {
    const html = portableTextToHtml([
      {
        _type: 'block',
        markDefs: [{ _key: 'l1', _type: 'link', href: 'https://example.com' }],
        children: [{ text: 'Bold link', marks: ['strong', 'l1'] }],
      },
    ]);

    expect(html).toBe(
      '<p><a href="https://example.com" rel="noopener noreferrer"><strong>Bold link</strong></a></p>'
    );
  });

  it('does not emit links with dangerous href schemes', () => {
    const html = portableTextToHtml([
      {
        _type: 'block',
        markDefs: [{ _key: 'bad', _type: 'link', href: 'javascript:alert(document.cookie)' }],
        children: [{ text: 'Click me', marks: ['bad'] }],
      },
    ]);

    expect(html).toBe('<p>Click me</p>');
    expect(html).not.toContain('href');
  });
});

describe('portableTextToHtml legacy string sanitization', () => {
  it('sanitizes serialized HTML strings instead of passing them through', () => {
    const html = portableTextToHtml(
      '<p onclick="alert(1)">Hello <strong>world</strong></p>' +
        '<script>alert("xss")</script>' +
        '<img src="https://example.com/a.jpg" onerror="alert(1)" alt="A & B">' +
        '<a href="javascript:alert(1)">bad link</a>'
    );

    expect(html).not.toContain('onclick');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('<script');

    const container = parse(html);
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('strong')?.textContent).toBe('world');
    expect(container.querySelector('img')?.getAttribute('onerror')).toBeNull();
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('A & B');
    expect(container.querySelector('a')?.getAttribute('href')).toBeNull();
  });

  it('keeps safe links in serialized HTML strings', () => {
    const html = portableTextToHtml('<p>See <a href="https://example.com/guide">this guide</a>.</p>');

    const container = parse(html);
    const link = container.querySelector('a')!;
    expect(link.getAttribute('href')).toBe('https://example.com/guide');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('escapes text content in portable text spans', () => {
    const html = portableTextToHtml([
      { _type: 'block', children: [{ text: '<script>alert(1)</script> & more' }] },
    ]);

    expect(html).toBe('<p>&lt;script&gt;alert(1)&lt;/script&gt; &amp; more</p>');
  });
});
