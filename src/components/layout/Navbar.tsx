'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Bookmark,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  UserCircle2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { getButtonClasses } from '@/components/ui/Button';
import { NotificationBell } from '@/components/features/NotificationBell';
import { siteConfig } from '@/config/site';
import { signOutAction, type CurrentUserSummary } from '@/lib/actions/auth';
import type { NotificationRecord } from '@/lib/queries/notifications';
import { hasGuestModeCookie } from '@/lib/utils/guest';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: '/browse', label: 'Browse' },
  { href: '/wanted', label: 'Wanted' },
  { href: '/list', label: 'List an item' },
  { href: '/impact', label: 'Impact' },
  { href: '/dashboard', label: 'My hub' },
];

export interface NavbarProps {
  user?: CurrentUserSummary | null;
  notifications?: {
    items: readonly NotificationRecord[];
    unreadCount: number;
  };
}

export function Navbar({ user = null, notifications }: NavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    setGuestMode(!user && hasGuestModeCookie());
  }, [user, pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen && !userMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setUserMenuOpen(false);
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (
        userMenuOpen &&
        userMenuRef.current &&
        event.target instanceof Node &&
        !userMenuRef.current.contains(event.target)
      ) {
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [mobileOpen, userMenuOpen]);

  const isActive = (href: string): boolean => {
    if (href === '/browse' && pathname.startsWith('/items/')) return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const firstName = user?.fullName.trim().split(/\s+/)[0] ?? 'Account';

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-colors duration-200',
        scrolled || mobileOpen
          ? 'border-b border-sand bg-bone shadow-sm'
          : 'border-b border-transparent bg-bone',
      )}
    >
      <div className="mx-auto flex h-[72px] w-full max-w-container items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-pill pr-2 font-display text-[22px] font-extrabold tracking-[-0.04em] text-ink"
          aria-label={`${siteConfig.name} home`}
        >
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-persimmon" />
          <span>{siteConfig.shortName}</span>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative inline-flex min-h-[44px] items-center font-sans text-sm font-medium text-ink transition-colors hover:text-ink/70',
                  active && 'font-semibold',
                )}
              >
                <span>{item.label}</span>
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2 left-0 right-0 h-[2px] rounded-full bg-persimmon"
                  />
                ) : null}
              </Link>
            );
          })}

          {user ? (
            <div className="ml-1 flex items-center gap-2">
              <NotificationBell
                userId={user.id}
                initialItems={notifications?.items ?? []}
                initialUnreadCount={notifications?.unreadCount ?? 0}
              />

              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Open account menu"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-pill bg-ink pl-1.5 pr-3.5 font-sans text-sm font-semibold text-paper transition-colors hover:bg-ink/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  {user.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-pine font-display text-xs font-bold text-paper">
                      {user.initials}
                    </span>
                  )}
                  <span className="max-w-[110px] truncate">{firstName}</span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 transition-transform duration-150',
                      userMenuOpen && 'rotate-180',
                    )}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence>
                  {userMenuOpen ? (
                    <motion.div
                      role="menu"
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
                      animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: [0.2, 0.7, 0.2, 1] }}
                      className="absolute right-0 mt-2 w-60 rounded-card border border-sand bg-paper p-2 shadow-hover"
                    >
                      <div className="border-b border-sand px-3 py-2.5">
                        <p className="truncate font-display text-sm font-bold text-ink">
                          {user.fullName}
                        </p>
                        <p className="truncate font-sans text-xs text-mute">{user.email}</p>
                      </div>
                      <div className="mt-1 flex flex-col gap-0.5">
                        <Link
                          href="/dashboard"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-input px-3 font-sans text-sm font-medium text-ink transition-colors hover:bg-bone"
                        >
                          <LayoutDashboard className="h-4 w-4 text-mute" aria-hidden="true" />
                          <span>My hub</span>
                        </Link>
                        <Link
                          href="/list"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-input px-3 font-sans text-sm font-medium text-ink transition-colors hover:bg-bone"
                        >
                          <PlusCircle className="h-4 w-4 text-mute" aria-hidden="true" />
                          <span>List an item</span>
                        </Link>
                        <Link
                          href="/saved"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-input px-3 font-sans text-sm font-medium text-ink transition-colors hover:bg-bone"
                        >
                          <Bookmark className="h-4 w-4 text-mute" aria-hidden="true" />
                          <span>Saved items</span>
                        </Link>
                        <Link
                          href="/notifications"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-input px-3 font-sans text-sm font-medium text-ink transition-colors hover:bg-bone"
                        >
                          <Bell className="h-4 w-4 text-mute" aria-hidden="true" />
                          <span>Notifications</span>
                        </Link>
                        <Link
                          href="/profile"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-input px-3 font-sans text-sm font-medium text-ink transition-colors hover:bg-bone"
                        >
                          <UserCircle2 className="h-4 w-4 text-mute" aria-hidden="true" />
                          <span>Profile</span>
                        </Link>
                        {user.role === 'admin' ? (
                          <Link
                            href="/admin"
                            role="menuitem"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex min-h-[44px] items-center gap-2.5 rounded-input px-3 font-sans text-sm font-semibold text-ink transition-colors hover:bg-butter/40"
                          >
                            <ShieldCheck className="h-4 w-4 text-ink" aria-hidden="true" />
                            <span>Admin console</span>
                          </Link>
                        ) : null}
                      </div>
                      <div className="mt-1 border-t border-sand pt-1">
                        <form action={signOutAction}>
                          <button
                            type="submit"
                            role="menuitem"
                            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-input px-3 text-left font-sans text-sm font-semibold text-ink transition-colors hover:bg-persimmon/20"
                          >
                            <LogOut className="h-4 w-4" aria-hidden="true" />
                            <span>Sign out</span>
                          </button>
                        </form>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          ) : (
            <div className="ml-1 flex items-center gap-2">
              {guestMode ? (
                <span className="inline-flex min-h-[32px] items-center rounded-pill border border-sand bg-paper px-3 font-sans text-xs font-semibold text-mute">
                  Guest
                </span>
              ) : null}
              <Link
                href="/sign-in"
                className={getButtonClasses({ variant: 'dark', size: 'sm', className: 'px-6' })}
              >
                Sign in
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-sand bg-paper text-ink transition-colors hover:bg-sand/50 md:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
            className="border-t border-sand bg-paper px-5 pb-6 pt-3 shadow-soft md:hidden"
          >
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex min-h-[48px] items-center justify-between rounded-input px-3 font-sans text-base font-medium text-ink transition-colors hover:bg-bone',
                        active && 'bg-bone font-semibold',
                      )}
                    >
                      <span>{item.label}</span>
                      {active ? (
                        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-persimmon" />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
              {user ? (
                <>
                  <li>
                    <Link
                      href="/saved"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex min-h-[48px] items-center justify-between rounded-input px-3 font-sans text-base font-medium text-ink transition-colors hover:bg-bone',
                        isActive('/saved') && 'bg-bone font-semibold',
                      )}
                    >
                      <span>Saved items</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/notifications"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex min-h-[48px] items-center justify-between rounded-input px-3 font-sans text-base font-medium text-ink transition-colors hover:bg-bone',
                        isActive('/notifications') && 'bg-bone font-semibold',
                      )}
                    >
                      <span>Notifications</span>
                      {notifications && notifications.unreadCount > 0 ? (
                        <span className="inline-flex min-h-[22px] min-w-[22px] items-center justify-center rounded-full bg-persimmon px-1.5 font-sans text-[11px] font-extrabold text-ink">
                          {notifications.unreadCount > 99 ? '99+' : notifications.unreadCount}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/profile"
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex min-h-[48px] items-center justify-between rounded-input px-3 font-sans text-base font-medium text-ink transition-colors hover:bg-bone',
                        isActive('/profile') && 'bg-bone font-semibold',
                      )}
                    >
                      <span>Profile</span>
                    </Link>
                  </li>
                  {user.role === 'admin' ? (
                    <li>
                      <Link
                        href="/admin"
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          'flex min-h-[48px] items-center justify-between rounded-input px-3 font-sans text-base font-semibold text-ink transition-colors hover:bg-butter/40',
                          isActive('/admin') && 'bg-butter/40',
                        )}
                      >
                        <span>Admin console</span>
                      </Link>
                    </li>
                  ) : null}
                </>
              ) : null}
            </ul>

            <div className="mt-4 border-t border-sand pt-4">
              {user ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3 px-2">
                    {user.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.avatarUrl}
                        alt={user.fullName}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-pine font-display text-sm font-bold text-paper">
                        {user.initials}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-ink">
                        {user.fullName}
                      </p>
                      <p className="truncate font-sans text-xs text-mute">{user.email}</p>
                    </div>
                  </div>
                  <form action={signOutAction}>
                    <button
                      type="submit"
                      className={getButtonClasses({
                        variant: 'outline',
                        size: 'md',
                        className: 'w-full',
                      })}
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </form>
                </div>
              ) : (
                <Link
                  href="/sign-in"
                  onClick={() => setMobileOpen(false)}
                  className={getButtonClasses({
                    variant: 'dark',
                    size: 'md',
                    className: 'w-full',
                  })}
                >
                  Sign in
                </Link>
              )}
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
