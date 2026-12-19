import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Card, getButtonClasses, Tag } from '@/components/ui';

export interface PhasePlaceholderProps {
  phase: string;
  title: string;
  description: string;
  accent?: string;
}

export function PhasePlaceholder({ phase, title, description, accent }: PhasePlaceholderProps) {
  return (
    <section className="mx-auto w-full max-w-container px-5 py-16 sm:px-8 sm:py-24">
      <Link
        href="/"
        className="inline-flex min-h-[44px] items-center gap-2 font-sans text-sm font-medium text-mute transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to home</span>
      </Link>

      <Card surface="paper" radius="panel" className="mt-6 max-w-[760px] p-8 sm:p-12">
        <Tag variant="butter">{phase}</Tag>
        <h1 className="mt-5 font-display text-[clamp(36px,5.2vw,60px)] font-extrabold leading-[0.98] tracking-[-0.04em] text-ink">
          {title}
          {accent ? <span className="text-persimmon"> {accent}</span> : null}
        </h1>
        <p className="mt-4 max-w-[540px] font-sans text-base leading-relaxed text-mute sm:text-lg">
          {description}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className={getButtonClasses({ variant: 'primary', size: 'md' })}>
            Return to landing page
          </Link>
          <Link href="/browse" className={getButtonClasses({ variant: 'outline', size: 'md' })}>
            Explore routes
          </Link>
        </div>
      </Card>
    </section>
  );
}
