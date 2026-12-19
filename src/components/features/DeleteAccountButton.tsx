'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Button, Card, Input, useToast } from '@/components/ui';
import { deleteMyAccountAction } from '@/lib/actions/launch';

export function DeleteAccountButton() {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteMyAccountAction(confirmation.trim());
      if (!res.ok) {
        setError(res.error ?? 'Could not delete account.');
        return;
      }
      toast({
        title: 'Account deleted',
        description: 'Your personal data was removed and past handovers were anonymised.',
        variant: 'default',
      });
      router.push('/');
      router.refresh();
    });
  };

  return (
    <Card surface="paper" radius="panel" className="border-persimmon/40 p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
        <div className="flex-1">
          <h2 className="font-display text-xl font-extrabold text-ink">Delete my account</h2>
          <p className="mt-1.5 font-sans text-sm leading-relaxed text-mute">
            Deletes your saved items, notifications, pending offers, and personal profile fields.
            Completed handovers remain in campus totals as <strong>Deleted member</strong>.
          </p>

          {!open ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => setOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete my account</span>
            </Button>
          ) : (
            <div className="mt-4 flex max-w-[420px] flex-col gap-3 rounded-card border border-sand bg-bone p-4">
              <Input
                label="Type DELETE to confirm"
                placeholder="DELETE"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                disabled={isPending}
              />
              {error ? (
                <p role="alert" className="font-sans text-xs font-medium text-ink">
                  {error}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="dark"
                  size="sm"
                  disabled={isPending || confirmation.trim() !== 'DELETE'}
                  onClick={handleDelete}
                >
                  {isPending ? 'Deleting…' : 'Confirm delete'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => {
                    setOpen(false);
                    setConfirmation('');
                    setError(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
