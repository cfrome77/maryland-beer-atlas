/* eslint-disable @typescript-eslint/no-explicit-any */
import { TravelGuide, Brewery } from '../../types';
import { IGuideRepository } from '../interfaces';
import { MockGuideRepository } from '../mock';
import { sanityClient, isSanityConfigured } from '../../sanity/client';
import { shouldAllowMockFallback } from '../../config';
import { recordSuccessfulFetch } from '../../sanity/health';
import { SanityUnavailableError } from './errors';
import { validateTravelGuide, validateTravelGuideList } from '../../validations/schemas';
import { mergeSanityEditorialWithCanonical } from './brewery';

const ALLOWED_HTML_TAGS = new Set([
  'p', 'h2', 'h3', 'h4', 'blockquote', 'strong', 'em', 'code', 'figure', 'figcaption', 'a',
]);
const VOID_HTML_TAGS = new Set(['img', 'br']);

/** Escapes text and attribute values so they cannot break out of their HTML context. */
function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Returns a URL safe to place in an attribute, or null when it uses a dangerous
 * scheme. Relative URLs are allowed; only http(s) are allowed for images.
 */
function sanitizeUrl(value: unknown, kind: 'image' | 'link'): string | null {
  if (typeof value !== 'string') return null;
  const url = value.trim();
  if (!url || /[\u0000-\u001F\u007F]/.test(url)) return null;

  const scheme = url.replace(/\s+/g, '').match(/^([a-z][a-z0-9+.-]*):/i);
  if (!scheme) return url;

  const allowed = kind === 'link'
    ? ['http', 'https', 'mailto', 'tel']
    : ['http', 'https'];
  return allowed.includes(scheme[1].toLowerCase()) ? url : null;
}

function readAttribute(attributes: string, name: string): string | null {
  const pattern = new RegExp(
    "(?:^|\\s)" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s\"'=<>`]+))",
    'i'
  );
  const match = attributes.match(pattern);
  return match ? match[1] ?? match[2] ?? match[3] ?? null : null;
}

/**
 * Sanitizes legacy serialized HTML strings with an allowlist. Only known tags
 * are emitted, text is escaped, and image/link attributes are validated.
 */
function sanitizeHtmlString(html: string): string {
  const source = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed|template|noscript|svg|math)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|style|iframe|object|embed|template|noscript|svg|math)\b[^>]*\/?>/gi, '');

  const tagPattern = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^<>]*?)\/?>/g;
  let output = '';
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = tagPattern.exec(source)) !== null) {
    output += escapeHtml(source.slice(cursor, match.index));
    cursor = tagPattern.lastIndex;

    const tag = match[1].toLowerCase();
    const attributes = match[2] || '';
    const isClosing = match[0].startsWith('</');

    if (!ALLOWED_HTML_TAGS.has(tag) && !VOID_HTML_TAGS.has(tag)) continue;

    if (isClosing) {
      if (!VOID_HTML_TAGS.has(tag)) output += `</${tag}>`;
    } else if (tag === 'img') {
      const src = sanitizeUrl(readAttribute(attributes, 'src'), 'image');
      if (!src) continue;
      const alt = readAttribute(attributes, 'alt') || '';
      output += `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" />`;
    } else if (tag === 'br') {
      output += '<br />';
    } else if (tag === 'a') {
      const href = sanitizeUrl(readAttribute(attributes, 'href'), 'link');
      output += href ? `<a href="${escapeHtml(href)}" rel="noopener noreferrer">` : '<a>';
    } else {
      output += `<${tag}>`;
    }
  }

  return output + escapeHtml(source.slice(cursor));
}

function renderSpan(child: any, markDefs: Map<string, any>): string {
  const marks: string[] = Array.isArray(child?.marks) ? child.marks : [];
  let html = escapeHtml(child?.text ?? '');

  if (marks.includes('strong')) html = `<strong>${html}</strong>`;
  if (marks.includes('em')) html = `<em>${html}</em>`;
  if (marks.includes('code')) html = `<code>${html}</code>`;

  for (const mark of marks) {
    const definition = markDefs.get(mark);
    if (!definition || (definition._type && definition._type !== 'link')) continue;
    const href = sanitizeUrl(definition.href ?? definition.url, 'link');
    if (href) html = `<a href="${escapeHtml(href)}" rel="noopener noreferrer">${html}</a>`;
  }

  return html;
}

/**
 * Converts Sanity Portable Text block objects into structured HTML text.
 * Legacy serialized HTML strings are sanitized through an allowlist instead of
 * being passed through untouched.
 */
export function portableTextToHtml(content: any): string {
  if (!content) return '';
  if (typeof content === 'string') return sanitizeHtmlString(content);
  if (!Array.isArray(content)) return '';

  return content
    .map((block: any) => {
      if (block._type === 'block') {
        const style = block.style || 'normal';
        const markDefs = new Map<string, any>();
        for (const definition of block.markDefs || []) {
          if (definition && typeof definition._key === 'string') {
            markDefs.set(definition._key, definition);
          }
        }

        const childrenHtml = (Array.isArray(block.children) ? block.children : [])
          .map((child: any) => renderSpan(child, markDefs))
          .join('');

        if (style === 'h2') return `<h2>${childrenHtml}</h2>`;
        if (style === 'h3') return `<h3>${childrenHtml}</h3>`;
        if (style === 'h4') return `<h4>${childrenHtml}</h4>`;
        if (style === 'blockquote') return `<blockquote>${childrenHtml}</blockquote>`;
        return `<p>${childrenHtml}</p>`;
      }
      if (block._type === 'image') {
        const imageUrl = sanitizeUrl(block.asset?.url ?? block.url, 'image');
        if (!imageUrl) return '';
        const alt = typeof block.alt === 'string' && block.alt ? block.alt : 'Guide photo';
        const caption = typeof block.caption === 'string' && block.caption
          ? `<figcaption class="text-xs text-zinc-500 mt-1 text-center">${escapeHtml(block.caption)}</figcaption>`
          : '';
        return `<figure class="my-6"><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(alt)}" class="rounded-xl w-full object-cover" />${caption}</figure>`;
      }
      return '';
    })
    .join('');
}

