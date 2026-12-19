'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Archive, Check, Loader2, LogOut, Pencil, PlusCircle } from 'lucide-react';
import {
  Button,
  Card,
  CountUp,
  getButtonClasses,
  Input,
  Select,
  Tag,
  useToast,
} from '@/components/ui';
import { BrowseItemCard } from '@/components/features/BrowseItemCard';
import { HandoverTimeline } from '@/components/features/HandoverTimeline';
import { ItemIllustration } from '@/components/features/ItemIllustrations';
import { RequestActionButtons } from '@/components/features/RequestActionButtons';
import { ReuseBarChart } from '@/components/features/ReuseBarChart';
import { signOutAction } from '@/lib/actions/auth';
import { archiveItemAction } from '@/lib/actions/items';
import { updateProfileAction } from '@/lib/actions/profile';
import type { DashboardDataResult, DashboardListingSummary } from '@/lib/queries/dashboard';
import { mapBrowseStatusBadge } from '@/lib/validators/browse';
import { CONDITION_LABELS, getCategoryIllustration } from '@/lib/validators/items';
import { formatRelativeDate } from '@/lib/validators/requests';
import { getGreeting } from '@/lib/utils/charts';
import { cn } from '@/lib/utils';

type SidebarSection = 'overview' | 'listings' | 'requests' | 'log' | 'settings';
type RequestTab = 'incoming' | 'outgoing' | 'saved';

export interface DashboardClientProps {
  data: DashboardDataResult;
  initialSection?: SidebarSection;
  initialTab?: RequestTab;
}

function DashboardListingCard({ listing }: { listing: DashboardListingSummary }) {
  const router = useRouter();
  const { toast } = useToast();
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [isPending, startTransition] = useTransition();

  const badge = mapBrowseStatusBadge(listing.status);
  const illustrationKind = getCategoryIllustration(listing.categoryName);

  const handleArchive = () => {
    startTransition(async () => {
      const res = await archiveItemAction(listing.id);
      setConfirmArchive(false);
      if (!res.ok) {
        toast({ title: 'Could not archive', description: res.error, variant: 'error' });
        return;
      }
      toast({ title: 'Listing archived', variant: 'default' });
      router.refresh();
    });
  };

  return (
    <Card surface="paper" radius="card" className="flex h-full flex-col p-3 pb-4">
      <Link
        href={`/items/${listing.id}`}
        className="block aspect-[16/10] overflow-hidden rounded-[18px] bg-bone"
      >
        {listing.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.coverUrl} alt={listing.title} className="h-full w-full object-cover" />
        ) : (
          <ItemIllustration kind={illustrationKind} />
        )}
      </Link>

      <div className="mt-3.5 flex flex-1 flex-col px-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-sans text-[11px] font-semibold uppercase tracking-[0.09em] text-mute">
            {listing.departmentName}
          </span>
          <Tag variant={listing.status === 'archived' ? 'sand' : badge.variant}>
            {listing.status === 'archived' ? 'Archived' : badge.label}
          </Tag>
        </div>

        <Link
          href={`/items/${listing.id}`}
          className="mt-2 font-display text-lg font-extrabold leading-tight tracking-[-0.03em] text-ink hover:underline"
        >
          {listing.title}
        </Link>
        <p className="mt-1 truncate font-sans text-xs text-mute">
          {CONDITION_LABELS[listing.condition]} · {listing.pickupSpot}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sand/70 pt-3">
          <Link
            href={`/items/${listing.id}/edit`}
            className={getButtonClasses({
              variant: 'outline',
              size: 'sm',
              className: 'px-3.5 text-xs',
            })}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit</span>
          </Link>

          {listing.status !== 'handed_over' && listing.status !== 'archived' ? (
            confirmArchive ? (
              <>
                <Button
                  type="button"
                  variant="dark"
                  size="sm"
                  disabled={isPending}
                  onClick={handleArchive}
                  className="px-3.5 text-xs"
                >
                  {isPending ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>Confirm</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => setConfirmArchive(false)}
                  className="px-3 text-xs"
                >
                  Keep
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmArchive(true)}
                className="px-3.5 text-xs"
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Archive</span>
              </Button>
            )
          ) : null}
        </div>
      </div>
    </Card>
  );
}

function requestStatusBadge(status: DashboardDataResult['incomingRequests'][number]['status']) {
  switch (status) {
    case 'approved':
      return { label: 'Approved', variant: 'butter' as const };
    case 'completed':
      return { label: 'Reused ✓', variant: 'available' as const };
    case 'declined':
      return { label: 'Declined', variant: 'sand' as const };
    case 'cancelled':
      return { label: 'Cancelled', variant: 'sand' as const };
    default:
      return { label: 'Pending', variant: 'butter' as const };
  }
}

