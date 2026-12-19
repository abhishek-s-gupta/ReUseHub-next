import { Card, Skeleton } from '@/components/ui';

export default function WantedLoading() {
  return (
    <section
      className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-12"
      aria-busy="true"
      aria-label="Loading wanted board"
    >
      <Skeleton variant="text" className="h-3 w-28" />
      <Skeleton variant="text" className="mt-3 h-14 w-96 max-w-full" />
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-[50px] w-full max-w-[460px]" />
        <Skeleton className="h-11 w-36 rounded-pill" />
      </div>
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} surface="paper" radius="card" className="space-y-4 p-6">
            <div className="flex justify-between">
              <Skeleton className="h-6 w-20 rounded-pill" />
              <Skeleton className="h-6 w-16 rounded-pill" />
            </div>
            <Skeleton variant="text" className="h-7 w-3/4" />
            <Skeleton variant="text" className="h-4 w-full" />
            <Skeleton className="mt-4 h-11 w-full rounded-pill" />
          </Card>
        ))}
      </div>
    </section>
  );
}
