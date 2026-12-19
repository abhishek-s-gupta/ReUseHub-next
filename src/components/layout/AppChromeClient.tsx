'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { EDITORIAL_EASE } from '@/components/ui/Motion';

export interface AppChromeClientProps {
  navbar: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}

const BARE_ROUTES = ['/sign-in', '/sign-up'] as const;

export function AppChromeClient({ navbar, footer, children }: AppChromeClientProps) {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();
  const isBareRoute = BARE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  const transitioned = (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: prefersReduced ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReduced ? 0.15 : 0.25, ease: EDITORIAL_EASE }}
    >
      {children}
    </motion.div>
  );

  if (isBareRoute) {
    return (
      <main id="main-content" className="flex-1">
        {transitioned}
      </main>
    );
  }

  return (
    <>
      {navbar}
      <main id="main-content" className="flex-1">
        {transitioned}
      </main>
      {footer}
    </>
  );
}
