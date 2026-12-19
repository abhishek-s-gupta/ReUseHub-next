import { Ban, Bell, CheckCircle2, Handshake, Inbox, Sparkles, XCircle } from 'lucide-react';
import type { NotificationPresentation } from '@/lib/utils/notifications';
import { cn } from '@/lib/utils';

const ACCENT_BG: Record<NotificationPresentation['accent'], string> = {
  butter: 'bg-butter text-ink',
  available: 'bg-sage-tint text-pine',
  persimmon: 'bg-persimmon text-ink',
  sand: 'bg-sand text-ink',
};

export interface NotificationIconProps {
  type: NotificationPresentation['type'];
  accent: NotificationPresentation['accent'];
  className?: string;
}

export function NotificationIcon({ type, accent, className }: NotificationIconProps) {
  const renderIcon = () => {
    switch (type) {
      case 'request_received':
        return <Inbox className="h-4 w-4" aria-hidden="true" />;
      case 'request_approved':
        return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />;
      case 'request_declined':
        return <XCircle className="h-4 w-4" aria-hidden="true" />;
      case 'request_cancelled':
        return <Ban className="h-4 w-4" aria-hidden="true" />;
      case 'handover_confirmation_needed':
        return <Handshake className="h-4 w-4" aria-hidden="true" />;
      case 'handover_completed':
        return <Sparkles className="h-4 w-4" aria-hidden="true" />;
      case 'match':
        return <Sparkles className="h-4 w-4" aria-hidden="true" />;
      default:
        return <Bell className="h-4 w-4" aria-hidden="true" />;
    }
  };

  return (
    <span
      className={cn(
        'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
        ACCENT_BG[accent],
        className,
      )}
    >
      {renderIcon()}
    </span>
  );
}
