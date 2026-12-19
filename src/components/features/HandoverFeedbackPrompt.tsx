'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button, Textarea, useToast } from '@/components/ui';
import { submitHandoverFeedbackAction } from '@/lib/actions/safety';
import { MAX_FEEDBACK_COMMENT_LENGTH } from '@/lib/validators/safety';
import { cn } from '@/lib/utils';

export interface HandoverFeedbackPromptProps {
  handoverId: string;
  targetUserId: string;
  onSubmitted?: () => void;
}

const RATING_OPTIONS: Array<{ value: 'yes' | 'mostly' | 'no'; label: string }> = [
  { value: 'yes', label: 'Yes' },
  { value: 'mostly', label: 'Mostly' },
  { value: 'no', label: 'No' },
];

export function HandoverFeedbackPrompt({
  handoverId,
  targetUserId,
  onSubmitted,
}: HandoverFeedbackPromptProps) {
  const { toast } = useToast();
  const [rating, setRating] = useState<'yes' | 'mostly' | 'no' | null>(null);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (submitted) {
    return (
      <div className="inline-flex items-center gap-2 font-sans text-xs font-semibold text-pine">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Thanks for sharing private feedback!</span>
      </div>
    );
  }

  const handleSubmit = () => {
    if (!rating) {
      setError('Pick yes, mostly, or no first.');
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await submitHandoverFeedbackAction({
        handoverId,
        targetUserId,
        rating,
        comment: comment.trim() || undefined,
      });
      if (!res.ok) {
        setError(res.error ?? 'Could not save feedback.');
        return;
      }
      setSubmitted(true);
      toast({ title: 'Feedback saved privately', variant: 'success', duration: 2500 });
      onSubmitted?.();
    });
  };

  return (
    <div className="flex flex-col gap-3 rounded-card border border-sand bg-paper p-4">
      <p className="font-display text-sm font-bold text-ink">Was the item as described?</p>
      <div
        className="flex flex-wrap gap-2"
        role="radiogroup"
        aria-label="Item description accuracy"
      >
        {RATING_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={rating === opt.value}
            onClick={() => setRating(opt.value)}
            disabled={isPending}
            className={cn(
              'inline-flex min-h-[40px] items-center rounded-pill border px-4 font-sans text-xs font-semibold transition-colors',
              rating === opt.value
                ? 'border-ink bg-ink text-paper'
                : 'border-sand bg-bone text-ink hover:border-ink/60',
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <Textarea
        label="Private comment (optional — only admins can read)"
        placeholder="Any helpful note for campus safety..."
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={MAX_FEEDBACK_COMMENT_LENGTH}
        rows={2}
        disabled={isPending}
      />

      {error ? (
        <p role="alert" className="font-sans text-xs font-medium text-ink">
          {error}
        </p>
      ) : null}

      <Button
        type="button"
        variant="primary"
        size="sm"
        disabled={isPending || !rating}
        onClick={handleSubmit}
        className="w-fit"
      >
        {isPending ? 'Saving…' : 'Submit feedback'}
      </Button>
    </div>
  );
}