export class SanityGuideRepository implements IGuideRepository {
  private breweryProjection = `
    "id": coalesce(breweryId, _id),
    breweryId,
    "slug": slug.current,
    name,
    description,
    highlights,
    atmosphere,
    editorialRecommendations[] {
      category,
      title,
      notes
    },
    curatedContent {
      editorNotes,
      curatedTags
    },
    "image": image.asset->url,
    "logo": logo.asset->url,
    featured
  `;

  private baseProjection = `
    "slug": slug.current,
    title,
    guideType,
    description,
    author,
    publishDate,
    region,
    "county": county->name,
    "categories": categories[]->name,
    content,
    "image": image.asset->url,
    "gallery": gallery[] {
      "url": asset->url,
      caption,
      alt
    },
    tips,
    "recommendedStops": recommendedStops[defined(@->._id)]-> {
      ${this.breweryProjection}
    },
    "relatedTrails": relatedTrails[defined(@->._id)]-> {
      "id": _id,
      "slug": slug.current,
      name,
      description,
      region,
      distance,
      duration,
      "image": image.asset->url,
      highlight,
      nearbyAttractions,
      difficulty,
      "breweries": breweries[defined(@->._id)]-> {
        ${this.breweryProjection}
      }
    },
    "relatedGuides": relatedGuides[defined(@->._id)]-> {
      "slug": slug.current,
      title,
      description,
      guideType,
      "image": image.asset->url
    },
    "seo": {
      metaTitle,
      metaDescription,
      keywords,
      "ogImage": seo.ogImage.asset->url,
      noIndex
    }
  `;

  private fallbackRepo: MockGuideRepository;

  constructor(private canonicalBreweries: Brewery[] = []) {
    this.fallbackRepo = new MockGuideRepository();
  }

  private async fetchOrFallback<T>(
    fetch: () => Promise<T>,
    fallback: () => Promise<T>
  ): Promise<T> {
    if (!isSanityConfigured()) {
      if (shouldAllowMockFallback()) {
        console.warn('[SanityGuideRepository] Sanity unconfigured. Falling back to MockGuideRepository.');
        return fallback();
      }
      throw new SanityUnavailableError('SanityGuideRepository', 'Sanity is not configured');
    }

    try {
      const result = await fetch();
      recordSuccessfulFetch();
      return result;
    } catch (error) {
      if (shouldAllowMockFallback()) {
        console.warn('[SanityGuideRepository] Sanity fetch error, falling back to MockGuideRepository:', error);
        return fallback();
      }
      console.error('[SanityGuideRepository] Sanity fetch error:', error);
      throw new SanityUnavailableError('SanityGuideRepository', 'Sanity fetch failed', { cause: error });
    }
  }

  private mapGuideReferences(guideRecord: any): unknown {
    if (!guideRecord) return null;
    const stops = Array.isArray(guideRecord.recommendedStops)
      ? guideRecord.recommendedStops
          .map((stop: any) => mergeSanityEditorialWithCanonical(stop, this.canonicalBreweries))
          .filter(Boolean)
      : [];

    const trails = Array.isArray(guideRecord.relatedTrails)
      ? guideRecord.relatedTrails.map((trail: any) => ({
          ...trail,
          breweries: Array.isArray(trail.breweries)
            ? trail.breweries
                .map((b: any) => mergeSanityEditorialWithCanonical(b, this.canonicalBreweries))
                .filter(Boolean)
            : [],
        }))
      : undefined;

    const contentHtml = portableTextToHtml(guideRecord.content);

    return {
      ...guideRecord,
      guideType: guideRecord.guideType || 'brewery_guide',
      content: contentHtml,
      recommendedStops: stops,
      relatedTrails: trails && trails.length > 0 ? trails : undefined,
    };
  }

  async getAll(): Promise<TravelGuide[]> {
    return this.fetchOrFallback(
      async () => {
        const results = await sanityClient.fetch<unknown[]>(
          `*[_type == "guide"] { ${this.baseProjection} }`
        );
        if (!results || results.length === 0) return [];
        const mapped = results.map((g) => this.mapGuideReferences(g)).filter(Boolean);
        return validateTravelGuideList(mapped);
      },
      () => this.fallbackRepo.getAll()
    );
  }

  async getBySlug(slug: string): Promise<TravelGuide | null> {
    return this.fetchOrFallback(
      async () => {
        const results = await sanityClient.fetch<unknown[]>(
          `*[_type == "guide" && slug.current == $slug] { ${this.baseProjection} }`,
          { slug }
        );
        if (!results || !results[0]) return null;
        const mapped = this.mapGuideReferences(results[0]);
        return mapped ? validateTravelGuide(mapped) : null;
      },
      () => this.fallbackRepo.getBySlug(slug)
    );
  }
}
