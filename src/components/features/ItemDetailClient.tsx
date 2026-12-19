'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Inbox,
  Loader2,
  Pencil,
} from 'lucide-react';
import { Button, Card, getButtonClasses, Tag, Textarea, useToast } from '@/components/ui';
import { BrowseItemCard } from '@/components/features/BrowseItemCard';
import { HandoverTimeline } from '@/components/features/HandoverTimeline';
import { ItemGallery } from '@/components/features/ItemGallery';
import { PickupSafetyTip } from '@/components/features/PickupSafetyTip';
import { ReportListingButton } from '@/components/features/ReportListingButton';
import { RequestActionButtons } from '@/components/features/RequestActionButtons';
import { archiveItemAction } from '@/lib/actions/items';
import {
  cancelRequestAction,
  createRequestAction,
  toggleSavedItemAction,
} from '@/lib/actions/requests';
import type { ItemDetailRecord } from '@/lib/queries/item-detail';
import { mapBrowseStatusBadge } from '@/lib/validators/browse';
import { CONDITION_LABELS } from '@/lib/validators/items';
import {
  formatRelativeDate,
  MAX_REQUEST_MESSAGE_LENGTH,
  resolveItemActionState,
} from '@/lib/validators/requests';
import { cn } from '@/lib/utils';

export interface ItemDetailClientProps {
  item: ItemDetailRecord;
}

