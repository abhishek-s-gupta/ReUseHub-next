import { Info } from 'lucide-react';
import type { SiteNoticeData } from '@/lib/actions/launch';
import { cn } from '@/lib/utils';

const TONE_CLASSES: Record<SiteNoticeData['tone'], string> = {
  butter: 'bg-butter text-ink',
  persimmon: 'bg-persimmon text-ink',
  pine: 'bg-pine text-paper',
};

export function SiteStatusBanner({ notice }: { notice: SiteNoticeData | null }) {
  if (!notice || !notice.isActive || !notice.message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'w-full px-5 py-2.5 text-center font-sans text-xs font-semibold sm:text-sm',
        TONE_CLASSES[notice.tone],
      )}
    >
      <p className="mx-auto inline-flex max-w-container items-center justify-center gap-2">
        <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{notice.message}</span>
      </p>
    </div>
  );
}
