import type { ReactNode } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import type { CurrentUserSummary } from '@/lib/actions/auth';
import { AppChromeClient } from './AppChromeClient';

export interface AppChromeProps {
  user: CurrentUserSummary | null;
  children: ReactNode;
}

export function AppChrome({ user, children }: AppChromeProps) {
  return (
    <AppChromeClient navbar={<Navbar user={user} />} footer={<Footer />}>
      {children}
    </AppChromeClient>
  );
}
