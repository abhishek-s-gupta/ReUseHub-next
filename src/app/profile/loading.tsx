import { Skeleton } from '@/components/ui';

export default function ProfileLoading() {
  return (
    <section
      role="status"
      aria-label="Loading profile"
      className="mx-auto w-full max-w-container px-5 pb-24 pt-12 sm:px-8"
    >
      <Skeleton variant="text" className="h-4 w-20" />
      <Skeleton variant="text" className="mt-3 h-14 w-64" />
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton variant="card" className="h-80 lg:col-span-8" />
        <Skeleton variant="card" className="h-80 lg:col-span-4" />
      </div>
      <span className="sr-only">Loading…</span>
    </section>
  );
}
