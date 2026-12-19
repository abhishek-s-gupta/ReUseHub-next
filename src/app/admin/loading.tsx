import { Skeleton } from '@/components/ui';

export default function AdminLoading() {
  return (
    <div className="mt-8 flex flex-col gap-6" aria-busy="true" aria-label="Loading admin panel">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-36 rounded-panel" />
        <Skeleton className="h-36 rounded-panel" />
        <Skeleton className="h-36 rounded-panel" />
        <Skeleton className="h-36 rounded-panel" />
      </div>
      <Skeleton className="h-72 rounded-panel" />
    </div>
  );
}
