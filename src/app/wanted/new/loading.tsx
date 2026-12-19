import { Card, Skeleton } from '@/components/ui';

export default function NewWantedLoading() {
  return (
    <section className="mx-auto w-full max-w-[720px] px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      <Skeleton variant="text" className="h-12 w-72" />
      <Card surface="paper" radius="panel" className="mt-6 space-y-5 p-8">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-12 w-40 rounded-pill" />
      </Card>
    </section>
  );
}
