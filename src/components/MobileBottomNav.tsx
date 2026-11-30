'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Home, LayoutGrid } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

export const DASHBOARD_MOBILE_LAUNCHER_EVENT = 'pust:dashboard-mobile-launcher';

interface BottomNavItem {
  id: 'home' | 'notices' | 'dashboard';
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
    if (
      item.id === 'dashboard' &&
      (pathname.startsWith('/dashboard') || pathname.startsWith('/portal')) &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(new CustomEvent(DASHBOARD_MOBILE_LAUNCHER_EVENT));
    }
  }

  return (
    <nav
      aria-label="Mobile quick navigation"
      data-mobile-bottom-nav="true"
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 nav-frosted-glass border-t border-[var(--app-glass-border)] pb-[env(safe-area-inset-bottom)] print:hidden"
    >
      <div className="grid grid-cols-3 h-[56px] max-w-md mx-auto px-2">
        {MOBILE_BOTTOM_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.isActive(pathname);
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => handleItemClick(item)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[44px] w-full flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors active:scale-95 ${
                active
                  ? 'text-[var(--app-accent-text)] font-semibold'
                  : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)] font-medium'
              }`}
            >
              <span className="relative w-12 h-6 rounded-full flex items-center justify-center">
                {active && (
                  <motion.span
                    layoutId={shouldReduceMotion ? undefined : 'mobile-bottom-nav-active-capsule'}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 460, damping: 34, mass: 0.7 }
                    }
                    className="absolute inset-0 rounded-full bg-[var(--app-accent-dim)] ring-1 ring-[var(--app-accent-border)]/70"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className="relative z-10 w-[18px] h-[18px] shrink-0"
                  strokeWidth={active ? 2.2 : 1.85}
                />
              </span>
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
