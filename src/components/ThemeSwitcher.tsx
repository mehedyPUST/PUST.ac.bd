'use client';

import { Landmark, Moon, Sun } from 'lucide-react';
import { APP_THEMES, type AppTheme } from '../lib/theme';
import { usePust } from './PustContext';

interface ThemeSwitcherProps {
  variant?: 'header' | 'surface' | 'drawer' | 'rail';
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

  if (variant === 'rail') {
    return (
      <div
        role="group"
        aria-label="Select application theme"
        className={`fixed left-2 top-1/2 -translate-y-1/2 z-[60] flex flex-col items-center gap-1 p-1 rounded-xl border border-[var(--app-border-strong)] bg-[var(--app-panel-bg)] shadow-[var(--app-shadow-lg)] backdrop-blur-md ${className}`}
      >
        {APP_THEMES.map((option) => {
          const Icon = getThemeIcon(option.id);
          const active = theme === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              aria-label={`${option.label} theme — ${option.description}`}
              title={`${option.label} — ${option.description}`}
              onClick={() => setTheme(option.id)}
              className={`group relative w-8.5 h-8.5 inline-flex items-center justify-center rounded-lg transition-all cursor-pointer ${
                active
                  ? 'btn-primary-sheen text-white shadow-sm'
                  : 'text-[var(--app-text-secondary)] hover:bg-[var(--app-surface-2)] hover:text-[var(--app-accent-text)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={active ? 2.25 : 2} />
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-2.5 whitespace-nowrap rounded-md bg-[var(--app-text)] text-[var(--app-surface)] text-[11px] font-medium px-2 py-1 opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-150 shadow-md z-10"
              >
                {option.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === 'drawer') {
    return (
      <div className={`space-y-1.5 ${className}`}>
        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
          Color Theme
        </p>
        <div
          role="group"
          aria-label="Select application theme"
          className="grid grid-cols-3 gap-1 p-1 rounded-lg border border-zinc-200 dark:border-zinc-700 portal-surface-gradient"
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
                className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'btn-primary-sheen text-white shadow-2xs'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === 'header') {
    return (
      <div
        role="group"
        aria-label="Select application theme"
        className={`inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-black/20 border border-white/15 backdrop-blur-xs ${className}`}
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
              className={`h-7 inline-flex items-center gap-1 px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-white/90 hover:text-white hover:bg-white/15'
              }`}
            >
              <Icon className="w-3 h-3 shrink-0" />
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Select application theme"
      className={`inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-700 card-surface-gradient-alt ${className}`}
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
            className={`h-7 inline-flex items-center gap-1 px-2 rounded-md text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'btn-primary-sheen text-white shadow-2xs'
                : 'text-zinc-700 dark:text-zinc-300 hover:bg-white/80 dark:hover:bg-zinc-800'
            }`}
          >
            <Icon className="w-3 h-3 shrink-0" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
