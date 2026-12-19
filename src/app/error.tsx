'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button, Card, getButtonClasses, Tag } from '@/components/ui';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log runtime error digest for debugging without exposing internals in UI
    console.error('[ReUseHub error boundary]', error.digest ?? error.message);
  }, [error]);

  return (
    <section className="mx-auto flex w-full max-w-container flex-col items-center px-5 py-16 text-center sm:px-8 sm:py-24">
      <Card
        surface="paper"
        radius="panel"
        className="flex w-full max-w-[640px] flex-col items-center p-8 sm:p-14"
      >
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-persimmon text-ink shadow-soft">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>

        <Tag variant="sand" className="mt-6">
          Something went wrong
        </Tag>

        <h1 className="mt-4 font-display text-[clamp(34px,5vw,56px)] font-extrabold leading-[0.96] tracking-[-0.04em] text-ink">
          We hit a snag<span className="text-persimmon">.</span>
        </h1>

        <p className="mt-4 max-w-[440px] font-sans text-base leading-relaxed text-mute">
          An unexpected error interrupted this screen. You can retry safely or return to the home
          page.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" variant="primary" size="md" onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </Button>
          <Link href="/" className={getButtonClasses({ variant: 'outline', size: 'md' })}>
            Go home
          </Link>
        </div>
      </Card>
    </section>
  );
}