export function DashboardClient({
  data,
  initialSection = 'overview',
  initialTab = 'incoming',
}: DashboardClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [section, setSection] = useState<SidebarSection>(initialSection);
  const [requestTab, setRequestTab] = useState<RequestTab>(initialTab);

  // Settings form state
  const [fullName, setFullName] = useState(data.userName ?? '');
  const [departmentId, setDepartmentId] = useState(data.userDepartmentId ?? '');
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [isSavingProfile, startSavingProfile] = useTransition();

  const greeting = getGreeting();

  const handleSaveProfile = (event: React.FormEvent) => {
    event.preventDefault();
    setSettingsError(null);
    startSavingProfile(async () => {
      const res = await updateProfileAction({ fullName, departmentId });
      if (!res.ok) {
        setSettingsError(res.fieldErrors?.fullName ?? res.error ?? 'Could not save profile.');
        return;
      }
      toast({ title: 'Profile updated', variant: 'success' });
      router.refresh();
    });
  };

  const sidebarItems: { key: SidebarSection; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'listings', label: 'My listings' },
    { key: 'requests', label: 'Requests' },
    { key: 'log', label: 'Reuse log' },
    { key: 'settings', label: 'Settings' },
  ];

  const renderRequestTabsCard = () => (
    <Card surface="paper" radius="panel" className="p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand pb-4">
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
          Requests to review
        </h2>
        <div role="tablist" aria-label="Request views" className="flex flex-wrap gap-2">
          {[
            {
              key: 'incoming' as const,
              label: `Incoming requests (${data.incomingRequests.length})`,
            },
            { key: 'outgoing' as const, label: `My requests (${data.outgoingRequests.length})` },
            { key: 'saved' as const, label: `Saved (${data.savedItems.length})` },
          ].map((tab) => {
            const active = requestTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRequestTab(tab.key)}
                className={cn(
                  'inline-flex min-h-[40px] items-center rounded-pill px-4 font-sans text-xs font-semibold transition-colors',
                  active
                    ? 'bg-ink text-paper'
                    : 'border border-sand bg-paper text-ink hover:border-ink/60',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {requestTab === 'incoming' ? (
        data.incomingRequests.length === 0 ? (
          <div className="mt-6 rounded-card border border-dashed border-sand bg-bone/50 p-8 text-center">
            <p className="font-sans text-sm text-mute">No incoming requests yet.</p>
            <Link
              href="/list"
              className={getButtonClasses({ variant: 'primary', size: 'sm', className: 'mt-4' })}
            >
              List an item
            </Link>
          </div>
        ) : (
          <ul className="mt-5 flex flex-col divide-y divide-sand">
            {data.incomingRequests.map((req) => {
              const badge = requestStatusBadge(req.status);
              return (
                <li key={req.requestId} className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-input shadow-sm">
                        <ItemIllustration
                          kind={getCategoryIllustration(req.categoryName)}
                          compact
                        />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/items/${req.itemId}`}
                            className="font-display text-lg font-bold tracking-[-0.02em] text-ink hover:underline"
                          >
                            {req.itemTitle}
                          </Link>
                          <Tag variant={badge.variant}>{badge.label}</Tag>
                        </div>
                        <p className="font-sans text-sm text-mute">
                          Requested by <strong className="text-ink">{req.otherPartyName}</strong> ·{' '}
                          {formatRelativeDate(req.createdAt)}
                        </p>
                        {req.message ? (
                          <p className="mt-1.5 rounded-input bg-bone px-3 py-2 font-sans text-xs text-ink">
                            &ldquo;{req.message}&rdquo;
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <RequestActionButtons
                      requestId={req.requestId}
                      itemId={req.itemId}
                      role="owner"
                      requestStatus={req.status}
                      ownerConfirmed={Boolean(req.ownerConfirmedAt)}
                      requesterConfirmed={Boolean(req.requesterConfirmedAt)}
                    />
                  </div>
                  <HandoverTimeline
                    requestStatus={req.status}
                    ownerConfirmedAt={req.ownerConfirmedAt}
                    requesterConfirmedAt={req.requesterConfirmedAt}
                    completedAt={req.completedAt}
                    pickupSpot={req.pickupSpot}
                  />
                </li>
              );
            })}
          </ul>
        )
      ) : requestTab === 'outgoing' ? (
        data.outgoingRequests.length === 0 ? (
          <div className="mt-6 rounded-card border border-dashed border-sand bg-bone/50 p-8 text-center">
            <p className="font-sans text-sm text-mute">You haven&apos;t requested any items yet.</p>
            <Link
              href="/browse"
              className={getButtonClasses({ variant: 'outline', size: 'sm', className: 'mt-4' })}
            >
              Browse items
            </Link>
          </div>
        ) : (
          <ul className="mt-5 flex flex-col divide-y divide-sand">
            {data.outgoingRequests.map((req) => {
              const badge = requestStatusBadge(req.status);
              return (
                <li key={req.requestId} className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-input shadow-sm">
                        <ItemIllustration
                          kind={getCategoryIllustration(req.categoryName)}
                          compact
                        />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/items/${req.itemId}`}
                            className="font-display text-lg font-bold tracking-[-0.02em] text-ink hover:underline"
                          >
                            {req.itemTitle}
                          </Link>
                          <Tag variant={badge.variant}>{badge.label}</Tag>
                        </div>
                        <p className="font-sans text-sm text-mute">
                          Owner: <strong className="text-ink">{req.otherPartyName}</strong> ·
                          Pickup: {req.pickupSpot}
                        </p>
                      </div>
                    </div>

                    <RequestActionButtons
                      requestId={req.requestId}
                      itemId={req.itemId}
                      role="requester"
                      requestStatus={req.status}
                      ownerConfirmed={Boolean(req.ownerConfirmedAt)}
                      requesterConfirmed={Boolean(req.requesterConfirmedAt)}
                    />
                  </div>
                  <HandoverTimeline
                    requestStatus={req.status}
                    ownerConfirmedAt={req.ownerConfirmedAt}
                    requesterConfirmedAt={req.requesterConfirmedAt}
                    completedAt={req.completedAt}
                    pickupSpot={req.pickupSpot}
                  />
                </li>
              );
            })}
          </ul>
        )
      ) : data.savedItems.length === 0 ? (
        <div className="mt-6 rounded-card border border-dashed border-sand bg-bone/50 p-8 text-center">
          <p className="font-sans text-sm text-mute">
            No saved items yet. Bookmark things you want to keep an eye on.
          </p>
          <Link
            href="/browse"
            className={getButtonClasses({ variant: 'outline', size: 'sm', className: 'mt-4' })}
          >
            Explore campus items
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.savedItems.map((item) => (
            <BrowseItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </Card>
  );

  const renderListingsGrid = () => (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
          Your listings
        </h2>
        <Link href="/list" className={getButtonClasses({ variant: 'primary', size: 'sm' })}>
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          <span>List an item</span>
        </Link>
      </div>

      {data.listings.length === 0 ? (
        <Card surface="paper" radius="panel" className="mt-5 p-10 text-center">
          <p className="font-sans text-sm text-mute">
            You haven&apos;t listed anything yet. Share a kit, book, or tool someone needs.
          </p>
          <Link
            href="/list"
            className={getButtonClasses({ variant: 'primary', size: 'md', className: 'mt-5' })}
          >
            List your first item
          </Link>
        </Card>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.listings.map((listing) => (
            <DashboardListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <section className="mx-auto w-full max-w-container px-5 pb-24 pt-8 sm:px-8 sm:pt-10">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left Sidebar matching PDF page 8 */}
        <aside className="lg:sticky lg:top-[96px] lg:col-span-3">
          <Card surface="paper" radius="card" className="p-3">
            <nav
              aria-label="Dashboard sections"
              className="flex flex-row gap-1 overflow-x-auto lg:flex-col"
            >
              {sidebarItems.map((item) => {
                const active = section === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setSection(item.key)}
                    className={cn(
                      'inline-flex min-h-[44px] shrink-0 items-center rounded-pill px-4 text-left font-sans text-sm font-semibold transition-colors lg:w-full lg:rounded-[16px]',
                      active ? 'bg-ink text-paper' : 'text-ink hover:bg-bone',
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </Card>
        </aside>

        {/* Main Content Area */}
        <div className="flex flex-col gap-8 lg:col-span-9">
          <div>
            <p className="font-sans text-label font-semibold uppercase text-mute">{greeting}</p>
            <h1 className="mt-1.5 font-display text-[clamp(36px,4.8vw,58px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
              Your reuse hub
            </h1>
          </div>

          {/* 3 KPI Cards matching PDF page 8 colors strictly */}
          {section === 'overview' ? (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <Card surface="pine" radius="card" className="p-6">
                  <p className="font-sans text-xs font-semibold text-paper/80">Active listings</p>
                  <p className="mt-3 font-display text-5xl font-extrabold leading-none tracking-[-0.04em] text-paper">
                    <CountUp value={data.stats.activeListings} />
                  </p>
                </Card>

                <Card surface="persimmon" radius="card" className="p-6">
                  <p className="font-sans text-xs font-semibold text-ink/85">Open requests</p>
                  <p className="mt-3 font-display text-5xl font-extrabold leading-none tracking-[-0.04em] text-ink">
                    <CountUp value={data.stats.openRequests} />
                  </p>
                </Card>

                <Card surface="butter" radius="card" className="p-6">
                  <p className="font-sans text-xs font-semibold text-ink/85">Items reused</p>
                  <p className="mt-3 font-display text-5xl font-extrabold leading-none tracking-[-0.04em] text-ink">
                    <CountUp value={data.stats.itemsReused} />
                  </p>
                </Card>
              </div>

              {/* Chart + This Semester Card */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                <div className="md:col-span-7">
                  <ReuseBarChart series={data.stats.monthlySeries} />
                </div>

                <Card
                  surface="pine"
                  radius="panel"
                  className="flex flex-col justify-between p-7 md:col-span-5"
                >
                  <h2 className="font-display text-xl font-extrabold tracking-[-0.02em] text-paper">
                    This semester
                  </h2>
                  <div className="mt-6">
                    <p className="font-display text-6xl font-extrabold leading-none tracking-[-0.05em] text-butter">
                      <CountUp value={data.stats.thisSemester} />
                    </p>
                    <p className="mt-3 font-sans text-sm leading-relaxed text-paper/80">
                      {data.stats.thisSemester === 1
                        ? 'item found a second home because of you.'
                        : 'items found a second home because of you.'}
                    </p>
                  </div>
                </Card>
              </div>

              {renderRequestTabsCard()}
              {renderListingsGrid()}
            </>
          ) : section === 'listings' ? (
            renderListingsGrid()
          ) : section === 'requests' ? (
            renderRequestTabsCard()
          ) : section === 'log' ? (
            <Card surface="paper" radius="panel" className="p-6 sm:p-8">
              <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
                Reuse log
              </h2>
              {data.reuseLog.length === 0 ? (
                <div className="mt-6 rounded-card border border-dashed border-sand bg-bone/50 p-8 text-center">
                  <p className="font-sans text-sm text-mute">
                    No completed handovers yet. Once both parties confirm, every handover lands
                    here.
                  </p>
                </div>
              ) : (
                <ul className="mt-5 divide-y divide-sand">
                  {data.reuseLog.map((entry) => (
                    <li
                      key={entry.requestId}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-input">
                          <ItemIllustration
                            kind={getCategoryIllustration(entry.categoryName)}
                            compact
                          />
                        </div>
                        <div>
                          <Link
                            href={`/items/${entry.itemId}`}
                            className="font-display text-base font-bold text-ink hover:underline"
                          >
                            {entry.itemTitle}
                          </Link>
                          <p className="font-sans text-xs text-mute">
                            With {entry.otherPartyName} · {entry.pickupSpot}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Tag variant="available">
                          <span>Reused</span>
                          <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                        </Tag>
                        <span className="font-sans text-xs text-mute">
                          {formatRelativeDate(entry.completedAt ?? entry.createdAt)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : (
            <Card surface="paper" radius="panel" className="p-6 sm:p-8">
              <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
                Account settings
              </h2>
              <p className="mt-1 font-sans text-sm text-mute">{data.userEmail}</p>

              <form onSubmit={handleSaveProfile} className="mt-6 flex max-w-[440px] flex-col gap-5">
                <Input
                  label="Full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  error={settingsError ?? undefined}
                  disabled={isSavingProfile}
                />
                <Select
                  label="Department"
                  value={departmentId}
                  options={[{ value: '', label: 'Select a department' }, ...data.departments]}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  disabled={isSavingProfile || data.departments.length === 0}
                />
                <div className="flex flex-wrap gap-3 pt-1">
                  <Button type="submit" variant="primary" size="md" disabled={isSavingProfile}>
                    {isSavingProfile ? 'Saving…' : 'Save changes'}
                  </Button>
                </div>
              </form>

              <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-sand pt-6">
                <Link href="/profile" className={getButtonClasses({ variant: 'dark', size: 'md' })}>
                  Manage avatar &amp; profile
                </Link>
                <form action={signOutAction}>
                  <Button type="submit" variant="outline" size="md">
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </Button>
                </form>
              </div>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}
