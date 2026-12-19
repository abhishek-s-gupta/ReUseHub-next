import { ItemCardSkeleton, Skeleton } from '@/components/ui';

export default function SavedLoading() {
  return (
    <section
      role="status"
      aria-label="Loading saved items"
      className="mx-auto w-full max-w-container px-5 pb-24 pt-12 sm:px-8"
    >
      <Skeleton variant="text" className="h-4 w-24" />
      <Skeleton variant="text" className="mt-3 h-14 w-64" />
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <ItemCardSkeleton key={i} />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </section>
  );
}
