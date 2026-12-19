import type { ReactNode } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SiteStatusBanner } from '@/components/layout/SiteStatusBanner';
import { FeedbackWidget } from '@/components/features/FeedbackWidget';
import { WhatsAppCommunityButton } from '@/components/features/WhatsAppCommunityButton';
import type { CurrentUserSummary } from '@/lib/actions/auth';
import type { SiteNoticeData } from '@/lib/actions/launch';
import type { NotificationRecord } from '@/lib/queries/notifications';
import { AppChromeClient } from './AppChromeClient';

export interface AppChromeProps {
  user: CurrentUserSummary | null;
  notifications?: {
    items: readonly NotificationRecord[];
    unreadCount: number;
  };
  notice?: SiteNoticeData | null;
  children: ReactNode;
}

export function AppChrome({ user, notifications, notice = null, children }: AppChromeProps) {
  return (
    <AppChromeClient
      navbar={
        <>
          <SiteStatusBanner notice={notice} />
          <Navbar user={user} notifications={notifications} />
        </>
      }
      footer={
        <>
          <Footer />
          <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col items-end gap-2">
            <WhatsAppCommunityButton />
            <FeedbackWidget />
          </div>
        </>
      }
    >
      {children}
    </AppChromeClient>
  );
}
