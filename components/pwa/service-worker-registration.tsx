'use client';

import { useEffect } from 'react';
import { registerServiceWorker } from '@/lib/pwa/service-worker';

export function ServiceWorkerRegistration() {
  useEffect(() => {
    void registerServiceWorker({
      onError: (error) => {
        console.warn('[pwa] Service worker registration failed', error);
      },
    });
  }, []);

  return null;
}
