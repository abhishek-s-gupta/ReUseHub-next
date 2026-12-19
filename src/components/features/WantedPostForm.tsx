'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { Button, Card, Input, Select, Textarea, useToast } from '@/components/ui';
import type { LookupOption } from '@/lib/actions/items';
import { createWantedPostAction } from '@/lib/actions/wanted';
import { MAX_WANTED_DESCRIPTION_LENGTH } from '@/lib/validators/wanted';

export interface WantedPostFormProps {
  categories: readonly LookupOption[];
  initialTitle: string;
  supabaseConfigured: boolean;
}

export function WantedPostForm({
  categories,
  initialTitle,
  supabaseConfigured,
}: WantedPostFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [neededBy, setNeededBy] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }

    startTransition(async () => {
      const res = await createWantedPostAction({
        title: title.trim(),
        description: description.trim() || undefined,
        categoryId: categoryId || undefined,
        neededBy: neededBy || undefined,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHORIZED') {
          router.push('/sign-in?next=%2Fwanted%2Fnew');
          return;
        }
        setError(res.error ?? 'Could not publish your request.');
        return;
      }

      toast({
        title: 'Request posted!',
        description: 'Campus members can now offer matching items.',
        variant: 'success',
      });
      router.push(res.wantedId ? `/wanted/${res.wantedId}` : '/wanted');
      router.refresh();
    });
  };

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <Link
        href="/wanted"
        className="inline-flex min-h-[44px] items-center gap-2 font-sans text-sm font-medium text-mute transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to wanted board</span>
      </Link>

      <h1 className="mt-3 font-display text-[clamp(36px,5vw,56px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
        Post a <span className="text-persimmon">request.</span>
      </h1>
      <p className="mt-3 font-sans text-base text-mute">
        Tell campus what you need. Posts expire automatically after 30 days and you get notified if
        a matching item is listed.
      </p>

      {!supabaseConfigured ? (
        <div
          role="status"
          className="mt-6 flex items-start gap-2.5 rounded-input border border-butter bg-butter/40 p-4 font-sans text-sm text-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Connect Supabase in <code className="rounded bg-paper px-1 py-0.5">.env.local</code> to
            publish wanted posts.
          </p>
        </div>
      ) : null}

      <Card surface="paper" radius="panel" className="mt-6 p-6 sm:p-9">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-input border border-ink/20 bg-persimmon/20 p-3.5 font-sans text-sm text-ink"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{error}</p>
            </div>
          ) : null}

          <Input
            label="What are you looking for?"
            placeholder="e.g. Digital Multimeter for Sem 3 lab"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={80}
            required
            disabled={isPending}
          />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Select
              label="Category"
              value={categoryId}
              options={[{ value: '', label: 'Any category' }, ...categories]}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={isPending}
            />
            <Input
              label="Needed by (optional)"
              type="date"
              value={neededBy}
              onChange={(e) => setNeededBy(e.target.value)}
              disabled={isPending}
            />
          </div>

          <Textarea
            label="Details (optional)"
            placeholder="Mention model, edition, or pickup preference..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={MAX_WANTED_DESCRIPTION_LENGTH}
            rows={4}
            disabled={isPending}
          />

          <div className="flex flex-wrap gap-3 pt-1">
            <Button type="submit" variant="primary" size="lg" disabled={isPending}>
              {isPending ? (
                <Loader2
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : null}
              <span>{isPending ? 'Publishing…' : 'Post request'}</span>
            </Button>
            <Link href="/wanted">
              <Button type="button" variant="outline" size="lg" disabled={isPending}>
                Cancel
              </Button>
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
