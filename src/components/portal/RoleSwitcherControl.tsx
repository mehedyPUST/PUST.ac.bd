'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, ChevronDown, RefreshCw } from 'lucide-react';
import type { RoleContextOption } from '../../lib/roleContext';

interface RoleSwitcherControlProps {
  contexts: RoleContextOption[];
  activeKey: string;
  switching?: boolean;
  disabled?: boolean;
  variant: 'sidebar' | 'header';
  onSwitch: (roleKey: string) => void;
}

export function RoleSwitcherControl({
  contexts,
  activeKey,
  switching = false,
  disabled = false,
  variant,
  onSwitch,
}: RoleSwitcherControlProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  if (contexts.length <= 1) return null;

  const active = contexts.find((c) => c.key === activeKey) || contexts[0];

  function handleSelect(key: string) {
    setOpen(false);
    if (key === active.key || switching || disabled) return;
    onSwitch(key);
  }

  if (variant === 'sidebar') {
    return (
      <div
        ref={containerRef}
        className="pt-2 border-t border-stone-200/80 dark:border-zinc-800 space-y-1.5"
      >
        <button
          type="button"
          disabled={disabled || switching}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md card-surface-gradient-alt hover:border-amber-400/60 dark:hover:border-amber-500/40 border border-stone-200 dark:border-zinc-700 text-left transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <span className="flex items-center gap-2 min-w-0">
            {switching ? (
              <RefreshCw className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 animate-spin shrink-0" />
            ) : (
              <ArrowLeftRight className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0" />
            )}
            <span className="min-w-0">
              <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 text-left">
                Switch Role ({contexts.length})
              </span>
              <span className="block text-xs font-semibold text-slate-900 dark:text-white truncate text-left">
                {active.title}
              </span>
            </span>
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-500 dark:text-zinc-400 shrink-0 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {open && (
          <div
            role="listbox"
            aria-label="Available portal roles"
            className="rounded-md modal-surface-gradient border border-stone-200 dark:border-zinc-700 p-1 space-y-1 shadow-lg"
          >
            {contexts.map((ctx) => {
              const isSelected = ctx.key === active.key;
              return (
                <button
                  key={ctx.key}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={switching || disabled}
                  onClick={() => handleSelect(ctx.key)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'grad-surface-violet border text-violet-950 dark:text-violet-100 font-semibold'
                      : 'text-slate-700 dark:text-zinc-200 hover:bg-amber-50/50 dark:hover:bg-zinc-800/70'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs truncate text-left">{ctx.title}</span>
                    <span
                      className={`block text-[10px] font-mono truncate text-left ${
                        isSelected
                          ? 'text-violet-800 dark:text-violet-300'
                          : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      {ctx.isPrimary ? `Primary · ${ctx.scopeLabel}` : ctx.scopeLabel}
                    </span>
                  </span>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-violet-700 dark:text-violet-300 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled || switching}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="h-9 inline-flex items-center gap-1.5 px-3 rounded-md text-xs font-semibold border border-stone-200 dark:border-zinc-700 card-surface-gradient-alt text-slate-800 dark:text-zinc-100 hover:border-amber-400/60 dark:hover:border-amber-500/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {switching ? (
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-700 dark:text-amber-300" />
        ) : (
          <ArrowLeftRight className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
        )}
        <span>Switch Role</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-500 dark:text-zinc-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Switch active portal role"
          className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-stone-200 dark:border-zinc-700 modal-surface-gradient shadow-lg z-40 p-1.5 space-y-1"
        >
          <p className="px-2.5 pt-1 pb-1 font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 text-left">
            Assigned Roles ({contexts.length})
          </p>
          {contexts.map((ctx) => {
            const isSelected = ctx.key === active.key;
            return (
              <button
                key={ctx.key}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={switching || disabled}
                onClick={() => handleSelect(ctx.key)}
                className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'grad-surface-violet border text-violet-950 dark:text-violet-100 font-semibold'
                    : 'text-slate-800 dark:text-zinc-200 hover:bg-amber-50/50 dark:hover:bg-zinc-800/70'
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold truncate text-left">
                    {ctx.title}
                  </span>
                  <span
                    className={`block text-[11px] font-mono truncate text-left ${
                      isSelected
                        ? 'text-violet-800 dark:text-violet-300'
                        : 'text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    {ctx.isPrimary ? `Primary · ${ctx.scopeLabel}` : ctx.scopeLabel}
                  </span>
                </span>
                {isSelected && (
                  <Check className="w-4 h-4 text-violet-700 dark:text-violet-300 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
