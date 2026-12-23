export type SocialPlatform = 'facebook' | 'instagram' | 'twitter';

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
}

interface SocialCandidate {
  platform: SocialPlatform;
  url: string;
  score: number;
}

interface SocialContext {
  name: string;
  website?: string;
}

const GENERIC_NAME_TOKENS = new Set([
  'beer',
  'brew',
  'breweries',
  'brewery',
  'brewhouse',
  'brewing',
  'co',
  'company',
  'craft',
  'inc',
  'llc',
  'taproom',
  'the',
]);

const BLOCKED_SEGMENTS = new Set([
  'accounts',
  'dialog',
  'events',
  'explore',
  'home',
  'intent',
  'login',
  'plugins',
  'reel',
  'reels',
  'share',
  'sharer',
  'sharer.php',
  'stories',
  'tr',
  'tv',
]);

function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&#0*38;/g, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;/g, "'");
}

function compact(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function nameTokens(name: string): string[] {
  const tokens = name
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const core = tokens.filter((token) => !GENERIC_NAME_TOKENS.has(token));
  return core.length > 0 ? core : tokens;
}

function platformForHost(hostname: string): SocialPlatform | null {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  if (host === 'facebook.com' || host === 'm.facebook.com') return 'facebook';
  if (host === 'instagram.com') return 'instagram';
  if (host === 'twitter.com' || host === 'x.com') return 'twitter';
  return null;
}

function normalizeCandidate(raw: string, context: SocialContext, structured: boolean): SocialCandidate | null {
  let value = decodeHtml(raw).trim();
  if (value.startsWith('//')) value = `https:${value}`;
  if (!/^https?:\/\//i.test(value)) return null;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const platform = platformForHost(url.hostname);
  if (!platform) return null;

  const segments = url.pathname
    .split('/')
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));
  if (segments.length === 0) return null;
  if (segments.some((segment) => BLOCKED_SEGMENTS.has(segment.toLowerCase()))) return null;
  if (platform !== 'facebook' && segments.length > 1) return null;
  if (segments[0].toLowerCase() === 'profile.php') return null;

  const path = segments.join('/');
  const pathCompact = compact(path);
  let websiteCompact = '';
  if (context.website) {
    try {
      websiteCompact = compact(new URL(context.website).hostname);
    } catch {
      websiteCompact = '';
    }
  }
  const tokens = nameTokens(context.name);
  const nameCompact = compact(tokens.join(''));

  let score = structured ? 10 : 0;
  if (nameCompact.length >= 3 && pathCompact.includes(nameCompact)) score += 6;
  for (const token of tokens) {
    if (token.length >= 2 && pathCompact.includes(token)) score += token.length >= 4 ? 2 : 1;
  }
  if (websiteCompact.length >= 3 && pathCompact.includes(websiteCompact)) score += 4;

  if (score === 0) return null;

  const handle = segments[0];
  const urlByPlatform =
    platform === 'twitter'
      ? `https://x.com/${handle}`
      : `https://${platform}.com/${segments.join('/')}`;

  return { platform, url: urlByPlatform, score };
}

function collectJsonLdSameAs(html: string): string[] {
  const values: string[] = [];
  const scriptPattern = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

  for (const match of html.matchAll(scriptPattern)) {
    try {
      const parsed: unknown = JSON.parse(decodeHtml(match[1]));
      const visit = (node: unknown) => {
        if (Array.isArray(node)) {
          node.forEach(visit);
          return;
        }
        if (!node || typeof node !== 'object') return;
        for (const [key, child] of Object.entries(node as Record<string, unknown>)) {
          if (key === 'sameAs') {
            if (typeof child === 'string') values.push(child);
            if (Array.isArray(child)) {
              for (const item of child) if (typeof item === 'string') values.push(item);
            }
          } else {
            visit(child);
          }
        }
      };
      visit(parsed);
    } catch {
      // Ignore malformed JSON-LD; anchor extraction still runs.
    }
  }

  return values;
}

function collectAnchors(html: string): string[] {
  const values: string[] = [];
  const anchorPattern = /<a\b[^>]*\bhref=["']([^"']+)["']/gi;
  for (const match of html.matchAll(anchorPattern)) values.push(match[1]);
  return values;
}

export function extractSocialLinks(html: string, context: SocialContext): SocialLinks {
  const best = new Map<SocialPlatform, SocialCandidate>();
  const consider = (candidate: SocialCandidate | null) => {
    if (!candidate) return;
    const current = best.get(candidate.platform);
    if (!current || candidate.score > current.score) best.set(candidate.platform, candidate);
  };

  for (const raw of collectJsonLdSameAs(html)) consider(normalizeCandidate(raw, context, true));
  for (const raw of collectAnchors(html)) consider(normalizeCandidate(raw, context, false));

  return {
    ...(best.get('facebook') ? { facebook: best.get('facebook')!.url } : {}),
    ...(best.get('instagram') ? { instagram: best.get('instagram')!.url } : {}),
    ...(best.get('twitter') ? { twitter: best.get('twitter')!.url } : {}),
  };
}
