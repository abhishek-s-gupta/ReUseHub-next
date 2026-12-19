'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Flag, Loader2, X } from 'lucide-react';
import { Button, Select, Textarea, useToast } from '@/components/ui';
import { REPORT_REASON_CATEGORIES } from '@/config/site';
import { reportListingAction } from '@/lib/actions/reports';
import { MAX_REPORT_REASON_LENGTH, MIN_REPORT_REASON_LENGTH } from '@/lib/validators/admin';

export interface ReportListingButtonProps {
  itemId: string;
  itemTitle: string;
  isSignedIn: boolean;
  returnHref: string;
}

export function ReportListingButton({
  itemId,
  itemTitle,
  isSignedIn,
  returnHref,
}: ReportListingButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [category, setCategory] = useState<string>(REPORT_REASON_CATEGORIES[0]?.value ?? 'Other');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    if (!isSignedIn) {
      router.push(returnHref);
      return;
    }
    setError(null);
    setOpen((prev) => !prev);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const detail = reason.trim();
    const composed = `[${category}] ${detail}`;
    if (detail.length < 4 || composed.length < MIN_REPORT_REASON_LENGTH) {
      setError('Please add a brief note explaining the issue.');
      return;
    }
    if (composed.length > MAX_REPORT_REASON_LENGTH) {
      setError(`Reason must be ${MAX_REPORT_REASON_LENGTH} characters or fewer in total.`);
      return;
    }

    startTransition(async () => {
      const result = await reportListingAction({ itemId, reason: composed });
      if (!result.ok) {
        if (result.code === 'UNAUTHORIZED') {
          router.push(returnHref);
          return;
        }
        setError(result.error ?? 'Could not submit your report.');
        return;
      }

      setSubmitted(true);
      setOpen(false);
      setReason('');
      toast({
        title: 'Report submitted',
        description: `Admins will review "${itemTitle}".`,
        variant: 'success',
      });
    });
  };

  if (submitted) {
    return (
      <div className="inline-flex items-center gap-2 font-sans text-xs font-medium text-pine">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Report sent to campus admins.</span>
      </div>
    );
  }

  return (
    <div className="mt-2">
      {!open ? (
        <button
          type="button"
          onClick={handleToggle}
          className="inline-flex min-h-[44px] items-center gap-1.5 font-sans text-xs font-semibold text-mute transition-colors hover:text-ink"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Report listing</span>
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-2 flex flex-col gap-3 rounded-card border border-sand bg-paper p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-sm font-bold text-ink">Report this listing</p>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setError(null);
              }}
              aria-label="Close report form"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-mute transition-colors hover:bg-bone hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={REPORT_REASON_CATEGORIES}
            disabled={isPending}
          />

          <Textarea
            label="Details"
            placeholder="Describe why this listing breaks community guidelines..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={Math.max(10, MAX_REPORT_REASON_LENGTH - category.length - 3)}
            rows={3}
            disabled={isPending}
          />
          <p className="text-right font-sans text-[11px] text-mute">
            {`[${category}] ${reason.trim()}`.length}/{MAX_REPORT_REASON_LENGTH}
          </p>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-input border border-ink/20 bg-persimmon/20 p-3 font-sans text-xs text-ink"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <p>{error}</p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="dark" size="sm" disabled={isPending}>
              {isPending ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isPending ? 'Submitting…' : 'Submit report'}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => {
                setOpen(false);
                setError(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
