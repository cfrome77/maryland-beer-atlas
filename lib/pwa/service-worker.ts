export const SERVICE_WORKER_PATH = '/sw.js';
export const SERVICE_WORKER_SCOPE = '/';
export const OFFLINE_CACHE_TIMEOUT_MS = 20_000;

export interface RegisterServiceWorkerOptions {
  scriptUrl?: string;
  scope?: string;
  onError?: (error: unknown) => void;
}

interface RegistrationEnvironment {
  nodeEnv?: string;
  enabledFlag?: string;
  hasServiceWorker?: boolean;
}

export interface OfflineCacheResult {
  cached: number;
  total: number;
}

export function isServiceWorkerSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
}

export function shouldRegisterServiceWorker({
  nodeEnv = process.env.NODE_ENV,
  enabledFlag = process.env.NEXT_PUBLIC_ENABLE_SERVICE_WORKER,
  hasServiceWorker = isServiceWorkerSupported(),
}: RegistrationEnvironment = {}): boolean {
  if (!hasServiceWorker) return false;
  if (nodeEnv === 'production') return true;
  return enabledFlag === 'true';
}

export async function registerServiceWorker(
  options: RegisterServiceWorkerOptions = {}
): Promise<ServiceWorkerRegistration | null> {
  if (!shouldRegisterServiceWorker()) return null;

  try {
    const registration = await navigator.serviceWorker.register(
      options.scriptUrl ?? SERVICE_WORKER_PATH,
      {
        scope: options.scope ?? SERVICE_WORKER_SCOPE,
        updateViaCache: 'none',
      }
    );

    if (registration.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }

    return registration;
  } catch (error) {
    options.onError?.(error);
    return null;
  }
}

export async function cacheUrlsForOffline(
  urls: string[],
  timeoutMs = OFFLINE_CACHE_TIMEOUT_MS
): Promise<OfflineCacheResult> {
  if (!isServiceWorkerSupported()) {
    throw new Error('Service workers are not supported in this browser.');
  }

  const registration = await navigator.serviceWorker.ready;
  const worker = navigator.serviceWorker.controller ?? registration.active;
  if (!worker) {
    throw new Error('The offline service worker is not active yet.');
  }

  const uniqueUrls = Array.from(new Set(urls.filter(Boolean)));

  return new Promise<OfflineCacheResult>((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      reject(new Error('Timed out while saving pages for offline use.'));
    }, timeoutMs);

    channel.port1.onmessage = (event: MessageEvent) => {
      const data = event.data as {
        type?: string;
        cached?: number;
        total?: number;
      };
      if (data?.type !== 'CACHE_URLS_COMPLETE') return;

      clearTimeout(timer);
      channel.port1.close();
      resolve({
        cached: data.cached ?? 0,
        total: data.total ?? uniqueUrls.length,
      });
    };

    worker.postMessage({ type: 'CACHE_URLS', urls: uniqueUrls }, [channel.port2]);
  });
}
