import type { ReactNode } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import type { CurrentUserSummary } from '@/lib/actions/auth';
import type { NotificationRecord } from '@/lib/queries/notifications';
import { AppChromeClient } from './AppChromeClient';

export interface AppChromeProps {
  user: CurrentUserSummary | null;
  notifications?: {
    items: readonly NotificationRecord[];
    unreadCount: number;
  };
  children: ReactNode;
}

export function AppChrome({ user, notifications, children }: AppChromeProps) {
  return (
    <AppChromeClient
      navbar={<Navbar user={user} notifications={notifications} />}
      footer={<Footer />}
    >
      {children}
    </AppChromeClient>
  );
}
