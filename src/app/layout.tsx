import type { Metadata } from 'next';
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google';
import { MotionConfig } from 'framer-motion';
import { AppChrome } from '@/components/layout/AppChrome';
import { ToastProvider } from '@/components/ui/Toast';
import { getCurrentUserSummary } from '@/lib/actions/auth';
import { getActiveSiteNotice } from '@/lib/actions/launch';
import { getRecentNotificationsForBell } from '@/lib/queries/notifications';
import { siteConfig } from '@/config/site';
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

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    type: 'website',
    siteName: siteConfig.name,
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.shortDescription,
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
