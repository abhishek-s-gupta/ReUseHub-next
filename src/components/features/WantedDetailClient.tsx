'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { Button, Card, getButtonClasses, Select, Tag, Textarea, useToast } from '@/components/ui';
import {
  acceptWantedOfferAction,
  closeWantedPostAction,
  createWantedOfferAction,
  declineWantedOfferAction,
  renewWantedPostAction,
  withdrawWantedOfferAction,
} from '@/lib/actions/wanted';
import type { WantedPostDetailRecord } from '@/lib/queries/wanted';
import { formatRelativeDate } from '@/lib/validators/requests';
import {
  formatOfferStatusBadge,
  formatWantedStatusBadge,
  MAX_WANTED_OFFER_MESSAGE_LENGTH,
} from '@/lib/validators/wanted';

export interface WantedDetailClientProps {
  post: WantedPostDetailRecord;
}

export function WantedDetailClient({ post }: WantedDetailClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [itemId, setItemId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmAcceptId, setConfirmAcceptId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const statusBadge = formatWantedStatusBadge(post.status);
  const signInHref = `/sign-in?next=${encodeURIComponent(`/wanted/${post.id}`)}`;
  const isOpenAndLive = post.status === 'open' && !post.isExpired;

  const handleOfferSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!post.isSignedIn) {
      router.push(signInHref);
      return;
    }

    if (!itemId && !message.trim()) {
      setError('Pick one of your available items or write a short message.');
      return;
    }

    startTransition(async () => {
      const res = await createWantedOfferAction({
        wantedId: post.id,
        itemId: itemId || undefined,
        message: message.trim() || undefined,
      });

      if (!res.ok) {
        if (res.code === 'UNAUTHORIZED') {
          router.push(signInHref);
          return;
        }
        setError(res.error ?? 'Could not submit offer.');
        return;
      }

      setItemId('');
      setMessage('');
      toast({
        title: 'Offer sent!',
        description: `${post.authorName} can review your offer now.`,
        variant: 'success',
      });
      router.refresh();
    });
  };

  const handleAccept = (offerId: string) => {
    setError(null);
    startTransition(async () => {
      const res = await acceptWantedOfferAction(offerId);
      if (!res.ok) {
        setError(res.error ?? 'Could not accept offer.');
        return;
      }
      setConfirmAcceptId(null);
      toast({
        title: 'Offer accepted!',
        description: res.itemId
          ? 'The item is now reserved for handover.'
          : 'Wanted post marked fulfilled.',
        variant: 'success',
      });
      router.refresh();
    });
  };

  const handleDecline = (offerId: string) => {
    setError(null);
    startTransition(async () => {
      const res = await declineWantedOfferAction(offerId, post.id);
      if (!res.ok) {
        setError(res.error ?? 'Could not decline offer.');
        return;
      }
      toast({ title: 'Offer declined', variant: 'default' });
      router.refresh();
    });
  };

  const handleWithdraw = (offerId: string) => {
    setError(null);
    startTransition(async () => {
      const res = await withdrawWantedOfferAction(offerId, post.id);
      if (!res.ok) {
        setError(res.error ?? 'Could not withdraw offer.');
        return;
      }
      toast({ title: 'Offer withdrawn', variant: 'default' });
      router.refresh();
    });
  };

  const handleClosePost = () => {
    setError(null);
    startTransition(async () => {
      const res = await closeWantedPostAction(post.id);
      if (!res.ok) {
        setError(res.error ?? 'Could not close post.');
        return;
      }
      toast({ title: 'Post closed', variant: 'default' });
      router.refresh();
    });
  };

  const handleRenewPost = () => {
    setError(null);
    startTransition(async () => {
      const res = await renewWantedPostAction(post.id);
      if (!res.ok) {
        setError(res.error ?? 'Could not renew post.');
        return;
      }
      toast({ title: 'Post renewed for 30 days!', variant: 'success' });
      router.refresh();
    });
  };

  return (
    <div className="mx-auto w-full max-w-[880px]">
      <Link
        href="/wanted"
        className="inline-flex min-h-[44px] items-center gap-2 font-sans text-sm font-medium text-mute transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to wanted board</span>
      </Link>

      <Card surface="paper" radius="panel" className="mt-4 p-7 sm:p-10">
        <div className="flex flex-wrap items-center gap-2">
          <Tag variant="outline">{post.categoryName}</Tag>
          <Tag variant={post.isExpired && post.status === 'open' ? 'sand' : statusBadge.variant}>
            {post.isExpired && post.status === 'open' ? 'Expired' : statusBadge.label}
          </Tag>
        </div>

        <h1 className="mt-4 font-display text-[clamp(32px,4.8vw,54px)] font-extrabold leading-[0.96] tracking-[-0.04em] text-ink">
          {post.title}
        </h1>

        {post.description ? (
          <p className="mt-4 font-sans text-base leading-relaxed text-mute">{post.description}</p>
        ) : null}

        <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-sand py-4 sm:grid-cols-3">
          <div>
            <dt className="font-sans text-label font-semibold uppercase text-mute">Posted by</dt>
            <dd className="mt-1 font-display text-base font-bold text-ink">{post.authorName}</dd>
          </div>
          <div>
            <dt className="font-sans text-label font-semibold uppercase text-mute">Needed by</dt>
            <dd className="mt-1 inline-flex items-center gap-1.5 font-display text-base font-bold text-ink">
              <Calendar className="h-4 w-4 text-mute" aria-hidden="true" />
              <span>{post.neededBy ?? 'Flexible'}</span>
            </dd>
          </div>
          <div>
            <dt className="font-sans text-label font-semibold uppercase text-mute">Expires</dt>
            <dd className="mt-1 font-sans text-sm text-ink">
              {new Date(post.expiresAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
            </dd>
          </div>
        </dl>

        {error ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-input border border-ink/20 bg-persimmon/20 p-3.5 font-sans text-sm text-ink"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        ) : null}

        {/* Author controls: Renew / Close */}
        {post.isAuthor ? (
          <div className="mt-6 flex flex-wrap gap-2">
            {post.status !== 'fulfilled' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={handleRenewPost}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Renew +30 days</span>
              </Button>
            ) : null}
            {post.status === 'open' ? (
              <Button
                type="button"
                variant="dark"
                size="sm"
                disabled={isPending}
                onClick={handleClosePost}
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Close post</span>
              </Button>
            ) : null}
          </div>
        ) : null}
      </Card>

      {/* Author View: Incoming Offers List */}
      {post.isAuthor ? (
        <Card surface="paper" radius="panel" className="mt-8 p-6 sm:p-8">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            Offers ({post.offers.length})
          </h2>

          {post.offers.length === 0 ? (
            <p className="mt-4 font-sans text-sm text-mute">
              No offers yet. When campus members respond or list a matching item, they will appear
              here.
            </p>
          ) : (
            <ul className="mt-5 divide-y divide-sand">
              {post.offers.map((offer) => {
                const badge = formatOfferStatusBadge(offer.status);
                const confirming = confirmAcceptId === offer.id;
                return (
                  <li key={offer.id} className="py-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-display text-base font-bold text-ink">
                            {offer.responderName}
                          </p>
                          <Tag variant={badge.variant}>{badge.label}</Tag>
                          <span className="font-sans text-xs text-mute">
                            {formatRelativeDate(offer.createdAt)}
                          </span>
                        </div>
                        {offer.itemId && offer.itemTitle ? (
                          <Link
                            href={`/items/${offer.itemId}`}
                            className="mt-2 inline-flex items-center gap-1.5 font-sans text-sm font-semibold text-ink underline-offset-2 hover:underline"
                          >
                            <span>Offered item: {offer.itemTitle}</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        ) : null}
                        {offer.message ? (
                          <p className="mt-1.5 font-sans text-sm text-mute">{offer.message}</p>
                        ) : null}
                      </div>

                      {offer.status === 'pending' && isOpenAndLive ? (
                        <div className="flex flex-wrap gap-2">
                          {confirming ? (
                            <>
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                disabled={isPending}
                                onClick={() => handleAccept(offer.id)}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Confirm accept</span>
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isPending}
                                onClick={() => setConfirmAcceptId(null)}
                              >
                                Cancel
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                disabled={isPending}
                                onClick={() => setConfirmAcceptId(offer.id)}
                              >
                                Accept
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isPending}
                                onClick={() => handleDecline(offer.id)}
                              >
                                Decline
                              </Button>
                            </>
                          )}
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      ) : (
        /* Responder View: Offer Form or Own Offer Status */
        <Card surface="paper" radius="panel" className="mt-8 p-6 sm:p-8">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            {post.myOffer ? 'Your offer' : 'Offer to help'}
          </h2>

          {post.myOffer ? (
            <div className="mt-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Tag variant={formatOfferStatusBadge(post.myOffer.status).variant}>
                  {formatOfferStatusBadge(post.myOffer.status).label}
                </Tag>
                <span className="font-sans text-xs text-mute">
                  Sent {formatRelativeDate(post.myOffer.createdAt)}
                </span>
              </div>
              {post.myOffer.itemTitle ? (
                <p className="font-sans text-sm font-semibold text-ink">
                  Item: {post.myOffer.itemTitle}
                </p>
              ) : null}
              {post.myOffer.message ? (
                <p className="font-sans text-sm text-mute">{post.myOffer.message}</p>
              ) : null}

              {post.myOffer.status === 'pending' ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => handleWithdraw(post.myOffer!.id)}
                  className="mt-2 w-fit"
                >
                  Withdraw offer
                </Button>
              ) : post.myOffer.status === 'accepted' && post.myOffer.itemId ? (
                <Link
                  href={`/items/${post.myOffer.itemId}`}
                  className={getButtonClasses({
                    variant: 'primary',
                    size: 'sm',
                    className: 'mt-2 w-fit',
                  })}
                >
                  Go to handover
                </Link>
              ) : null}
            </div>
          ) : !isOpenAndLive ? (
            <p className="mt-3 font-sans text-sm text-mute">
              This wanted post is no longer accepting offers.
            </p>
          ) : !post.isSignedIn ? (
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-sans text-sm text-mute">
                Sign in with your college email to offer an item or message {post.authorName}.
              </p>
              <Link
                href={signInHref}
                className={getButtonClasses({ variant: 'primary', size: 'md' })}
              >
                Sign in to offer
              </Link>
            </div>
          ) : (
            <form onSubmit={handleOfferSubmit} className="mt-5 flex flex-col gap-4">
              <Select
                label="Offer one of your available items (optional)"
                value={itemId}
                options={[{ value: '', label: 'None — message only' }, ...post.myAvailableItems]}
                onChange={(e) => setItemId(e.target.value)}
                disabled={isPending}
              />

              <Textarea
                label="Message"
                placeholder="Share condition, pickup availability, or details..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={MAX_WANTED_OFFER_MESSAGE_LENGTH}
                rows={3}
                disabled={isPending}
              />

              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isPending}
                className="w-fit"
              >
                {isPending ? 'Sending…' : 'Send offer'}
              </Button>
            </form>
          )}
        </Card>
      )}
    </div>
  );
}
