'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { getButtonClasses } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: '/browse', label: 'Browse' },
  { href: '/list', label: 'List an item' },
  { href: '/impact', label: 'Impact' },
  { href: '/dashboard', label: 'My hub' },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const isActive = (href: string): boolean => {
    if (href === '/browse' && pathname.startsWith('/items/')) return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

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
          aria-label="ReUseHub home"
        >
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-persimmon" />
          <span>reusehub</span>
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
          <Link
            href="/sign-in"
            className={getButtonClasses({ variant: 'dark', size: 'sm', className: 'ml-1 px-6' })}
          >
            Sign in
          </Link>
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
            </ul>
            <div className="mt-4 border-t border-sand pt-4">
              <Link
                href="/sign-in"
                onClick={() => setMobileOpen(false)}
                className={getButtonClasses({ variant: 'dark', size: 'md', className: 'w-full' })}
              >
                Sign in
              </Link>
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
