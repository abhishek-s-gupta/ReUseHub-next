import { Skeleton } from '@/components/ui';

export default function NotificationsLoading() {
  return (
    <section
      role="status"
      aria-label="Loading notifications"
      className="mx-auto w-full max-w-container px-5 pb-24 pt-12 sm:px-8"
    >
      <Skeleton variant="text" className="h-4 w-20" />
      <Skeleton variant="text" className="mt-3 h-14 w-72" />
      <Skeleton variant="card" className="mt-8 h-80 w-full" />
      <span className="sr-only">Loading…</span>
    </section>
  );
}
