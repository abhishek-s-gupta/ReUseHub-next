'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Input, Select, Tag, useToast } from '@/components/ui';
import { updateSiteNoticeAction, type SiteNoticeData } from '@/lib/actions/launch';
import { formatRelativeDate } from '@/lib/validators/requests';

export interface WeeklyEventRow {
  week_start: string;
  signups: number;
  items_listed: number;
  requests_made: number;
  handovers_completed: number;
}

export interface FeedbackEntryRow {
  id: string;
  message: string;
  contact_email: string | null;
  page_path: string | null;
  created_at: string;
}

export interface AdminLaunchClientProps {
  weeklyEvents: readonly WeeklyEventRow[];
  feedbackEntries: readonly FeedbackEntryRow[];
  initialNotice: SiteNoticeData;
}

export function AdminLaunchClient({
  weeklyEvents,
  feedbackEntries,
  initialNotice,
}: AdminLaunchClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [message, setMessage] = useState(initialNotice.message ?? '');
  const [tone, setTone] = useState<'butter' | 'persimmon' | 'pine'>(initialNotice.tone);
  const [isActive, setIsActive] = useState(initialNotice.isActive);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSaveNotice = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await updateSiteNoticeAction({ message, tone, isActive });
      if (!res.ok) {
        setError(res.error ?? 'Could not save notice.');
        return;
      }
      toast({
        title: isActive ? 'Site banner updated' : 'Site banner hidden',
        variant: 'success',
      });
      router.refresh();
    });
  };

  return (
    <div className="mt-8 flex flex-col gap-8">
      {/* 1. Site-wide Status Banner Controls */}
      <Card surface="paper" radius="panel" className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            Site-wide status banner
          </h2>
          <Tag variant={isActive ? 'butter' : 'sand'}>{isActive ? 'Visible' : 'Hidden'}</Tag>
        </div>
        <form onSubmit={handleSaveNotice} className="mt-5 flex flex-col gap-4">
          <Input
            label="Notice message"
            placeholder="e.g. Scheduled maintenance tonight from 11:00 PM to 11:30 PM."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={240}
            disabled={isPending}
          />
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-full max-w-[200px]">
              <Select
                label="Colour tone"
                value={tone}
                options={[
                  { value: 'butter', label: 'Butter (info)' },
                  { value: 'persimmon', label: 'Persimmon (urgent)' },
                  { value: 'pine', label: 'Pine (announcement)' },
                ]}
                onChange={(e) => setTone(e.target.value as 'butter' | 'persimmon' | 'pine')}
                disabled={isPending}
              />
            </div>
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 font-sans text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                disabled={isPending}
                className="h-4 w-4 accent-ink"
              />
              <span>Show banner site-wide</span>
            </label>
          </div>
          {error ? (
            <p role="alert" className="font-sans text-xs font-medium text-ink">
              {error}
            </p>
          ) : null}
          <Button type="submit" variant="primary" size="sm" disabled={isPending} className="w-fit">
            {isPending ? 'Saving…' : 'Save banner'}
          </Button>
        </form>
      </Card>

      {/* 2. Weekly Privacy-Friendly Event Totals */}
      <Card surface="paper" radius="panel" className="overflow-x-auto p-6 sm:p-8">
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
          Weekly event totals (anonymous)
        </h2>
        <p className="mt-1 font-sans text-sm text-mute">
          Counts only — zero user IDs, emails, or IP addresses are stored in <code>events</code>.
        </p>

        {weeklyEvents.length === 0 ? (
          <p className="mt-5 font-sans text-sm text-mute">No events recorded yet.</p>
        ) : (
          <table className="mt-5 w-full min-w-[520px] border-collapse text-left font-sans text-sm">
            <thead>
              <tr className="border-b border-sand text-label font-semibold uppercase text-mute">
                <th className="py-3 pr-4">Week starting</th>
                <th className="py-3 pr-4 text-right">Signups</th>
                <th className="py-3 pr-4 text-right">Items listed</th>
                <th className="py-3 pr-4 text-right">Requests made</th>
                <th className="py-3 text-right">Handovers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {weeklyEvents.map((row) => (
                <tr key={row.week_start}>
                  <td className="py-3 pr-4 font-semibold text-ink">{row.week_start}</td>
                  <td className="py-3 pr-4 text-right text-ink">{row.signups}</td>
                  <td className="py-3 pr-4 text-right text-ink">{row.items_listed}</td>
                  <td className="py-3 pr-4 text-right text-ink">{row.requests_made}</td>
                  <td className="py-3 text-right font-bold text-pine">{row.handovers_completed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* 3. In-app Feedback Inbox */}
      <Card surface="paper" radius="panel" className="p-6 sm:p-8">
        <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
          User feedback ({feedbackEntries.length})
        </h2>
        {feedbackEntries.length === 0 ? (
          <p className="mt-4 font-sans text-sm text-mute">No feedback submitted yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-sand">
            {feedbackEntries.map((item) => (
              <li key={item.id} className="py-4">
                <p className="font-sans text-sm text-ink">{item.message}</p>
                <p className="mt-1 font-sans text-xs text-mute">
                  {formatRelativeDate(item.created_at)}
                  {item.page_path ? ` · ${item.page_path}` : ''}
                  {item.contact_email ? ` · ${item.contact_email}` : ''}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
