import { getVersion, setWorkerUrl } from 'maplibre-gl';

export const MAP_WORKER_PATH = '/maplibre-gl-worker.mjs';

let configured = false;

/**
 * MapLibre resolves its worker relative to `import.meta.url`. In the Turbopack
 * client bundle that resolves to the page URL, so the browser requests the
 * worker from the current route and receives HTML. Serve the copy in `public/`
 * instead. The version query busts caches when maplibre-gl is upgraded.
 */
export function configureMapWorker(): void {
  if (configured) return;

  setWorkerUrl(`${MAP_WORKER_PATH}?v=${encodeURIComponent(getVersion())}`);
  configured = true;
}
