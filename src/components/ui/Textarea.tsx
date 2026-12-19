import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, id, rows = 4, className, ...props },
  ref,
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const errorId = `${textareaId}-error`;
  const hintId = `${textareaId}-hint`;

  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ');

  return (
    <div className="flex w-full flex-col gap-2">
      {label ? (
        <label
          htmlFor={textareaId}
          className="font-sans text-label font-semibold uppercase text-mute"
        >
          {label}
        </label>
      ) : null}
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={cn(
          'min-h-[112px] w-full resize-y rounded-input border border-sand bg-paper px-4 py-3 font-sans text-base text-ink placeholder:text-mute/70',
          'shadow-sm transition-colors duration-150',
          'focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/15',
          'disabled:cursor-not-allowed disabled:opacity-60',
          error && 'border-persimmon focus:border-persimmon focus:ring-persimmon/25',
          className,
        )}
        {...props}
      />
      {hint && !error ? (
        <p id={hintId} className="font-sans text-xs text-mute">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="font-sans text-xs font-medium text-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
});
