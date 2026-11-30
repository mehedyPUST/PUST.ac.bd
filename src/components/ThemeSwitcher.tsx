'use client';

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

  if (variant === 'drawer') {
    return (
      <div className={`space-y-1.5 ${className}`}>
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[11px] font-medium text-[var(--app-text-faint)]">
            Theme
          </span>
          <span className="text-[11px] font-medium text-[var(--app-text-muted)]">
            {APP_THEMES.find((t) => t.id === theme)?.label}
          </span>
        </div>
        <div
          role="group"
          aria-label="Select application theme"
          className="grid grid-cols-3 gap-0.5 p-0.5 rounded-lg bg-[var(--app-surface-2)]/90 border border-[var(--app-border)]/70"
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
                className={`min-h-[30px] inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-md text-[11px] transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[var(--app-surface)] text-[var(--app-text)] font-semibold shadow-2xs'
                    : 'text-[var(--app-text-muted)] font-medium hover:text-[var(--app-text)]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    active ? 'text-[var(--app-accent-text)]' : ''
                  }`}
                />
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
              className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-zinc-200 hover:text-white hover:bg-white/15'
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
              aria-label={`${option.label} theme — ${option.description}`}
              title={`${option.label} theme — ${option.description}`}
              onClick={() => setTheme(option.id)}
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
            className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-md text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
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
