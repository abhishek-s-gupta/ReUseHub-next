'use client';

import { useState, useTransition } from 'react';
import { Ban, Flag } from 'lucide-react';
import { Button, Textarea, useToast } from '@/components/ui';
import { blockUserAction, reportUserAction, unblockUserAction } from '@/lib/actions/safety';

export interface UserSafetyActionsProps {
  targetUserId: string;
  targetName: string;
  initiallyBlocked?: boolean;
}

export function UserSafetyActions({
  targetUserId,
  targetName,
  initiallyBlocked = false,
}: UserSafetyActionsProps) {
  const { toast } = useToast();
  const [blocked, setBlocked] = useState(initiallyBlocked);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleToggleBlock = () => {
    setError(null);
    startTransition(async () => {
      const res = blocked
        ? await unblockUserAction(targetUserId)
        : await blockUserAction(targetUserId);
      if (!res.ok) {
        setError(res.error ?? 'Action failed.');
        return;
      }
      setBlocked(!blocked);
      toast({
        title: blocked ? `Unblocked ${targetName}` : `Blocked ${targetName}`,
        description: blocked
          ? 'They can request your items again.'
          : 'They can no longer request your items.',
        variant: 'default',
      });
    });
  };

  const handleReportSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await reportUserAction({ targetUserId, reason: reason.trim() });
      if (!res.ok) {
        setError(res.error ?? 'Could not submit report.');
        return;
      }
      setReportOpen(false);
      setReason('');
      toast({ title: 'User report submitted', variant: 'success' });
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={handleToggleBlock}
        >
          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{blocked ? 'Unblock user' : 'Block user'}</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => setReportOpen((prev) => !prev)}
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Report user</span>
        </Button>
      </div>

      {reportOpen ? (
        <form
          onSubmit={handleReportSubmit}
          className="mt-1 flex flex-col gap-2 rounded-card border border-sand bg-paper p-3"
        >
          <Textarea
            label={`Reason for reporting ${targetName}`}
            placeholder="Describe harassment, no-shows, or safety concern..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            rows={2}
            disabled={isPending}
          />
          <Button type="submit" variant="dark" size="sm" disabled={isPending} className="w-fit">
            Submit report
          </Button>
        </form>
      ) : null}

      {error ? (
        <p role="alert" className="font-sans text-xs font-medium text-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
