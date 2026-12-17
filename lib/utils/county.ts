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
