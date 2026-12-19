import { Skeleton } from '@/components/ui';

export default function ImpactLoading() {
  return (
    <section
      role="status"
      aria-label="Loading campus impact"
      className="mx-auto w-full max-w-container px-5 pb-24 pt-12 sm:px-8"
    >
      <Skeleton variant="text" className="h-4 w-24" />
      <Skeleton variant="text" className="mt-3 h-20 w-80 sm:w-[480px]" />
      <Skeleton variant="text" className="mt-3 h-20 w-56 sm:w-72" />
      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Skeleton variant="card" className="h-80 w-full" />
        <Skeleton variant="card" className="h-80 w-full" />
        <Skeleton variant="card" className="h-80 w-full" />
      </div>
      <span className="sr-only">Loading…</span>
    </section>
  );
}
