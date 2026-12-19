import { Card, Skeleton } from '@/components/ui';

export default function AdminAuditLoading() {
  return (
    <div className="mt-8 flex flex-col gap-6" aria-busy="true" aria-label="Loading audit log">
      <Skeleton variant="text" className="h-4 w-72" />
      <Card surface="paper" radius="panel" className="divide-y divide-sand overflow-hidden">
        <div className="grid grid-cols-4 gap-4 px-6 py-4">
          <Skeleton variant="text" className="h-3 w-16" />
          <Skeleton variant="text" className="h-3 w-16" />
          <Skeleton variant="text" className="h-3 w-20" />
          <Skeleton variant="text" className="h-3 w-24" />
        </div>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="grid grid-cols-4 gap-4 px-6 py-4">
            <Skeleton variant="text" className="h-4 w-28" />
            <Skeleton variant="text" className="h-4 w-24" />
            <Skeleton className="h-6 w-28 rounded-pill" />
            <Skeleton variant="text" className="h-4 w-full" />
          </div>
        ))}
      </Card>
    </div>
  );
}
