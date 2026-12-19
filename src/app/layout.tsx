import type { Metadata } from 'next';
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google';
import { MotionConfig } from 'framer-motion';
import { AppChrome } from '@/components/layout/AppChrome';
import { ToastProvider } from '@/components/ui/Toast';
import { getCurrentUserSummary } from '@/lib/actions/auth';
import { getActiveSiteNotice } from '@/lib/actions/launch';
import { getRecentNotificationsForBell } from '@/lib/queries/notifications';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'ReUseHub — Reuse everything on campus',
    template: '%s · ReUseHub',
  },
  description:
    'A campus-only platform where lab kits, books, tools and project materials move from the people who are done with them to the people who need them.',
  openGraph: {
    type: 'website',
    siteName: 'ReUseHub',
    title: 'ReUseHub — Reuse everything on campus',
    description:
      'A campus-only platform where lab kits, books, tools and project materials move from the people who are done with them to the people who need them.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ReUseHub — Reuse everything on campus',
    description:
      'Campus-only reuse for lab kits, books, tools and project materials with every handover recorded.',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, notice] = await Promise.all([getCurrentUserSummary(), getActiveSiteNotice()]);
  const notifications = user
    ? await getRecentNotificationsForBell()
    : { items: [], unreadCount: 0 };

  return (
    <html lang="en" className={`${bricolage.variable} ${dmSans.variable}`}>
      <body className="flex min-h-screen flex-col bg-bone font-sans text-ink antialiased">
        <MotionConfig reducedMotion="user">
          <ToastProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-pill focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-paper"
            >
              Skip to content
            </a>
            <AppChrome user={user} notifications={notifications} notice={notice}>
              {children}
            </AppChrome>
          </ToastProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
