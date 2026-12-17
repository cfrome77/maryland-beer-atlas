import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cacheUrlsForOffline,
  isServiceWorkerSupported,
  registerServiceWorker,
  shouldRegisterServiceWorker,
} from '../lib/pwa/service-worker';

type MockWorker = {
  postMessage: ReturnType<typeof vi.fn>;
};

function installServiceWorkerMock({
  register = vi.fn(),
  controller = null as MockWorker | null,
  active = null as MockWorker | null,
  ready,
}: {
  register?: ReturnType<typeof vi.fn>;
  controller?: MockWorker | null;
  active?: MockWorker | null;
  ready?: Promise<unknown>;
} = {}) {
  const registration = {
    active,
    waiting: null as MockWorker | null,
    scope: '/',
    addEventListener: vi.fn(),
    update: vi.fn(),
  };

  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      register,
      ready: ready ?? Promise.resolve(registration),
      controller,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      getRegistration: vi.fn(),
    },
  });

  return registration;
}

const originalFlag = process.env.NEXT_PUBLIC_ENABLE_SERVICE_WORKER;

describe('PWA service worker registration helpers', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_ENABLE_SERVICE_WORKER = 'true';
  });

  afterEach(() => {
    if (originalFlag === undefined) {
      delete process.env.NEXT_PUBLIC_ENABLE_SERVICE_WORKER;
    } else {
      process.env.NEXT_PUBLIC_ENABLE_SERVICE_WORKER = originalFlag;
    }
    Reflect.deleteProperty(navigator, 'serviceWorker');
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('detects service worker support from the navigator', () => {
    expect(isServiceWorkerSupported()).toBe(false);
    installServiceWorkerMock();
    expect(isServiceWorkerSupported()).toBe(true);
  });

  it('registers in production without an explicit flag', () => {
    expect(
      shouldRegisterServiceWorker({ nodeEnv: 'production', hasServiceWorker: true })
    ).toBe(true);
  });

  it('requires an explicit opt-in outside production', () => {
    expect(
      shouldRegisterServiceWorker({
        nodeEnv: 'development',
        enabledFlag: '',
        hasServiceWorker: true,
      })
    ).toBe(false);
    expect(
      shouldRegisterServiceWorker({
        nodeEnv: 'development',
        enabledFlag: 'true',
        hasServiceWorker: true,
      })
    ).toBe(true);
  });

  it('does not register when the browser has no service worker support', () => {
    expect(
      shouldRegisterServiceWorker({
        nodeEnv: 'production',
        hasServiceWorker: false,
      })
    ).toBe(false);
  });

  it('registers the root-scoped worker and activates a waiting update', async () => {
    const registration = installServiceWorkerMock();
    registration.waiting = { postMessage: vi.fn() };
    const register = vi.fn(async () => registration);
    installServiceWorkerMock({ register });

    await expect(registerServiceWorker()).resolves.toBe(registration);

    expect(register).toHaveBeenCalledWith('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    });
    expect(registration.waiting.postMessage).toHaveBeenCalledWith({
      type: 'SKIP_WAITING',
    });
  });

  it('reports registration failures without throwing', async () => {
    const error = new Error('registration blocked');
    const onError = vi.fn();
    installServiceWorkerMock({ register: vi.fn().mockRejectedValue(error) });

    await expect(registerServiceWorker({ onError })).resolves.toBeNull();
    expect(onError).toHaveBeenCalledWith(error);
  });

  it('returns null when registration is disabled', async () => {
    process.env.NEXT_PUBLIC_ENABLE_SERVICE_WORKER = 'false';
    const register = vi.fn();
    installServiceWorkerMock({ register });

    await expect(registerServiceWorker()).resolves.toBeNull();
    expect(register).not.toHaveBeenCalled();
  });

  it('saves pages through the active worker and resolves the reply', async () => {
    const active: MockWorker = {
      postMessage: vi.fn((_message, ports: MessagePort[]) => {
        ports[0].postMessage({ type: 'CACHE_URLS_COMPLETE', cached: 2, total: 2 });
      }),
    };
    installServiceWorkerMock({ active });

    await expect(
      cacheUrlsForOffline(['/trails/a', '/breweries/b', '/trails/a'])
    ).resolves.toEqual({ cached: 2, total: 2 });

    expect(active.postMessage).toHaveBeenCalledWith(
      {
        type: 'CACHE_URLS',
        urls: ['/trails/a', '/breweries/b'],
      },
      [expect.any(MessagePort)]
    );
  });

  it('rejects when the worker never acknowledges the save', async () => {
    vi.useFakeTimers();
    const active: MockWorker = { postMessage: vi.fn() };
    installServiceWorkerMock({ active });

    const promise = cacheUrlsForOffline(['/trails/a'], 1_000);
    const assertion = expect(promise).rejects.toThrow(/Timed out/);
    await vi.advanceTimersByTimeAsync(1_000);

    await assertion;
  });

  it('rejects when no active worker is available', async () => {
    installServiceWorkerMock({ active: null, controller: null });

    await expect(cacheUrlsForOffline(['/trails/a'])).rejects.toThrow(
      /not active yet/
    );
  });
});
