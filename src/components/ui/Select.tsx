import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: readonly SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, options, placeholder, id, className, ...props },
  ref,
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className="flex w-full flex-col gap-2">
      {label ? (
        <label
          htmlFor={selectId}
          className="font-sans text-label font-semibold uppercase text-mute"
        >
          {label}
        </label>
      ) : null}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          style={{ WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none' }}
          className={cn(
            'min-h-[46px] w-full appearance-none rounded-input border border-sand bg-paper bg-none py-2.5 pl-4 pr-10 font-sans text-base text-ink',
            'shadow-sm transition-colors duration-150',
            'focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/15',
            'disabled:cursor-not-allowed disabled:opacity-60',
            error && 'border-persimmon focus:border-persimmon focus:ring-persimmon/25',
            className,
          )}
          {...props}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute"
        />
      </div>
      {error ? (
        <p id={errorId} role="alert" className="font-sans text-xs font-medium text-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
});
