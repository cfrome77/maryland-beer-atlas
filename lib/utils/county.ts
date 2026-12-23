/**
 * Converts a county label into the slug used by `/breweries/county/<slug>`.
 * "Prince George's" -> "prince-georges"; "Baltimore County" -> "baltimore-county".
 */
export function slugifyCounty(countyName: string): string {
  return countyName
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

/**
 * Formats a county name for display without doubling the suffix.
 * "Frederick" -> "Frederick County"; "Baltimore County" stays unchanged;
 * "Baltimore City" stays unchanged.
 */
export function formatCountyLabel(county: string): string {
  const trimmed = county.trim();
  if (!trimmed) return '';
  return /(County|City)$/i.test(trimmed) ? trimmed : `${trimmed} County`;
}
