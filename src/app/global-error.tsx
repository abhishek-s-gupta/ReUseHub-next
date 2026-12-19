'use client';

import { useEffect } from 'react';
import { siteConfig } from '@/config/site';
import { captureException } from '@/lib/monitoring';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureException(error, { source: 'global-error-boundary', digest: error.digest });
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
          backgroundColor: '#F1ECE2',
          color: '#16130F',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          padding: '24px',
        }}
      >
        <main
          style={{
            maxWidth: '520px',
            width: '100%',
            backgroundColor: '#FAF7F0',
            border: '1px solid #E2DACA',
            borderRadius: '32px',
            padding: '40px',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              display: 'inline-block',
              margin: 0,
              padding: '6px 14px',
              borderRadius: '9999px',
              backgroundColor: '#F4D35E',
              color: '#16130F',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            {siteConfig.name}
          </p>
          <h1
            style={{
              marginTop: '20px',
              marginBottom: '12px',
              fontSize: '36px',
              fontWeight: 800,
              letterSpacing: '-0.04em',
              lineHeight: 1.0,
            }}
          >
            Something went wrong.
          </h1>
          <p style={{ margin: 0, color: '#675F54', fontSize: '16px', lineHeight: 1.5 }}>
            Please reload or try again in a moment.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: '28px',
              padding: '12px 24px',
              borderRadius: '9999px',
              border: 'none',
              backgroundColor: '#FF5A2C',
              color: '#16130F',
              fontSize: '15px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
