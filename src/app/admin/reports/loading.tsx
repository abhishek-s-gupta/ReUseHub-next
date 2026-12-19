import { Card, Skeleton } from '@/components/ui';

export default function AdminReportsLoading() {
  return (
    <div className="mt-8 flex flex-col gap-6" aria-busy="true" aria-label="Loading reports">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Skeleton className="h-10 w-20 rounded-pill" />
          <Skeleton className="h-10 w-24 rounded-pill" />
          <Skeleton className="h-10 w-24 rounded-pill" />
        </div>
        <Skeleton variant="text" className="h-4 w-24" />
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i} surface="paper" radius="card" className="space-y-4 p-6">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-16 rounded-pill" />
            <Skeleton variant="text" className="h-4 w-48" />
          </div>
          <Skeleton variant="text" className="h-7 w-1/2" />
          <Skeleton variant="text" className="h-4 w-full" />
          <div className="flex gap-2 border-t border-sand pt-4">
            <Skeleton className="h-11 w-28 rounded-pill" />
            <Skeleton className="h-11 w-40 rounded-pill" />
            <Skeleton className="h-11 w-24 rounded-pill" />
          </div>
        </Card>
      ))}
    </div>
  );
}
