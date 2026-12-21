'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { Button, Input, Select, useToast, type SelectOption } from '@/components/ui';
import { siteConfig } from '@/config/site';
import { signUpAction } from '@/lib/actions/auth';
import { enableGuestModeCookie, resolveGuestDestination } from '@/lib/utils/guest';
import { createSignUpSchema, type SignUpFormValues } from '@/lib/validators/auth';

export interface SignUpFormProps {
  nextPath: string;
  allowedDomain: string;
  departments: readonly SelectOption[];
  supabaseConfigured: boolean;
}

export function SignUpForm({
  nextPath,
  allowedDomain,
  departments,
  supabaseConfigured,
}: SignUpFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const schema = useMemo(() => createSignUpSchema(allowedDomain), [allowedDomain]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      departmentId: '',
      email: '',
      password: '',
      next: nextPath,
    },
  });

  const busy = isPending || isSubmitting;

  const onSubmit = (values: SignUpFormValues) => {
    setServerError(null);
    setConfirmationMessage(null);

    startTransition(async () => {
      const result = await signUpAction({ ...values, next: nextPath });

      if (!result.ok) {
        if (result.fieldErrors?.fullName) {
          setError('fullName', { message: result.fieldErrors.fullName });
        }
        if (result.fieldErrors?.departmentId) {
          setError('departmentId', { message: result.fieldErrors.departmentId });
        }
        if (result.fieldErrors?.email) {
          setError('email', { message: result.fieldErrors.email });
        }
        if (result.fieldErrors?.password) {
          setError('password', { message: result.fieldErrors.password });
        }
        const message = result.error ?? 'Unable to create your account right now.';
        setServerError(message);
        return;
      }

      if (result.redirectTo) {
        toast({
          title: 'Account created',
          description: result.message ?? `Welcome to ${siteConfig.name}!`,
          variant: 'success',
        });
        router.push(result.redirectTo);
        router.refresh();
        return;
      }

      const info =
        result.message ?? 'Account created! Check your college inbox to confirm your email.';
      setConfirmationMessage(info);
      toast({ title: 'Confirm your email', description: info, variant: 'success' });
    });
  };

  const signInHref =
    nextPath && nextPath !== '/dashboard'
      ? `/sign-in?next=${encodeURIComponent(nextPath)}`
      : '/sign-in';

  return (
    <div>
      <h2 className="font-display text-[clamp(40px,4.8vw,56px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
        Create your
        <br />
        account.
      </h2>
      <p className="mt-3 font-sans text-base text-mute">
        Campus-only access. Sign up with your <strong className="text-ink">@{allowedDomain}</strong>{' '}
        email.
      </p>

      {!supabaseConfigured ? (
        <div
          role="status"
          className="mt-6 flex items-start gap-2.5 rounded-input border border-butter bg-butter/40 p-3.5 font-sans text-sm text-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Supabase credentials are not configured yet. Add them in{' '}
            <code className="rounded bg-paper px-1 py-0.5 text-xs">.env.local</code> to enable
            account registration.
          </p>
        </div>
      ) : null}

      {confirmationMessage ? (
        <div
          role="status"
          className="mt-6 flex items-start gap-2.5 rounded-input bg-pine p-4 font-sans text-sm text-paper"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-butter" aria-hidden="true" />
          <div>
            <p className="font-semibold">Almost there!</p>
            <p className="mt-1 text-paper/85">{confirmationMessage}</p>
            <Link
              href={signInHref}
              className="mt-3 inline-block border-b border-butter pb-0.5 text-xs font-semibold text-butter"
            >
              Go to sign in →
            </Link>
          </div>
        </div>
      ) : null}

      {serverError ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-input border border-ink/20 bg-persimmon/20 p-3.5 font-sans text-sm font-medium text-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{serverError}</p>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-7 flex flex-col gap-4">
        <Input
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="e.g. Aarav Sharma"
          error={errors.fullName?.message}
          disabled={busy}
          {...register('fullName')}
        />

        {departments.length > 0 ? (
          <Select
            label="Department"
            options={departments}
            placeholder="Select your department"
            defaultValue=""
            error={errors.departmentId?.message}
            disabled={busy}
            {...register('departmentId')}
          />
        ) : (
          <Input
            label="Department"
            type="text"
            disabled
            value=""
            placeholder="Connect Supabase to load departments"
            hint="Optional at sign-up — editable anytime in your hub."
          />
        )}

        <Input
          label="College email"
          type="email"
          autoComplete="email"
          placeholder={`you@${allowedDomain}`}
          error={errors.email?.message}
          disabled={busy}
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          error={errors.password?.message}
          disabled={busy}
          {...register('password')}
        />

        <Button type="submit" variant="primary" size="lg" disabled={busy} className="mt-2 w-full">
          {busy ? (
            <>
              <Loader2
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span>Creating account…</span>
            </>
          ) : (
            <>
              <span>Create account</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </Button>

        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="h-px flex-1 bg-sand" />
          <span className="font-sans text-xs font-medium uppercase tracking-wider text-mute">
            or
          </span>
          <span aria-hidden="true" className="h-px flex-1 bg-sand" />
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={busy}
          className="w-full"
          onClick={() => {
            enableGuestModeCookie();
            toast({
              title: 'Browsing as guest',
              description:
                'Explore listings, wanted posts, and campus impact. Sign in anytime to list or request.',
              variant: 'default',
            });
            router.push(resolveGuestDestination(nextPath));
            router.refresh();
          }}
        >
          Continue as guest
        </Button>
      </form>

      <p className="mt-6 font-sans text-sm text-mute">
        Already have an account?{' '}
        <Link
          href={signInHref}
          className="border-b-2 border-persimmon pb-0.5 font-semibold text-ink transition-colors hover:text-ink/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
