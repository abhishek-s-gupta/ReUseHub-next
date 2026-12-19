import { Card, Skeleton } from '@/components/ui';

export default function AdminListingsLoading() {
  return (
    <div className="mt-8 flex flex-col gap-6" aria-busy="true" aria-label="Loading listings">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <Skeleton className="h-[50px] w-full max-w-[440px]" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-10 w-16 rounded-pill" />
          <Skeleton className="h-10 w-24 rounded-pill" />
          <Skeleton className="h-10 w-24 rounded-pill" />
          <Skeleton className="h-10 w-24 rounded-pill" />
        </div>
      </div>
      <Skeleton variant="text" className="h-4 w-48" />
      <Card surface="paper" radius="panel" className="divide-y divide-sand overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:px-7">
            <div className="flex-1 space-y-2">
              <div className="flex gap-2">
                <Skeleton className="h-6 w-20 rounded-pill" />
                <Skeleton className="h-6 w-24 rounded-pill" />
              </div>
              <Skeleton variant="text" className="h-6 w-2/3" />
              <Skeleton variant="text" className="h-3 w-1/2" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-11 w-20 rounded-pill" />
              <Skeleton className="h-11 w-24 rounded-pill" />
              <Skeleton className="h-11 w-24 rounded-pill" />
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
