import { Card, Skeleton } from '@/components/ui';

export default function WantedDetailLoading() {
  return (
    <section className="mx-auto w-full max-w-[880px] px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <Card surface="paper" radius="panel" className="space-y-4 p-8">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-24 rounded-pill" />
          <Skeleton className="h-6 w-16 rounded-pill" />
        </div>
        <Skeleton variant="text" className="h-12 w-3/4" />
        <Skeleton variant="text" className="h-5 w-full" />
      </Card>
      <Card surface="paper" radius="panel" className="mt-8 space-y-4 p-8">
        <Skeleton variant="text" className="h-7 w-40" />
        <Skeleton className="h-24 w-full" />
      </Card>
    </section>
  );
}
