import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';
import { Card, getButtonClasses, Tag } from '@/components/ui';
import { ItemIllustration } from '@/components/features/ItemIllustrations';

export default function NotFound() {
  return (
    <section className="mx-auto flex w-full max-w-container flex-col items-center px-5 py-16 text-center sm:px-8 sm:py-24">
      <Card
        surface="paper"
        radius="panel"
        className="flex w-full max-w-[680px] flex-col items-center p-8 sm:p-14"
      >
        <div className="h-24 w-32 overflow-hidden rounded-[18px] shadow-soft">
          <ItemIllustration kind="drawing-kit" compact />
        </div>

        <Tag variant="butter" className="mt-7">
          404 · Page not found
        </Tag>

        <h1 className="mt-5 font-display text-[clamp(44px,7vw,76px)] font-extrabold leading-[0.94] tracking-[-0.04em] text-ink">
          Nothing here<span className="text-persimmon">.</span>
        </h1>

        <p className="mt-4 max-w-[440px] font-sans text-base leading-relaxed text-mute">
          This campus page may have been archived, moved, or never existed. Try browsing what is
          available right now.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/browse" className={getButtonClasses({ variant: 'primary', size: 'md' })}>
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Browse items</span>
          </Link>
          <Link href="/" className={getButtonClasses({ variant: 'outline', size: 'md' })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>
      </Card>
    </section>
  );
}
