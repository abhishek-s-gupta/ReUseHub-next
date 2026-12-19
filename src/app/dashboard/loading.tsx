import { Skeleton } from '@/components/ui';

export default function DashboardLoading() {
  return (
    <section
      role="status"
      aria-label="Loading dashboard"
      className="mx-auto w-full max-w-container px-5 pb-24 pt-10 sm:px-8"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <Skeleton variant="card" className="h-64 w-full" />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-9">
          <Skeleton variant="text" className="h-12 w-72" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Skeleton variant="card" className="h-28 w-full" />
            <Skeleton variant="card" className="h-28 w-full" />
            <Skeleton variant="card" className="h-28 w-full" />
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <Skeleton variant="card" className="h-64 md:col-span-7" />
            <Skeleton variant="card" className="h-64 md:col-span-5" />
          </div>
          <Skeleton variant="card" className="h-72 w-full" />
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </section>
  );
}
