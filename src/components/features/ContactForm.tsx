'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, Loader2, Send } from 'lucide-react';
import { Button, Card, Input, Textarea, useToast } from '@/components/ui';
import { siteConfig } from '@/config/site';
import { submitFeedbackAction } from '@/lib/actions/launch';
import { feedbackSchema, type FeedbackInput } from '@/lib/validators/launch';

export function ContactForm() {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FeedbackInput>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      message: '',
      contactEmail: '',
      pagePath: '/contact',
    },
  });

  const messageValue = watch('message') ?? '';

  const onSubmit = (values: FeedbackInput) => {
    setServerError(null);
    setSent(false);

    startTransition(async () => {
      const result = await submitFeedbackAction({
        message: values.message,
        contactEmail: values.contactEmail?.trim() || undefined,
        pagePath: '/contact',
      });

      if (!result.ok) {
        setServerError(result.error ?? 'Could not send your message right now.');
        return;
      }

      setSent(true);
      reset({ message: '', contactEmail: '', pagePath: '/contact' });
      toast({
        title: 'Message sent!',
        description: `Thanks for reaching out to the ${siteConfig.name} team.`,
        variant: 'success',
      });
    });
  };

  return (
    <Card surface="paper" radius="panel" className="border border-sand p-7 sm:p-9">
      <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
        Send a message
      </h2>
      <p className="mt-2 font-sans text-sm leading-relaxed text-mute">
        Report a bug, suggest a feature, or ask a campus admin a question. Saved securely to our
        admin inbox (rate-limited to prevent spam).
      </p>

      {sent ? (
        <div
          role="status"
          className="mt-6 flex items-start gap-3 rounded-input border border-pine/30 bg-pine/10 p-4 font-sans text-sm text-ink"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-pine" aria-hidden="true" />
          <div>
            <p className="font-semibold">Message received</p>
            <p className="mt-0.5 text-mute">
              Campus admins review incoming messages regularly. You can also email{' '}
              <a
                href={`mailto:${siteConfig.supportEmail}`}
                className="font-semibold text-ink underline"
              >
                {siteConfig.supportEmail}
              </a>
              .
            </p>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 flex flex-col gap-5">
        <Input
          label="Email (optional)"
          type="email"
          placeholder={`you@${siteConfig.domain}`}
          hint="Include your college email if you would like a reply."
          error={errors.contactEmail?.message}
          disabled={isPending}
          {...register('contactEmail')}
        />

        <div className="flex flex-col gap-1.5">
          <Textarea
            label="Message"
            rows={5}
            maxLength={500}
            placeholder="Tell us how we can help..."
            error={errors.message?.message}
            disabled={isPending}
            {...register('message')}
          />
          <p className="text-right font-sans text-[11px] text-mute">
            {messageValue.trim().length}/500
          </p>
        </div>

        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-input border border-ink/20 bg-persimmon/20 p-3.5 font-sans text-sm font-medium text-ink"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{serverError}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" size="lg" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <span>Sending…</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Send message</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}
