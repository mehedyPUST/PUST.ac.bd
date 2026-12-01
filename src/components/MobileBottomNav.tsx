'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Building2, Home, LayoutGrid } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

export const DASHBOARD_MOBILE_OVERVIEW_EVENT = 'pust:dashboard-mobile-overview';

interface BottomNavItem {
  id: 'home' | 'departments' | 'notices' | 'dashboard';
  label: string;
  href: string;
  icon: typeof Home;
  isActive: (pathname: string) => boolean;
}

const MOBILE_BOTTOM_NAV_ITEMS: BottomNavItem[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
    icon: Home,
    isActive: (pathname) => pathname === '/',
  },
  {
    id: 'departments',
    label: 'Depts',
    href: '/academics/departments',
    icon: Building2,
    isActive: (pathname) => pathname.startsWith('/academics'),
  },
  {
    id: 'notices',
    label: 'Notices',
    href: '/notices',
    icon: Bell,
    isActive: (pathname) => pathname.startsWith('/notices'),
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutGrid,
    isActive: (pathname) =>
      pathname.startsWith('/dashboard') || pathname.startsWith('/portal'),
  },
];

export function MobileBottomNav() {
  const pathname = usePathname() || '/';
  const shouldReduceMotion = useReducedMotion();

  function handleItemClick(item: BottomNavItem) {
    if (typeof window === 'undefined') return;
    if (
      item.id === 'dashboard' &&
      (pathname.startsWith('/dashboard') || pathname.startsWith('/portal'))
    ) {
      window.dispatchEvent(new CustomEvent(DASHBOARD_MOBILE_OVERVIEW_EVENT));
      return;
    }
    if (item.isActive(pathname)) {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  return (
    <nav
      aria-label="Mobile quick navigation"
      data-mobile-bottom-nav="true"
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 nav-frosted-glass border-t border-[var(--app-glass-border)] pb-[env(safe-area-inset-bottom)] print:hidden"
    >
      <div className="grid grid-cols-4 h-[52px] max-w-lg mx-auto px-1.5 items-center gap-0.5">
        {MOBILE_BOTTOM_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.isActive(pathname);
          const activeClasses =
            item.id === 'departments'
              ? 'text-[var(--app-chip-cerulean-fg)] bg-[var(--app-chip-cerulean-bg)]/65'
              : item.id === 'notices'
              ? 'text-[var(--app-chip-gold-fg)] bg-[var(--app-chip-gold-bg)]/70'
              : item.id === 'dashboard'
              ? 'text-[var(--app-chip-violet-fg)] bg-[var(--app-chip-violet-bg)]/65'
              : 'text-[var(--app-accent-text)] bg-[var(--app-accent-dim)]/65';
          const barColorClass =
            item.id === 'departments'
              ? 'bg-[var(--app-info)]'
              : item.id === 'notices'
              ? 'bg-[var(--app-highlight)]'
              : item.id === 'dashboard'
              ? 'bg-[var(--app-chip-violet-fg)]'
              : 'bg-[var(--app-accent)]';
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => handleItemClick(item)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[44px] w-full flex flex-col items-center justify-center gap-1 py-1 rounded-xl transition-colors active:scale-95 ${
                active
                  ? `${activeClasses} font-semibold`
                  : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)] font-medium'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={shouldReduceMotion ? undefined : 'mobile-bottom-nav-active-bar'}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 480, damping: 36, mass: 0.7 }
                  }
                  className={`absolute top-0 inset-x-4 h-[2.5px] rounded-b-full ${barColorClass}`}
                  aria-hidden="true"
                />
              )}
              <Icon
                className="relative z-10 w-[18px] h-[18px] shrink-0"
                strokeWidth={active ? 2.25 : 1.8}
              />
              <span className="text-[11px] leading-none whitespace-nowrap tracking-tight text-center">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
