import Link from 'next/link';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Card, getButtonClasses, Tag } from '@/components/ui';

export interface ForbiddenViewProps {
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
}

export function ForbiddenView({
  title = 'You cannot edit this listing.',
  description = 'Only the student or staff member who posted this item (or a campus admin) can make changes or archive it.',
  backHref = '/browse',
  backLabel = 'Back to browse',
}: ForbiddenViewProps) {
  return (
    <section className="mx-auto w-full max-w-container px-5 py-16 sm:px-8 sm:py-24">
      <Link
        href={backHref}
        className="inline-flex min-h-[44px] items-center gap-2 font-sans text-sm font-medium text-mute transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{backLabel}</span>
      </Link>

      <Card surface="paper" radius="panel" className="mt-6 max-w-[640px] p-8 sm:p-12">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-persimmon text-ink">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <Tag variant="persimmon">403 · Forbidden</Tag>
        </div>

        <h1 className="mt-6 font-display text-[clamp(32px,4.5vw,48px)] font-extrabold leading-[1] tracking-[-0.04em] text-ink">
          {title}
        </h1>
        <p className="mt-4 font-sans text-base leading-relaxed text-mute">{description}</p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/dashboard" className={getButtonClasses({ variant: 'primary', size: 'md' })}>
            Go to my hub
          </Link>
          <Link href={backHref} className={getButtonClasses({ variant: 'outline', size: 'md' })}>
            {backLabel}
          </Link>
        </div>
      </Card>
    </section>
  );
}
