import { describe, expect, it, vi } from 'vitest';

const maplibre = vi.hoisted(() => ({
  setWorkerUrl: vi.fn(),
  getVersion: vi.fn(() => '6.22.0'),
}));

vi.mock('maplibre-gl', () => maplibre);

import { configureMapWorker, MAP_WORKER_PATH } from '../map-worker';

describe('configureMapWorker', () => {
  it('points MapLibre at the public worker copy once', () => {
    configureMapWorker();
    configureMapWorker();

    expect(maplibre.setWorkerUrl).toHaveBeenCalledTimes(1);
    expect(maplibre.setWorkerUrl).toHaveBeenCalledWith(
      `${MAP_WORKER_PATH}?v=${encodeURIComponent('6.22.0')}`
    );
  });
});
