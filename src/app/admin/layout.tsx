import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { Card, getButtonClasses } from '@/components/ui';
import { AdminNavTabs } from '@/components/features/AdminNavTabs';
import { ForbiddenView } from '@/components/features/ForbiddenView';
import { requireAdminAccess } from '@/lib/queries/admin';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin',
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const access = await requireAdminAccess();

  if (access.state === 'unauthenticated') {
    redirect('/sign-in?next=%2Fadmin');
  }

  if (access.state === 'forbidden') {
    return (
      <ForbiddenView
        title="Admin access required."
        description="Only campus accounts with role=admin can view moderation queues, platform stats, and audit logs."
        backHref="/dashboard"
        backLabel="Back to my hub"
      />
    );
  }

  if (access.state === 'unconfigured') {
    return (
      <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
        <p className="font-sans text-label font-semibold uppercase text-mute">Moderation</p>
        <h1 className="mt-2 font-display text-[clamp(38px,5.4vw,64px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
          Admin <span className="text-persimmon">console.</span>
        </h1>
        <Card surface="paper" radius="panel" className="mt-8 p-8 sm:p-10">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Connect Supabase to enable admin moderation
              </h2>
              <p className="mt-2 max-w-[560px] font-sans text-sm leading-relaxed text-mute">
                Once <code className="rounded bg-bone px-1 py-0.5">.env.local</code> is configured
                and migration <code className="rounded bg-bone px-1 py-0.5">0010</code> is applied,
                accounts with <code className="rounded bg-bone px-1 py-0.5">role = admin</code>{' '}
                (such as the seeded Library admin) can manage listings, users, reports, platform
                stats, and the immutable audit log here.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/dashboard"
                  className={getButtonClasses({ variant: 'primary', size: 'md' })}
                >
                  Go to my hub
                </Link>
                <Link
                  href="/browse"
                  className={getButtonClasses({ variant: 'outline', size: 'md' })}
                >
                  Browse items
                </Link>
              </div>
            </div>
          </div>
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-sans text-label font-semibold uppercase text-mute">
            Campus moderation
          </p>
          <h1 className="mt-2 font-display text-[clamp(38px,5.4vw,64px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
            Admin <span className="text-persimmon">console.</span>
          </h1>
        </div>
        {access.fullName ? (
          <p className="font-sans text-sm text-mute">
            Signed in as <strong className="text-ink">{access.fullName}</strong> (admin)
          </p>
        ) : null}
      </div>

      <AdminNavTabs />
      {children}
    </section>
  );
}
