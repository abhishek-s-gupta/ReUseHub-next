'use client';

import { useEffect, useState, useTransition } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MessageSquare, X } from 'lucide-react';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import { OPEN_FEEDBACK_EVENT, siteConfig } from '@/config/site';
import { submitFeedbackAction } from '@/lib/actions/launch';

export function FeedbackWidget() {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const onOpenFeedback = () => setOpen(true);
    window.addEventListener(OPEN_FEEDBACK_EVENT, onOpenFeedback);
    return () => window.removeEventListener(OPEN_FEEDBACK_EVENT, onOpenFeedback);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!siteConfig.features.feedbackWidget) {
    return null;
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (message.trim().length < 5) {
      setError('Please write at least 5 characters.');
      return;
    }

    startTransition(async () => {
      const res = await submitFeedbackAction({
        message: message.trim(),
        contactEmail: contactEmail.trim() || undefined,
        pagePath: pathname,
      });
      if (!res.ok) {
        setError(res.error ?? 'Could not submit feedback.');
        return;
      }
      setMessage('');
      setContactEmail('');
      setOpen(false);
      toast({
        title: 'Feedback sent!',
        description: `Thanks for helping improve ${siteConfig.name}.`,
        variant: 'success',
      });
    });
  };

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-2">
      <AnimatePresence>
        {open ? (
          <motion.form
            onSubmit={handleSubmit}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            aria-label="Send feedback"
            className="w-[320px] max-w-[calc(100vw-32px)] rounded-card border border-sand bg-paper p-5 shadow-hover"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-base font-extrabold text-ink">Share feedback</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close feedback form"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-mute hover:bg-bone hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 flex flex-col gap-3">
              <Textarea
                label="Message"
                placeholder="Found a bug or have an idea?"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={500}
                rows={3}
                disabled={isPending}
              />
              <Input
                label="Email (optional)"
                type="email"
                placeholder={`you@${siteConfig.domain}`}
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                disabled={isPending}
              />
            </div>

            {error ? (
              <p role="alert" className="mt-2 font-sans text-xs font-medium text-ink">
                {error}
              </p>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isPending}
              className="mt-4 w-full"
            >
              {isPending ? 'Sending…' : 'Send feedback'}
            </Button>
          </motion.form>
        ) : null}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Open feedback widget"
        className="inline-flex min-h-[44px] items-center gap-2 rounded-pill border border-paper/20 bg-ink px-4 font-sans text-xs font-semibold text-paper shadow-soft transition-colors hover:bg-ink/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-persimmon"
      >
        <MessageSquare className="h-4 w-4" aria-hidden="true" />
        <span>Feedback</span>
      </button>
    </div>
  );
}
