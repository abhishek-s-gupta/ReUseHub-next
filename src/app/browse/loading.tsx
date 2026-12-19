import { ItemCardSkeleton, Skeleton } from '@/components/ui';

export default function BrowseLoading() {
  return (
    <section
      role="status"
      aria-label="Loading campus items"
      className="mx-auto w-full max-w-container px-5 pb-24 pt-10 sm:px-8"
    >
      <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <Skeleton variant="text" className="h-16 w-64 sm:h-20 sm:w-80" />
          <Skeleton variant="text" className="mt-3 h-16 w-72 sm:h-20 sm:w-96" />
        </div>
        <div className="lg:col-span-6">
          <Skeleton variant="text" className="mb-2 h-3 w-36" />
          <Skeleton variant="text" className="h-12 w-full" />
        </div>
      </div>

      <div className="mt-7 flex gap-2.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} variant="text" className="h-11 w-24" />
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="hidden lg:col-span-3 lg:block">
          <Skeleton variant="card" className="h-96 w-full" />
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-9 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ItemCardSkeleton key={i} />
          ))}
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </section>
  );
}
