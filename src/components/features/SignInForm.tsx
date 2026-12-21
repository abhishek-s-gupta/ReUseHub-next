'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, MailCheck } from 'lucide-react';
import { Button, Input, useToast } from '@/components/ui';
import { resendConfirmationEmailAction } from '@/lib/actions/auth';
import {
  clearGuestModeCookie,
  enableGuestModeCookie,
  resolveGuestDestination,
} from '@/lib/utils/guest';
import { signInSchema, type AuthActionResult, type SignInInput } from '@/lib/validators/auth';

export interface SignInFormProps {
  nextPath: string;
  allowedDomain: string;
  supabaseConfigured: boolean;
  initialErrorCode?: string;
  initialError?: string;
}

const CLIENT_SIGN_IN_TIMEOUT_MS = 15_000;

function isExpiredLinkParam(errorCode?: string, error?: string): boolean {
  return errorCode === 'otp_expired' || error === 'access_denied';
}

export function SignInForm({
  nextPath,
  allowedDomain,
  supabaseConfigured,
  initialErrorCode,
  initialError,
}: SignInFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [linkExpired, setLinkExpired] = useState<boolean>(() =>
    isExpiredLinkParam(initialErrorCode, initialError),
  );
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
      next: nextPath,
    },
  });

  // Supabase often appends #error=access_denied&error_code=otp_expired in the URL hash fragment
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash;
    if (!hash || hash.length < 2) return;
    const hashParams = new URLSearchParams(hash.slice(1));
    const hashCode = hashParams.get('error_code') ?? undefined;
    const hashError = hashParams.get('error') ?? undefined;
    if (isExpiredLinkParam(hashCode, hashError)) {
      setLinkExpired(true);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const busy = isSigningIn || isResending;

  const onSubmit = async (values: SignInInput) => {
    setServerError(null);
    setResendMessage(null);
    setIsSigningIn(true);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_SIGN_IN_TIMEOUT_MS);

    try {
      const response = await fetch('/api/auth/sign-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, next: nextPath }),
        signal: controller.signal,
      });

      const result = (await response.json()) as AuthActionResult;

      if (!result.ok) {
        if (result.fieldErrors?.email) {
          setError('email', { message: result.fieldErrors.email });
        }
        if (result.fieldErrors?.password) {
          setError('password', { message: result.fieldErrors.password });
        }
        const message = result.error ?? 'Unable to sign in. Please try again.';
        setServerError(message);
        if (message.toLowerCase().includes('confirm your college email')) {
          setLinkExpired(true);
        }
        return;
      }

      clearGuestModeCookie();
      toast({
        title: 'Welcome back',
        description: 'Redirecting to your campus hub.',
        variant: 'success',
      });
      router.push(result.redirectTo ?? nextPath);
      router.refresh();
    } catch (err) {
      const isTimeout =
        err instanceof Error && (err.name === 'AbortError' || err.message === 'timeout');
      setServerError(
        isTimeout
          ? 'Sign-in timed out while contacting the campus server. Please check your connection and try again.'
          : 'Unable to reach the campus server right now. Please try again.',
      );
    } finally {
      clearTimeout(timer);
      setIsSigningIn(false);
    }
  };

  const handleResendConfirmation = async () => {
    setServerError(null);
    setResendMessage(null);
    const email = getValues('email').trim();
    if (!email) {
      setError('email', { message: 'Enter your college email above, then click Resend.' });
      return;
    }

    setIsResending(true);
    try {
      const result = await resendConfirmationEmailAction(email, nextPath);
      if (!result.ok) {
        setServerError(result.error ?? 'Could not resend confirmation email.');
        return;
      }
      const msg =
        result.message ?? `Confirmation link sent to ${email}. Check your inbox and spam folder.`;
      setResendMessage(msg);
      toast({ title: 'Confirmation sent', description: msg, variant: 'success' });
    } catch {
      setServerError('Could not resend confirmation email right now. Please try again.');
    } finally {
      setIsResending(false);
    }
  };

  const signUpHref =
    nextPath && nextPath !== '/dashboard'
      ? `/sign-up?next=${encodeURIComponent(nextPath)}`
      : '/sign-up';

  return (
    <div>
      <h2 className="font-display text-[clamp(40px,4.8vw,56px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
        Welcome
        <br />
        back.
      </h2>
      <p className="mt-3 font-sans text-base text-mute">
        Sign in with your college email (@{allowedDomain}).
      </p>

      {!supabaseConfigured ? (
        <div
          role="status"
          className="mt-6 flex items-start gap-2.5 rounded-input border border-butter bg-butter/40 p-3.5 font-sans text-sm text-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Supabase credentials are not configured yet. Copy{' '}
            <code className="rounded bg-paper px-1 py-0.5 text-xs">.env.example</code> to{' '}
            <code className="rounded bg-paper px-1 py-0.5 text-xs">.env.local</code> to enable live
            sign-in.
          </p>
        </div>
      ) : null}

      {linkExpired ? (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-3 rounded-input border border-butter bg-butter/40 p-4 font-sans text-sm text-ink"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="font-medium">This confirmation link has expired or was already used.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={handleResendConfirmation}
            className="w-fit"
          >
            {isResending ? (
              <Loader2
                className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isResending ? 'Sending…' : 'Resend confirmation email'}</span>
          </Button>
        </div>
      ) : null}

      {resendMessage ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-input border border-pine/30 bg-pine/10 p-3.5 font-sans text-sm text-ink"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-pine" aria-hidden="true" />
          <p>{resendMessage}</p>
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

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 flex flex-col gap-5">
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
          autoComplete="current-password"
          placeholder="••••••••"
          error={errors.password?.message}
          disabled={busy}
          {...register('password')}
        />

        <Button type="submit" variant="primary" size="lg" disabled={busy} className="mt-2 w-full">
          {isSigningIn ? (
            <>
              <Loader2
                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span>Signing in…</span>
            </>
          ) : (
            <>
              <span>Sign in</span>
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
        New here?{' '}
        <Link
          href={signUpHref}
          className="border-b-2 border-persimmon pb-0.5 font-semibold text-ink transition-colors hover:text-ink/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
