type EventValue = string | number | null | undefined;

declare global {
  interface Window {
    umami?: { track: (event: string, data?: Record<string, string | number>) => void };
  }
}

/** No-ops until the Umami script has loaded, so callers need no guard. */
export function trackEvent(event: string, data?: Record<string, EventValue>): void {
  if (typeof window === 'undefined') return;

  const payload: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(data ?? {})) {
    if (value === null || value === undefined) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    payload[key] = value;
  }

  window.umami?.track(event, Object.keys(payload).length > 0 ? payload : undefined);
}
