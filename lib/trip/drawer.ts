export const TRIP_DRAWER_OPEN_EVENT = 'mba:open-trip-drawer';

/**
 * Opens the global custom-trail drawer from anywhere in the app, including
 * pages that do not render their own trip controls.
 */
export function openTripDrawer(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(TRIP_DRAWER_OPEN_EVENT));
}
