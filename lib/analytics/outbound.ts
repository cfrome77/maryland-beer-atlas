/** Hostname of an off-site http(s) link, or null when the click stays home. */
export function outboundHost(href: string, origin: string): string | null {
  let url: URL;
  try {
    url = new URL(href, origin);
  } catch {
    return null;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.origin === origin) return null;

  return url.hostname.replace(/^www\./, '');
}
