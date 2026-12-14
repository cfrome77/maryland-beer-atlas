'use client';

import React, { useEffect } from 'react';
import { captureException } from '@/lib/monitoring/error';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    captureException(error, {
      route: 'app/global-error-boundary',
      extra: { digest: error.digest },
    });
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#fafafa',
          color: '#18181b',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <main style={{ maxWidth: '32rem', padding: '2rem', textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>Something went wrong</h1>
          <p style={{ color: '#52525b', lineHeight: 1.6, marginBottom: '1.5rem' }}>
            An unexpected error occurred. The error has been logged so our team can investigate.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              cursor: 'pointer',
              border: 0,
              borderRadius: '0.75rem',
              backgroundColor: '#f59e0b',
              color: '#18181b',
              fontWeight: 700,
              padding: '0.75rem 1.25rem',
            }}
          >
            Try Again
          </button>
        </main>
      </body>
    </html>
  );
}
