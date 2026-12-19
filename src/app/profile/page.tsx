import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { Card, getButtonClasses } from '@/components/ui';
import { ProfileClient } from '@/components/features/ProfileClient';
import { getProfilePageData } from '@/lib/queries/profile';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Profile',
};

export default async function ProfilePage() {
  const data = await getProfilePageData();

  if (data.state === 'unauthenticated') {
    redirect('/sign-in?next=%2Fprofile');
  }

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <p className="font-sans text-label font-semibold uppercase text-mute">Account</p>
      <h1 className="mt-2 font-display text-[clamp(38px,5.4vw,64px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
        Your <span className="text-persimmon">profile.</span>
      </h1>

      {data.state === 'unconfigured' ? (
        <Card surface="paper" radius="panel" className="mt-8 p-8 sm:p-10">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Connect Supabase to manage your profile
              </h2>
              <p className="mt-2 max-w-[540px] font-sans text-sm leading-relaxed text-mute">
                Once <code className="rounded bg-bone px-1 py-0.5">.env.local</code> is configured
                and migration <code className="rounded bg-bone px-1 py-0.5">0009</code> is applied,
                you can edit your name, department, upload an avatar to the{' '}
                <code className="rounded bg-bone px-1 py-0.5">avatars</code> bucket, and view your
                listings &amp; reuse count.
              </p>
              <Link
                href="/dashboard"
                className={getButtonClasses({ variant: 'primary', size: 'md', className: 'mt-6' })}
              >
                Go to my hub
              </Link>
            </div>
          </div>
        </Card>
      ) : data.state === 'error' ? (
        <Card surface="paper" radius="panel" className="mt-8 p-8">
          <p className="font-sans text-sm text-ink">{data.errorMessage}</p>
        </Card>
      ) : (
        <ProfileClient data={data} />
      )}
    </section>
  );
}
