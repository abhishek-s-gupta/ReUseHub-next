'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastVariant = 'default' | 'success' | 'warning' | 'error';

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

export interface ToastItem extends ToastOptions {
  id: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toasts: readonly ToastItem[];
  toast: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_CLASSES: Record<ToastVariant, string> = {
  default: 'bg-ink text-paper border-paper/10',
  success: 'bg-pine text-paper border-paper/15',
  // DESIGN.md rule: text on butter/persimmon is ink, never white
  warning: 'bg-butter text-ink border-ink/15',
  error: 'bg-persimmon text-ink border-ink/15',
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  switch (variant) {
    case 'success':
      return <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />;
    case 'warning':
    case 'error':
      return <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />;
    case 'default':
    default:
      return <Info className="h-5 w-5 shrink-0" aria-hidden="true" />;
  }
}

export interface ToastViewProps {
  item: ToastItem;
  onDismiss: (id: string) => void;
}

export function ToastView({ item, onDismiss }: ToastViewProps) {
  const prefersReduced = useReducedMotion();
  const isError = item.variant === 'error';

  return (
    <motion.div
      layout
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
      animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
      transition={{ duration: prefersReduced ? 0.2 : 0.25, ease: [0.2, 0.7, 0.2, 1] }}
      className={cn(
        'pointer-events-auto flex w-full max-w-[380px] items-start gap-3 rounded-card border p-4 shadow-hover',
        VARIANT_CLASSES[item.variant],
      )}
    >
      <div className="mt-0.5">
        <ToastIcon variant={item.variant} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm font-bold leading-snug tracking-[-0.01em]">
          {item.title}
        </p>
        {item.description ? (
          <p className="mt-0.5 font-sans text-xs leading-relaxed opacity-95">{item.description}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label={`Dismiss notification: ${item.title}`}
        className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full opacity-80 transition-opacity hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </motion.div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const counterRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    ({ title, description, variant = 'default', duration = 4500 }: ToastOptions): string => {
      counterRef.current += 1;
      const id = `toast-${Date.now()}-${counterRef.current}`;
      const newToast: ToastItem = { id, title, description, variant, duration };

      setToasts((prev) => [...prev.slice(-3), newToast]);

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismiss(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismiss],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
      <div
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-4 left-4 right-4 z-[90] flex flex-col items-end gap-2.5 sm:bottom-6 sm:left-auto sm:right-6 sm:w-[380px]"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => (
            <ToastView key={item.id} item={item} onDismiss={dismiss} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider.');
  }
  return ctx;
}
