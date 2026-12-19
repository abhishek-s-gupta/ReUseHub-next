'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Flag, Megaphone, Package, ScrollText, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

const ADMIN_TABS = [
  { href: '/admin', label: 'Overview', icon: BarChart3, exact: true },
  { href: '/admin/listings', label: 'Listings', icon: Package, exact: false },
  { href: '/admin/users', label: 'Users', icon: Users, exact: false },
  { href: '/admin/reports', label: 'Reports', icon: Flag, exact: false },
  { href: '/admin/audit', label: 'Audit log', icon: ScrollText, exact: false },
  { href: '/admin/launch', label: 'Analytics & banner', icon: Megaphone, exact: false },
] as const;

export function AdminNavTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin navigation"
      className="mt-6 flex flex-wrap gap-2 border-b border-sand pb-4"
    >
      {ADMIN_TABS.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-[44px] items-center gap-2 rounded-pill px-4 font-sans text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
              active
                ? 'bg-ink text-paper'
                : 'border border-sand bg-paper text-ink hover:bg-sand/50',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
