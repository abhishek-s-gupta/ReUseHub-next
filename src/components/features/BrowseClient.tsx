'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Button, Card, getButtonClasses, ItemCardSkeleton, Select, Tag } from '@/components/ui';
import { BrowseItemCard } from '@/components/features/BrowseItemCard';
import { ItemIllustration } from '@/components/features/ItemIllustrations';
import { siteConfig } from '@/config/site';
import type { LookupOption } from '@/lib/actions/items';
import type { BrowseQueryResult } from '@/lib/queries/browse';
import {
  BROWSE_PAGE_SIZE,
  buildBrowseUrl,
  countActiveBrowseFilters,
  type BrowseParams,
  type BrowseSort,
} from '@/lib/validators/browse';
import { ITEM_CONDITION_OPTIONS } from '@/lib/validators/items';
import { buildWantedPostHrefFromQuery } from '@/lib/validators/wanted';
import type { ItemCondition } from '@/lib/supabase/database.types';
import { cn } from '@/lib/utils';

export interface BrowseClientProps {
  params: BrowseParams;
  result: BrowseQueryResult;
  categories: readonly LookupOption[];
  departments: readonly LookupOption[];
  lookupError?: string;
  isSignedIn: boolean;
}

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
] as const;

export function BrowseClient({
  params,
  result,
  categories,
  departments,
  lookupError,
  isSignedIn,
}: BrowseClientProps) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [isPending, startTransition] = useTransition();

  const [searchInput, setSearchInput] = useState(params.q);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Draft state for mobile bottom-sheet drawer (committed only when user clicks Apply)
  const [draftCategory, setDraftCategory] = useState(params.category);
  const [draftDepartment, setDraftDepartment] = useState(params.department);
  const [draftCondition, setDraftCondition] = useState<'' | ItemCondition>(params.condition);
  const [draftSort, setDraftSort] = useState<BrowseSort>(params.sort);

  // Sync local inputs when user hits browser Back/Forward
  useEffect(() => {
    setSearchInput(params.q);
  }, [params.q]);

  useEffect(() => {
    if (sheetOpen) {
      setDraftCategory(params.category);
      setDraftDepartment(params.department);
      setDraftCondition(params.condition);
      setDraftSort(params.sort);
    }
  }, [sheetOpen, params.category, params.department, params.condition, params.sort]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  const navigateWithParams = (patch: Partial<BrowseParams>) => {
    const nextUrl = buildBrowseUrl({
      ...params,
      ...patch,
    });
    startTransition(() => {
      router.push(nextUrl, { scroll: false });
    });
  };

  // Debounced URL search sync (300ms)
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === params.q) return;

    const timer = setTimeout(() => {
      startTransition(() => {
        router.push(
          buildBrowseUrl({
            ...params,
            q: trimmed,
            page: 1,
          }),
          { scroll: false },
        );
      });
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const clearAllFilters = () => {
    setSearchInput('');
    setSheetOpen(false);
    startTransition(() => {
      router.push('/browse', { scroll: false });
    });
  };

  const applyMobileFilters = () => {
    setSheetOpen(false);
    navigateWithParams({
      category: draftCategory,
      department: draftDepartment,
      condition: draftCondition,
      sort: draftSort,
      page: 1,
    });
  };

  const activeFilterCount = countActiveBrowseFilters(params);
  const startIndex = result.totalCount === 0 ? 0 : (params.page - 1) * BROWSE_PAGE_SIZE + 1;
  const endIndex = Math.min(result.totalCount, params.page * BROWSE_PAGE_SIZE);

  const pageNumbers = Array.from({ length: result.totalPages }, (_, i) => i + 1).slice(
    Math.max(0, params.page - 3),
    Math.max(5, params.page + 2),
  );

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-10">
      {/* Top Header + Search Bar matching PDF page 5 */}
      <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h1 className="font-display text-[clamp(52px,7.5vw,96px)] font-extrabold leading-[0.88] tracking-[-0.045em] text-ink">
            Find it.
            <br />
            <span className="text-persimmon">Borrow it.</span>
          </h1>
        </div>

        <div className="lg:col-span-6">
          <label
            htmlFor="browse-search-input"
            className="mb-2 block font-sans text-label font-semibold uppercase text-mute"
          >
            {result.state === 'ok' && result.totalCount > 0
              ? `Search ${result.totalCount} campus items`
              : 'Search campus items'}
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute"
            />
            <input
              id="browse-search-input"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Arduino, textbook, drawing kit..."
              className="min-h-[50px] w-full rounded-pill border border-sand bg-paper pl-11 pr-11 font-sans text-base text-ink shadow-sm transition-colors placeholder:text-mute focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/15"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  navigateWithParams({ q: '', page: 1 });
                }}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-mute transition-colors hover:bg-bone hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Category Chips Row + Mobile Filters Trigger */}
      <div className="mt-7 flex items-center gap-2.5 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => navigateWithParams({ category: '', page: 1 })}
          aria-pressed={!params.category}
          className={cn(
            'inline-flex min-h-[44px] shrink-0 items-center rounded-pill border px-5 font-sans text-sm font-semibold transition-colors',
            !params.category
              ? 'border-ink bg-ink text-paper'
              : 'border-sand bg-paper text-ink hover:border-ink/60',
          )}
        >
          All
        </button>

        {categories.map((cat) => {
          const active = params.category === cat.value;
          return (
            <button
              key={cat.value}
              type="button"
              onClick={() => navigateWithParams({ category: active ? '' : cat.value, page: 1 })}
              aria-pressed={active}
              className={cn(
                'inline-flex min-h-[44px] shrink-0 items-center rounded-pill border px-5 font-sans text-sm font-semibold transition-colors',
                active
                  ? 'border-ink bg-ink text-paper'
                  : 'border-sand bg-paper text-ink hover:border-ink/60',
              )}
            >
              {cat.label}
            </button>
          );
        })}

        {/* Mobile bottom-sheet drawer trigger */}
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="ml-auto inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-pill border border-ink bg-paper px-4 font-sans text-sm font-semibold text-ink lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Filters</span>
          {activeFilterCount > 0 ? <Tag variant="butter">{activeFilterCount}</Tag> : null}
        </button>
      </div>

      {/* Notices */}
      {result.state === 'unconfigured' ? (
        <div
          role="status"
          className="mt-6 flex items-start gap-2.5 rounded-input border border-butter bg-butter/40 p-4 font-sans text-sm text-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Supabase credentials are not configured yet. Connect{' '}
            <code className="rounded bg-paper px-1 py-0.5 text-xs">.env.local</code> and run{' '}
            <code className="rounded bg-paper px-1 py-0.5 text-xs">supabase db reset</code> to
            browse live campus listings, categories, and departments.
          </p>
        </div>
      ) : null}

      {lookupError ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-input border border-ink/20 bg-persimmon/20 p-4 font-sans text-sm text-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{lookupError}</p>
        </div>
      ) : null}

      {/* Main 2-column layout: Desktop Sidebar + Results Grid */}
      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Desktop Filter Sidebar Card matching PDF page 5 */}
        <aside className="hidden lg:sticky lg:top-[96px] lg:col-span-3 lg:block">
          <Card surface="paper" radius="card" className="flex flex-col gap-6 p-6">
            {/* Category Checkboxes */}
            <div>
              <p className="font-sans text-label font-semibold uppercase text-mute">Category</p>
              {categories.length > 0 ? (
                <ul className="mt-3 flex flex-col gap-2">
                  {categories.map((cat) => {
                    const checked = params.category === cat.value;
                    return (
                      <li key={cat.value}>
                        <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 font-sans text-sm text-ink">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              navigateWithParams({ category: checked ? '' : cat.value, page: 1 })
                            }
                            className="h-4 w-4 rounded border-sand accent-persimmon"
                          />
                          <span className={cn(checked && 'font-semibold')}>{cat.label}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-2 font-sans text-xs text-mute">
                  Categories load from Supabase once connected.
                </p>
              )}
            </div>

            {/* Department Select */}
            <Select
              label="Department"
              value={params.department}
              disabled={departments.length === 0}
              options={[{ value: '', label: 'All' }, ...departments]}
              onChange={(e) => navigateWithParams({ department: e.target.value, page: 1 })}
            />

            {/* Condition Chips */}
            <div>
              <p className="font-sans text-label font-semibold uppercase text-mute">Condition</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={!params.condition}
                  onClick={() => navigateWithParams({ condition: '', page: 1 })}
                  className={cn(
                    'inline-flex min-h-[38px] items-center rounded-pill border px-4 font-sans text-xs font-semibold transition-colors',
                    !params.condition
                      ? 'border-ink bg-ink text-paper'
                      : 'border-sand bg-paper text-ink hover:border-ink/60',
                  )}
                >
                  Any
                </button>
                {ITEM_CONDITION_OPTIONS.map((opt) => {
                  const active = params.condition === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        navigateWithParams({ condition: active ? '' : opt.value, page: 1 })
                      }
                      className={cn(
                        'inline-flex min-h-[38px] items-center rounded-pill border px-4 font-sans text-xs font-semibold transition-colors',
                        active
                          ? 'border-ink bg-ink text-paper'
                          : 'border-sand bg-paper text-ink hover:border-ink/60',
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeFilterCount > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearAllFilters}
                className="w-full"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear filters</span>
              </Button>
            ) : null}
          </Card>
        </aside>

        {/* Right Results Column */}
        <div className="lg:col-span-9">
          {/* Toolbar: Count + Sort */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-sans text-sm font-medium text-mute">
                {result.state === 'ok'
                  ? result.totalCount === 0
                    ? '0 items found'
                    : `Showing ${startIndex}–${endIndex} of ${result.totalCount} items`
                  : result.state === 'unconfigured'
                    ? 'Database not connected yet'
                    : 'Unable to load items'}
              </p>
              {result.usedFallbackSearch ? <Tag variant="sand">Showing closest matches</Tag> : null}
              {activeFilterCount > 0 ? (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1 border-b border-persimmon pb-0.5 font-sans text-xs font-semibold text-ink lg:hidden"
                >
                  Clear filters ({activeFilterCount})
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-2.5">
              <label
                htmlFor="browse-sort-select"
                className="font-sans text-sm font-medium text-mute"
              >
                Sort:
              </label>
              <div className="w-[140px]">
                <Select
                  id="browse-sort-select"
                  value={params.sort}
                  options={SORT_OPTIONS}
                  onChange={(e) =>
                    navigateWithParams({
                      sort: e.target.value === 'oldest' ? 'oldest' : 'newest',
                      page: 1,
                    })
                  }
                />
              </div>
            </div>
          </div>

          {/* Pending skeleton state */}
          {isPending ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ItemCardSkeleton key={idx} />
              ))}
            </div>
          ) : result.state === 'error' ? (
            /* Error State with Retry */
            <Card
              surface="paper"
              radius="panel"
              className="flex flex-col items-center p-10 text-center sm:p-14"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-persimmon text-ink">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-5 font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
                Could not load items
              </h2>
              <p className="mt-2 max-w-[400px] font-sans text-sm text-mute">
                {result.errorMessage ?? 'Something went wrong while fetching campus listings.'}
              </p>
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => startTransition(() => router.refresh())}
                className="mt-6"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </Card>
          ) : result.items.length === 0 ? (
            /* Empty State with Clear Filters / Sign-in guidance */
            <Card
              surface="paper"
              radius="panel"
              className="flex flex-col items-center p-10 text-center sm:p-14"
            >
              <div className="h-24 w-36 overflow-hidden rounded-[16px] shadow-soft">
                <ItemIllustration kind="drawing-kit" compact />
              </div>
              <h2 className="mt-6 font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
                {result.state === 'unconfigured'
                  ? 'No live items yet'
                  : activeFilterCount > 0
                    ? 'No results'
                    : !isSignedIn
                      ? 'No campus items listed yet'
                      : 'No items listed yet'}
              </h2>
              <p className="mt-2 max-w-[440px] font-sans text-sm leading-relaxed text-mute">
                {result.state === 'unconfigured'
                  ? 'Once Supabase is connected in .env.local and seeded, every non-archived campus item will appear here with full-text search and filters.'
                  : !isSignedIn && activeFilterCount === 0
                    ? `${siteConfig.name} is campus-only. Sign in with your college email to explore available lab kits, books, and tools.`
                    : 'Try broadening your search, removing a filter, or switching to another department.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {activeFilterCount > 0 ? (
                  <Button type="button" variant="primary" size="md" onClick={clearAllFilters}>
                    Clear filters
                  </Button>
                ) : !isSignedIn && result.state === 'ok' ? (
                  <Link
                    href="/sign-in?next=%2Fbrowse"
                    className={getButtonClasses({ variant: 'primary', size: 'md' })}
                  >
                    Sign in
                  </Link>
                ) : (
                  <Link
                    href="/list"
                    className={getButtonClasses({ variant: 'primary', size: 'md' })}
                  >
                    List an item
                  </Link>
                )}
                <Link
                  href={buildWantedPostHrefFromQuery(params.q)}
                  className={getButtonClasses({ variant: 'outline', size: 'md' })}
                >
                  Looking for something? Post a request
                </Link>
              </div>
            </Card>
          ) : (
            /* Item Results Grid */
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {result.items.map((item) => (
                  <BrowseItemCard key={item.id} item={item} />
                ))}
              </div>

              {/* Pagination */}
              {result.totalPages > 1 ? (
                <nav
                  aria-label="Browse pagination"
                  className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-sand pt-6"
                >
                  <p className="font-sans text-sm text-mute">
                    Page <strong className="text-ink">{params.page}</strong> of{' '}
                    <strong className="text-ink">{result.totalPages}</strong> ({result.totalCount}{' '}
                    total)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={params.page <= 1}
                      onClick={() => navigateWithParams({ page: params.page - 1 })}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Previous</span>
                    </Button>

                    <div className="hidden items-center gap-1.5 sm:flex">
                      {pageNumbers.map((num) => (
                        <button
                          key={num}
                          type="button"
                          aria-current={num === params.page ? 'page' : undefined}
                          onClick={() => navigateWithParams({ page: num })}
                          className={cn(
                            'inline-flex h-11 w-11 items-center justify-center rounded-full font-sans text-sm font-semibold transition-colors',
                            num === params.page
                              ? 'bg-ink text-paper'
                              : 'border border-sand bg-paper text-ink hover:border-ink/60',
                          )}
                        >
                          {num}
                        </button>
                      ))}
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={params.page >= result.totalPages}
                      onClick={() => navigateWithParams({ page: params.page + 1 })}
                    >
                      <span>Next</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </nav>
              ) : null}
            </>
          )}
        </div>
      </div>

      {/* Mobile Bottom-Sheet Filter Drawer with Apply Button */}
      <AnimatePresence>
        {sheetOpen ? (
          <div
            className="fixed inset-0 z-[80] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Filter campus items"
          >
            <motion.button
              type="button"
              aria-label="Close filters"
              onClick={() => setSheetOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 h-full w-full bg-ink/50"
            />

            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { y: '100%' }}
              animate={prefersReduced ? { opacity: 1 } : { y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { y: '100%' }}
              transition={{ duration: prefersReduced ? 0.15 : 0.28, ease: [0.2, 0.7, 0.2, 1] }}
              className="absolute bottom-0 left-0 right-0 flex max-h-[85vh] flex-col rounded-t-[28px] border-t border-sand bg-paper shadow-hover"
            >
              <div className="shrink-0 px-5 pt-4">
                <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-sand" aria-hidden="true" />
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
                    Filters
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSheetOpen(false)}
                    aria-label="Close filter drawer"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sand bg-bone text-ink"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
                <Select
                  label="Category"
                  value={draftCategory}
                  disabled={categories.length === 0}
                  options={[{ value: '', label: 'All categories' }, ...categories]}
                  onChange={(e) => setDraftCategory(e.target.value)}
                />

                <Select
                  label="Department"
                  value={draftDepartment}
                  disabled={departments.length === 0}
                  options={[{ value: '', label: 'All departments' }, ...departments]}
                  onChange={(e) => setDraftDepartment(e.target.value)}
                />

                <div>
                  <p className="font-sans text-label font-semibold uppercase text-mute">
                    Condition
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={!draftCondition}
                      onClick={() => setDraftCondition('')}
                      className={cn(
                        'inline-flex min-h-[44px] items-center rounded-pill border px-4 font-sans text-sm font-semibold',
                        !draftCondition
                          ? 'border-ink bg-ink text-paper'
                          : 'border-sand bg-paper text-ink',
                      )}
                    >
                      Any
                    </button>
                    {ITEM_CONDITION_OPTIONS.map((opt) => {
                      const active = draftCondition === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setDraftCondition(active ? '' : opt.value)}
                          className={cn(
                            'inline-flex min-h-[44px] items-center rounded-pill border px-4 font-sans text-sm font-semibold',
                            active
                              ? 'border-ink bg-ink text-paper'
                              : 'border-sand bg-paper text-ink',
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Select
                  label="Sort"
                  value={draftSort}
                  options={SORT_OPTIONS}
                  onChange={(e) => setDraftSort(e.target.value === 'oldest' ? 'oldest' : 'newest')}
                />
              </div>

              <div className="shrink-0 border-t border-sand bg-paper px-5 pb-6 pt-3">
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={clearAllFilters}
                    className="flex-1"
                  >
                    Clear
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={applyMobileFilters}
                    className="flex-1"
                  >
                    Apply filters
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
