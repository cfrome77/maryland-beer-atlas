/**
 * Cache-Control values for public API route handlers.
 *
 * Directory data changes only through editorial updates, so it is safe to
 * serve from a shared cache while it revalidates in the background. Responses
 * that depend on a request body or contain user-supplied location data must
 * never be stored.
 */
export const PUBLIC_API_CACHE_CONTROL =
  'public, max-age=60, s-maxage=300, stale-while-revalidate=600';

export const NO_STORE_CACHE_CONTROL = 'no-store';
