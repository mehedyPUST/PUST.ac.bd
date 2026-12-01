'use client';

import { useEffect, useRef, useState } from 'react';
import { Landmark, Moon, Sun } from 'lucide-react';
import { APP_THEMES, type AppTheme } from '../lib/theme';
import { usePust } from './PustContext';

interface ThemeSwitcherProps {
  variant?: 'header' | 'surface' | 'drawer' | 'footer';
  className?: string;
}

function getThemeIcon(id: AppTheme) {
  if (id === 'basic') return Landmark;
  if (id === 'dark') return Moon;
  return Sun;
}

export function ThemeSwitcher({
  variant = 'surface',
  className = '',
}: ThemeSwitcherProps) {
  const { theme, setTheme } = usePust();
  const [headerOpen, setHeaderOpen] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!headerOpen) return;

    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target as Node | null;
      if (headerRef.current && target && !headerRef.current.contains(target)) {
        setHeaderOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setHeaderOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [headerOpen]);

  if (variant === 'drawer') {
    const activeTheme = APP_THEMES.find((t) => t.id === theme) ?? APP_THEMES[1];
    return (
      <div
        className={`rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-2)]/55 p-2 space-y-1.5 ${className}`}
      >
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-medium text-[var(--app-text-muted)]">
            Appearance
          </span>
          <span className="text-[11px] font-semibold text-[var(--app-accent-text)]">
            {activeTheme.label}
          </span>
        </div>
        <div
          role="group"
          aria-label="Select application theme"
          className="grid grid-cols-3 gap-0.5 p-0.5 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)]/80"
        >
          {APP_THEMES.map((option) => {
            const Icon = getThemeIcon(option.id);
            const active = theme === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                title={option.description}
                onClick={() => setTheme(option.id)}
                className={`min-h-[44px] lg:min-h-[34px] inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-md text-[11px] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[var(--app-accent-dim)] text-[var(--app-accent-text)] font-semibold border border-[var(--app-accent-border)]'
                    : 'text-[var(--app-text-muted)] font-medium hover:text-[var(--app-text)] border border-transparent'
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === 'footer') {
    return (
      <div
        role="group"
        aria-label="Select application theme"
        className={`inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-white/[0.08] border border-white/15 ${className}`}
      >
        {APP_THEMES.map((option) => {
          const Icon = getThemeIcon(option.id);
          const active = theme === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              title={`${option.label} theme — ${option.description}`}
              onClick={() => setTheme(option.id)}
              className={`min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-md text-[11px] font-semibold active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-200 hover:text-white hover:bg-white/15'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === 'header') {
    const activeMeta = APP_THEMES.find((t) => t.id === theme) ?? APP_THEMES[1];
    const ActiveIcon = getThemeIcon(activeMeta.id);

    return (
      <div
        ref={headerRef}
        className={`relative inline-flex items-center ${className}`}
      >
        {!headerOpen ? (
          <button
            type="button"
            aria-label={`Theme: ${activeMeta.label}. Click to change theme`}
            aria-expanded={false}
            aria-haspopup="listbox"
            title={`${activeMeta.label} theme — click to change`}
            onClick={() => setHeaderOpen(true)}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-black/20 border border-white/15 text-white/95 hover:bg-white/15 hover:border-white/30 transition-colors cursor-pointer backdrop-blur-xs"
          >
            <ActiveIcon className="w-3.5 h-3.5 shrink-0" />
          </button>
        ) : (
          <div
            role="listbox"
            aria-label="Select application theme"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-black/20 border border-white/15 backdrop-blur-xs"
          >
            {APP_THEMES.map((option) => {
              const Icon = getThemeIcon(option.id);
              const active = theme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  aria-label={`${option.label} theme — ${option.description}`}
                  title={`${option.label} theme — ${option.description}`}
                  onClick={() => {
                    setTheme(option.id);
                    setHeaderOpen(false);
                  }}
                  className={`h-8 inline-flex items-center gap-1 px-2 xl:px-2.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-white/90 hover:text-white hover:bg-white/15'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xl:inline">{option.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Select application theme"
      className={`inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-2)] ${className}`}
    >
      {APP_THEMES.map((option) => {
        const Icon = getThemeIcon(option.id);
        const active = theme === option.id;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            title={`${option.label} theme — ${option.description}`}
            onClick={() => setTheme(option.id)}
            className={`min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-md text-[11px] font-semibold active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'btn-primary-sheen text-white shadow-2xs'
                : 'text-[var(--app-text-secondary)] hover:bg-[var(--app-surface)] hover:text-[var(--app-text)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