export function ItemDetailClient({ item }: ItemDetailClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [message, setMessage] = useState('');
  const [messageError, setMessageError] = useState<string | null>(null);
  const [saved, setSaved] = useState(item.isSaved);
  const [isSavingToggle, setIsSavingToggle] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const actionState = resolveItemActionState({
    isSignedIn: item.isSignedIn,
    isOwner: item.isOwner || item.isAdmin,
    itemStatus: item.status,
    userRequestStatus: item.userRequest?.status ?? null,
  });

  const badge = mapBrowseStatusBadge(item.status);
  const listedLabel = formatRelativeDate(item.createdAt);
  const signInReturnHref = `/sign-in?next=${encodeURIComponent(`/items/${item.id}`)}`;

  const handleRequestSubmit = () => {
    setActionError(null);
    setMessageError(null);

    if (!item.isSignedIn) {
      router.push(signInReturnHref);
      return;
    }

    if (message.trim().length > MAX_REQUEST_MESSAGE_LENGTH) {
      setMessageError(`Message must be ${MAX_REQUEST_MESSAGE_LENGTH} characters or fewer.`);
      return;
    }

    startTransition(async () => {
      const result = await createRequestAction({
        itemId: item.id,
        message: message.trim() || undefined,
      });

      if (!result.ok) {
        if (result.code === 'UNAUTHORIZED') {
          router.push(signInReturnHref);
          return;
        }
        setActionError(result.error ?? 'Could not send your request.');
        return;
      }

      setMessage('');
      toast({
        title: 'Request sent!',
        description: `${item.owner.fullName} has been notified.`,
        variant: 'success',
      });
      router.refresh();
    });
  };

  const handleCancelRequest = () => {
    if (!item.userRequest) return;
    setActionError(null);

    startTransition(async () => {
      const result = await cancelRequestAction({
        requestId: item.userRequest!.id,
        itemId: item.id,
      });

      if (!result.ok) {
        if (result.code === 'UNAUTHORIZED') {
          router.push(signInReturnHref);
          return;
        }
        setActionError(result.error ?? 'Could not cancel your request.');
        return;
      }

      toast({
        title: 'Request cancelled',
        description: 'You can keep browsing other campus items.',
        variant: 'default',
      });
      router.refresh();
    });
  };

  const handleToggleSaved = async () => {
    if (!item.isSignedIn) {
      router.push(signInReturnHref);
      return;
    }

    const previous = saved;
    // Optimistic UI toggle
    setSaved(!previous);
    setIsSavingToggle(true);
    setActionError(null);

    const result = await toggleSavedItemAction({ itemId: item.id });
    setIsSavingToggle(false);

    if (!result.ok) {
      // Roll back optimistic state on error
      setSaved(previous);
      if (result.code === 'UNAUTHORIZED') {
        router.push(signInReturnHref);
        return;
      }
      toast({
        title: 'Could not update saved items',
        description: result.error ?? 'Please try again.',
        variant: 'error',
      });
      return;
    }

    toast({
      title: result.saved ? 'Saved for later' : 'Removed from saved',
      variant: 'default',
      duration: 2500,
    });
  };

  const handleArchive = async () => {
    setIsArchiving(true);
    setActionError(null);
    const result = await archiveItemAction(item.id);
    setIsArchiving(false);

    if (!result.ok) {
      setActionError(result.error ?? 'Could not archive this listing.');
      setConfirmArchive(false);
      return;
    }

    toast({
      title: 'Listing archived',
      description: 'It is now hidden from browse results.',
      variant: 'default',
    });
    router.push('/dashboard');
    router.refresh();
  };

  // Dynamic timeline state matching PDF page 6 ("What happens next")
  const step1Done =
    actionState === 'requested' || actionState === 'approved' || actionState === 'handed_over';
  const step2Done =
    actionState === 'approved' || actionState === 'reserved' || actionState === 'handed_over';
  const step3Done = actionState === 'handed_over';

  const timelineSteps = [
    {
      title: 'Request sent',
      subtitle: step1Done ? 'Sent' : 'Today',
      active: !step1Done,
      done: step1Done,
    },
    {
      title: 'Owner approves',
      subtitle: step2Done ? 'Approved' : 'Pending',
      active: step1Done && !step2Done,
      done: step2Done,
    },
    {
      title: `Meet at ${item.pickupSpot}`,
      subtitle: step3Done ? 'Completed' : 'Pick a time',
      active: step2Done && !step3Done,
      done: step3Done,
    },
    {
      title: 'Reuse recorded',
      subtitle: step3Done ? 'Recorded ✓' : 'After handover',
      active: false,
      done: step3Done,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-container px-5 pb-24 pt-6 sm:px-8 sm:pt-8">
      {/* Breadcrumb back link */}
      <Link
        href="/browse"
        className="inline-flex min-h-[44px] items-center gap-2 font-sans text-sm font-medium text-mute transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to browse</span>
      </Link>

      {/* Main 2-column Detail Hero matching PDF page 6 */}
      <section className="mt-4 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: Photo Gallery */}
        <div className="lg:col-span-6">
          <ItemGallery title={item.title} categoryName={item.categoryName} images={item.images} />
        </div>

        {/* Right: Metadata, Owner, Request Form & Actions */}
        <div className="flex flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <Tag variant={item.status === 'archived' ? 'sand' : badge.variant}>
              {item.status === 'archived' ? 'Archived' : badge.label}
            </Tag>
            {item.categoryName ? <Tag variant="outline">{item.categoryName}</Tag> : null}
          </div>

          <h1 className="mt-4 font-display text-[clamp(38px,5.2vw,60px)] font-extrabold leading-[0.95] tracking-[-0.04em] text-ink">
            {item.title}
          </h1>

          {item.description ? (
            <p className="mt-4 font-sans text-base leading-relaxed text-mute sm:text-lg">
              {item.description}
            </p>
          ) : null}

          {/* 2x2 Details Grid separated by sand hairlines */}
          <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-sand py-5">
            <div>
              <dt className="font-sans text-label font-semibold uppercase text-mute">Condition</dt>
              <dd className="mt-1 font-display text-base font-bold text-ink">
                {CONDITION_LABELS[item.condition]}
              </dd>
            </div>
            <div>
              <dt className="font-sans text-label font-semibold uppercase text-mute">Department</dt>
              <dd className="mt-1 font-display text-base font-bold text-ink">
                {item.departmentName}
              </dd>
            </div>
            <div>
              <dt className="font-sans text-label font-semibold uppercase text-mute">
                Pickup spot
              </dt>
              <dd className="mt-1 font-display text-base font-bold text-ink">{item.pickupSpot}</dd>
            </div>
            <div>
              <dt className="font-sans text-label font-semibold uppercase text-mute">Listed</dt>
              <dd className="mt-1 font-display text-base font-bold text-ink">{listedLabel}</dd>
            </div>
          </dl>

          {/* Owner Row */}
          <div className="mt-5 flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pine font-display text-sm font-bold text-paper"
            >
              {item.owner.initials}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold text-ink">
                {item.owner.fullName}
                <span className="font-sans font-medium text-mute">
                  {' '}
                  · {item.owner.departmentName}
                </span>
              </p>
              <p className="font-sans text-xs text-mute">
                {item.owner.reusedCount}{' '}
                {item.owner.reusedCount === 1 ? 'item reused' : 'items reused'} so far
              </p>
            </div>
          </div>

          {/* Action Error Banner */}
          {actionError ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-input border border-ink/20 bg-persimmon/20 p-3.5 font-sans text-sm font-medium text-ink"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{actionError}</p>
            </div>
          ) : null}

          {/* Role & State-Aware Action Area */}
          <div className="mt-7 flex flex-col gap-4">
            {item.isSignedIn && actionState !== 'owner' && item.status !== 'archived' ? (
              <PickupSafetyTip />
            ) : null}
            {actionState === 'owner' ? (
              <div className="rounded-card border border-sand bg-paper p-5">
                <p className="font-sans text-label font-semibold uppercase text-mute">
                  Your listing
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Link
                    href={`/items/${item.id}/edit`}
                    className={getButtonClasses({ variant: 'primary', size: 'md' })}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    <span>Edit</span>
                  </Link>

                  <Link
                    href={`/dashboard?tab=requests&item=${encodeURIComponent(item.id)}`}
                    className={getButtonClasses({ variant: 'dark', size: 'md' })}
                  >
                    <Inbox className="h-4 w-4" aria-hidden="true" />
                    <span>
                      View requests
                      {item.pendingRequestCount > 0 ? ` (${item.pendingRequestCount})` : ''}
                    </span>
                  </Link>

                  {item.status !== 'handed_over' && item.status !== 'archived' ? (
                    confirmArchive ? (
                      <>
                        <Button
                          type="button"
                          variant="dark"
                          size="md"
                          disabled={isArchiving}
                          onClick={handleArchive}
                        >
                          {isArchiving ? (
                            <Loader2
                              className="h-4 w-4 animate-spin motion-reduce:animate-none"
                              aria-hidden="true"
                            />
                          ) : (
                            <Archive className="h-4 w-4" aria-hidden="true" />
                          )}
                          <span>Confirm archive</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="md"
                          disabled={isArchiving}
                          onClick={() => setConfirmArchive(false)}
                        >
                          Keep
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="md"
                        onClick={() => setConfirmArchive(true)}
                      >
                        <Archive className="h-4 w-4" aria-hidden="true" />
                        <span>Archive</span>
                      </Button>
                    )
                  ) : null}
                </div>

                {item.ownerRequests.length > 0 ? (
                  <ul className="mt-5 flex flex-col divide-y divide-sand border-t border-sand pt-4">
                    {item.ownerRequests.map((req) => (
                      <li key={req.id} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-display text-sm font-bold text-ink">
                              {req.requesterName}
                              <span className="ml-2 font-sans text-xs font-medium text-mute">
                                {formatRelativeDate(req.createdAt)}
                              </span>
                            </p>
                            {req.message ? (
                              <p className="mt-1 font-sans text-xs text-mute">
                                &ldquo;{req.message}&rdquo;
                              </p>
                            ) : null}
                          </div>
                          <RequestActionButtons
                            requestId={req.id}
                            itemId={item.id}
                            role="owner"
                            requestStatus={req.status}
                            ownerConfirmed={Boolean(req.ownerConfirmedAt)}
                            requesterConfirmed={Boolean(req.requesterConfirmedAt)}
                            onError={setActionError}
                          />
                        </div>
                        <HandoverTimeline
                          requestStatus={req.status}
                          ownerConfirmedAt={req.ownerConfirmedAt}
                          requesterConfirmedAt={req.requesterConfirmedAt}
                          completedAt={req.completedAt}
                          pickupSpot={item.pickupSpot}
                        />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : actionState === 'can_request' || actionState === 'guest' ? (
              <>
                <div>
                  <Textarea
                    label="Message to owner"
                    rows={3}
                    maxLength={MAX_REQUEST_MESSAGE_LENGTH}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (messageError) setMessageError(null);
                    }}
                    placeholder="When can you pick it up?"
                    error={messageError ?? undefined}
                    disabled={isPending}
                  />
                  <p className="mt-1 text-right font-sans text-xs text-mute">
                    {message.length} / {MAX_REQUEST_MESSAGE_LENGTH}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={isPending}
                    onClick={handleRequestSubmit}
                  >
                    {isPending ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                        <span>Sending…</span>
                      </>
                    ) : (
                      <>
                        <span>Request this item</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    disabled={isSavingToggle}
                    onClick={handleToggleSaved}
                    aria-pressed={saved}
                  >
                    <Bookmark
                      className={cn('h-4 w-4', saved && 'fill-current')}
                      aria-hidden="true"
                    />
                    <span>{saved ? 'Saved' : 'Save'}</span>
                  </Button>
                </div>
              </>
            ) : actionState === 'requested' ? (
              <div className="flex flex-col gap-3 rounded-card border border-sand bg-paper p-5">
                <p className="font-sans text-sm font-medium text-ink">
                  Your request is waiting for <strong>{item.owner.fullName}</strong> to review.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="button" variant="dark" size="md" disabled>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Requested</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    disabled={isPending}
                    onClick={handleCancelRequest}
                  >
                    {isPending ? 'Cancelling…' : 'Cancel request'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    disabled={isSavingToggle}
                    onClick={handleToggleSaved}
                    aria-pressed={saved}
                  >
                    <Bookmark
                      className={cn('h-4 w-4', saved && 'fill-current')}
                      aria-hidden="true"
                    />
                    <span>{saved ? 'Saved' : 'Save'}</span>
                  </Button>
                </div>
              </div>
            ) : actionState === 'approved' && item.userRequest ? (
              <div className="flex flex-col gap-4 rounded-card border border-sand bg-paper p-5">
                <div>
                  <p className="font-display text-lg font-bold text-ink">
                    Your request was approved!
                  </p>
                  <p className="mt-1 font-sans text-sm text-mute">
                    Meet at <strong className="text-ink">{item.pickupSpot}</strong> to pick it up,
                    then confirm handover below.
                  </p>
                </div>

                <HandoverTimeline
                  requestStatus={item.userRequest.status}
                  ownerConfirmedAt={item.userRequest.ownerConfirmedAt}
                  requesterConfirmedAt={item.userRequest.requesterConfirmedAt}
                  completedAt={item.userRequest.completedAt}
                  pickupSpot={item.pickupSpot}
                />

                <RequestActionButtons
                  requestId={item.userRequest.id}
                  itemId={item.id}
                  role="requester"
                  requestStatus={item.userRequest.status}
                  ownerConfirmed={Boolean(item.userRequest.ownerConfirmedAt)}
                  requesterConfirmed={Boolean(item.userRequest.requesterConfirmedAt)}
                  onError={setActionError}
                />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="dark" size="lg" disabled>
                  {actionState === 'handed_over'
                    ? 'Handed over'
                    : actionState === 'reserved'
                      ? 'Reserved'
                      : actionState === 'declined'
                        ? 'Request declined'
                        : 'Request cancelled'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isSavingToggle}
                  onClick={handleToggleSaved}
                  aria-pressed={saved}
                >
                  <Bookmark className={cn('h-4 w-4', saved && 'fill-current')} aria-hidden="true" />
                  <span>{saved ? 'Saved' : 'Save'}</span>
                </Button>
              </div>
            )}

            {!item.isOwner && !item.isAdmin && item.status !== 'archived' ? (
              <ReportListingButton
                itemId={item.id}
                itemTitle={item.title}
                isSignedIn={item.isSignedIn}
                returnHref={signInReturnHref}
              />
            ) : null}
          </div>
        </div>
      </section>

      {/* "What happens next" Card matching PDF page 6 */}
      <section className="mt-14">
        <Card surface="paper" radius="panel" className="p-7 sm:p-9">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-[28px]">
            What happens next
          </h2>

          <ol className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {timelineSteps.map((step) => (
              <li key={step.title} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-1.5 h-3 w-3 shrink-0 rounded-full',
                    step.done ? 'bg-pine' : step.active ? 'bg-persimmon' : 'bg-sand',
                  )}
                />
                <div>
                  <p className="font-display text-base font-bold text-ink">{step.title}</p>
                  <p className="mt-0.5 font-sans text-xs text-mute">{step.subtitle}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </section>

      {/* "More like this" Similar Items Section */}
      <section className="mt-14">
        <h2 className="font-display text-[clamp(26px,3.2vw,36px)] font-extrabold tracking-[-0.03em] text-ink">
          More like this
        </h2>

        {item.similarItems.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {item.similarItems.map((similar) => (
              <BrowseItemCard key={similar.id} item={similar} />
            ))}
          </div>
        ) : (
          <Card surface="paper" radius="card" className="mt-6 p-8 text-center">
            <p className="font-sans text-sm text-mute">
              No other items in <strong>{item.categoryName}</strong> right now.
            </p>
            <Link
              href="/browse"
              className={getButtonClasses({ variant: 'outline', size: 'sm', className: 'mt-4' })}
            >
              Browse all categories
            </Link>
          </Card>
        )}
      </section>
    </div>
  );
}
