'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { Button, Input, useToast } from '@/components/ui';
import { signInAction } from '@/lib/actions/auth';
import { signInSchema, type SignInInput } from '@/lib/validators/auth';

export interface SignInFormProps {
  nextPath: string;
  allowedDomain: string;
  supabaseConfigured: boolean;
}

export function SignInForm({ nextPath, allowedDomain, supabaseConfigured }: SignInFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
      next: nextPath,
    },
  });

  const busy = isPending || isSubmitting;

  const onSubmit = (values: SignInInput) => {
    setServerError(null);

    startTransition(async () => {
      const result = await signInAction({ ...values, next: nextPath });

      if (!result.ok) {
        if (result.fieldErrors?.email) {
          setError('email', { message: result.fieldErrors.email });
        }
        if (result.fieldErrors?.password) {
          setError('password', { message: result.fieldErrors.password });
        }
        const message = result.error ?? 'Unable to sign in. Please try again.';
        setServerError(message);
        return;
      }

      toast({
        title: 'Welcome back',
        description: 'Redirecting to your campus hub.',
        variant: 'success',
      });
      router.push(result.redirectTo ?? nextPath);
      router.refresh();
    });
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
          {busy ? (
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
