import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Card, getButtonClasses, Tag } from '@/components/ui';
import { ItemIllustration } from '@/components/features/ItemIllustrations';

export default function ItemNotFound() {
  return (
    <section className="mx-auto w-full max-w-container px-5 py-16 sm:px-8 sm:py-24">
      <Link
        href="/browse"
        className="inline-flex min-h-[44px] items-center gap-2 font-sans text-sm font-medium text-mute transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to browse</span>
      </Link>

      <Card
        surface="paper"
        radius="panel"
        className="mt-6 flex max-w-[640px] flex-col items-start p-8 sm:p-12"
      >
        <div className="h-20 w-28 overflow-hidden rounded-[14px] shadow-soft">
          <ItemIllustration kind="textbooks" compact />
        </div>
        <Tag variant="butter" className="mt-6">
          404 · Not found
        </Tag>
        <h1 className="mt-4 font-display text-[clamp(32px,4.5vw,48px)] font-extrabold leading-[1] tracking-[-0.04em] text-ink">
          This item is no longer on campus.
        </h1>
        <p className="mt-3 font-sans text-base leading-relaxed text-mute">
          It may have been archived by the owner or the link may be incorrect.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/browse" className={getButtonClasses({ variant: 'primary', size: 'md' })}>
            Browse available items
          </Link>
          <Link href="/" className={getButtonClasses({ variant: 'outline', size: 'md' })}>
            Go home
          </Link>
        </div>
      </Card>
    </section>
  );
}
