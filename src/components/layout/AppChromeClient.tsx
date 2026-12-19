'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

export interface AppChromeClientProps {
  navbar: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

const BARE_ROUTES = ['/sign-in', '/sign-up'] as const;

export function AppChromeClient({ navbar, footer, children }: AppChromeClientProps) {
  const pathname = usePathname();
  const isBareRoute = BARE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (isBareRoute) {
    return (
      <main id="main-content" className="flex-1">
        {children}
      </main>
    );
  }

  return (
    <>
      {navbar}
      <main id="main-content" className="flex-1">
        {children}
      </main>
      {footer}
    </>
  );
}
