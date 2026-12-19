import { Skeleton } from '@/components/ui';

export default function ItemDetailLoading() {
  return (
    <section
      role="status"
      aria-label="Loading item details"
      className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8"
    >
      <Skeleton variant="text" className="h-5 w-32" />
      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-6">
          <Skeleton variant="card" className="aspect-[4/3] w-full" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} variant="rect" className="aspect-[4/3] w-full" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4 lg:col-span-6">
          <Skeleton variant="text" className="h-6 w-24" />
          <Skeleton variant="text" className="h-14 w-4/5" />
          <Skeleton variant="text" className="h-20 w-full" />
          <Skeleton variant="card" className="h-32 w-full" />
          <Skeleton variant="rect" className="h-28 w-full" />
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </section>
  );
}
