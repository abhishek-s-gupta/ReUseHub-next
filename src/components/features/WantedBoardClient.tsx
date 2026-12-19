'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MessageSquarePlus,
  PlusCircle,
  Search,
} from 'lucide-react';
import { Button, Card, getButtonClasses, Input, Tag } from '@/components/ui';
import type { LookupOption } from '@/lib/actions/items';
import type { WantedPostCardRecord } from '@/lib/queries/wanted';
import { buildWantedPostHrefFromQuery, formatWantedStatusBadge } from '@/lib/validators/wanted';
import { cn } from '@/lib/utils';

export interface WantedBoardClientProps {
  posts: readonly WantedPostCardRecord[];
  categories: readonly LookupOption[];
  totalCount: number;
  page: number;
  totalPages: number;
  initialQuery: string;
  initialCategory: string;
}

export function WantedBoardClient({
  posts,
  categories,
  totalCount,
  page,
  totalPages,
  initialQuery,
  initialCategory,
}: WantedBoardClientProps) {
  const router = useRouter();
  const [searchValue, setSearchValue] = useState(initialQuery);

  const buildUrl = (next: { q?: string; category?: string; page?: number }) => {
    const sp = new URLSearchParams();
    const q = next.q !== undefined ? next.q : initialQuery;
    const category = next.category !== undefined ? next.category : initialCategory;
    const p = next.page ?? 1;
    if (q.trim()) sp.set('q', q.trim());
    if (category) sp.set('category', category);
    if (p > 1) sp.set('page', String(p));
    const qs = sp.toString();
    return qs ? `/wanted?${qs}` : '/wanted';
  };

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    router.push(buildUrl({ q: searchValue, page: 1 }));
  };

  return (
    <div className="mt-8 flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <form onSubmit={handleSearch} className="flex w-full max-w-[460px] items-end gap-2">
          <div className="flex-1">
            <Input
              label="Search wanted posts"
              type="search"
              placeholder="Oscilloscope, drafter, physics textbook..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
            />
          </div>
          <Button type="submit" variant="dark" size="md">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </Button>
        </form>

        <Link
          href={buildWantedPostHrefFromQuery(initialQuery)}
          className={getButtonClasses({ variant: 'primary', size: 'md', className: 'w-fit' })}
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          <span>Post a request</span>
        </Link>
      </div>

      {/* Category Chips */}
      {categories.length > 0 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <Link
            href={buildUrl({ category: '', page: 1 })}
            className={cn(
              'inline-flex min-h-[40px] items-center rounded-pill px-4 font-sans text-xs font-semibold transition-colors',
              !initialCategory
                ? 'bg-ink text-paper'
                : 'border border-sand bg-paper text-ink hover:bg-sand/50',
            )}
          >
            All categories
          </Link>
          {categories.map((cat) => {
            const active = initialCategory === cat.value;
            return (
              <Link
                key={cat.value}
                href={buildUrl({ category: cat.value, page: 1 })}
                className={cn(
                  'inline-flex min-h-[40px] items-center rounded-pill px-4 font-sans text-xs font-semibold transition-colors',
                  active
                    ? 'bg-butter text-ink'
                    : 'border border-sand bg-paper text-ink hover:bg-sand/50',
                )}
              >
                {cat.label}
              </Link>
            );
          })}
        </div>
      ) : null}

      <p className="font-sans text-sm text-mute">
        Showing <strong className="text-ink">{posts.length}</strong> of{' '}
        <strong className="text-ink">{totalCount}</strong> open{' '}
        {totalCount === 1 ? 'request' : 'requests'}
      </p>

      {posts.length === 0 ? (
        <Card surface="paper" radius="panel" className="p-10 text-center sm:p-14">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            No open wanted posts yet
          </h2>
          <p className="mx-auto mt-2 max-w-[440px] font-sans text-sm text-mute">
            Need a lab kit, book, or tool for your semester? Post what you are looking for and get
            notified when a campus match is listed.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={buildWantedPostHrefFromQuery(initialQuery)}
              className={getButtonClasses({ variant: 'primary', size: 'md' })}
            >
              Post a request
            </Link>
            {initialQuery || initialCategory ? (
              <Link href="/wanted" className={getButtonClasses({ variant: 'outline', size: 'md' })}>
                Clear filters
              </Link>
            ) : null}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => {
            const badge = formatWantedStatusBadge(post.status);
            return (
              <Card
                key={post.id}
                surface="paper"
                radius="card"
                interactive
                className="flex h-full flex-col justify-between p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Tag variant="outline">{post.categoryName}</Tag>
                    <Tag variant={badge.variant}>{badge.label}</Tag>
                  </div>

                  <Link
                    href={`/wanted/${post.id}`}
                    className="mt-4 block font-display text-2xl font-extrabold leading-tight tracking-[-0.03em] text-ink hover:underline"
                  >
                    {post.title}
                  </Link>

                  {post.description ? (
                    <p className="mt-2 line-clamp-2 font-sans text-sm leading-relaxed text-mute">
                      {post.description}
                    </p>
                  ) : null}
                </div>

                <div className="mt-6 flex flex-col gap-4 border-t border-sand/70 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-xs text-mute">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {post.neededBy ? `Needed by ${post.neededBy}` : 'Flexible date'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                      <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      {post.offerCount} {post.offerCount === 1 ? 'offer' : 'offers'}
                    </span>
                  </div>

                  <Link
                    href={`/wanted/${post.id}`}
                    className={getButtonClasses({
                      variant: 'primary',
                      size: 'sm',
                      className: 'w-full',
                    })}
                  >
                    <span>Offer</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {totalPages > 1 ? (
        <nav
          aria-label="Wanted board pagination"
          className="flex items-center justify-between border-t border-sand pt-6"
        >
          <p className="font-sans text-sm text-mute">
            Page <strong className="text-ink">{page}</strong> of{' '}
            <strong className="text-ink">{totalPages}</strong>
          </p>
          <div className="flex gap-2">
            <Link
              href={buildUrl({ page: Math.max(1, page - 1) })}
              aria-disabled={page <= 1}
              className={getButtonClasses({
                variant: 'outline',
                size: 'sm',
                className: page <= 1 ? 'pointer-events-none opacity-50' : undefined,
              })}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </Link>
            <Link
              href={buildUrl({ page: Math.min(totalPages, page + 1) })}
              aria-disabled={page >= totalPages}
              className={getButtonClasses({
                variant: 'outline',
                size: 'sm',
                className: page >= totalPages ? 'pointer-events-none opacity-50' : undefined,
              })}
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
