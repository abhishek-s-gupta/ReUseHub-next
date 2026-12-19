import { Skeleton } from '@/components/ui';

export default function ListLoading() {
  return (
    <section
      role="status"
      aria-label="Loading listing form"
      className="mx-auto w-full max-w-container px-5 pb-24 pt-12 sm:px-8"
    >
      <Skeleton variant="text" className="h-16 w-72 sm:h-20 sm:w-96" />
      <Skeleton variant="text" className="mt-4 h-16 w-64 sm:h-20 sm:w-80" />
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <Skeleton variant="card" className="h-56 w-full" />
          <Skeleton variant="rect" className="h-12 w-full" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Skeleton variant="rect" className="h-12 w-full" />
            <Skeleton variant="rect" className="h-12 w-full" />
          </div>
          <Skeleton variant="rect" className="h-28 w-full" />
        </div>
        <div className="lg:col-span-5">
          <Skeleton variant="card" className="h-80 w-full" />
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </section>
  );
}
