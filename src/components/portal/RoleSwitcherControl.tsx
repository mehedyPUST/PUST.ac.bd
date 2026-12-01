'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, ChevronDown, RefreshCw } from 'lucide-react';
import type { RoleContextOption } from '../../lib/roleContext';
import { PORTAL_ROLE } from './portalTheme';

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
      <div ref={containerRef} className="space-y-1.5">
        <button
          type="button"
          disabled={disabled || switching}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`w-full min-h-[44px] sm:min-h-0 flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${PORTAL_ROLE.chromeBtn}`}
        >
          <span className="flex items-center gap-2 min-w-0">
            {switching ? (
              <RefreshCw className={`w-3.5 h-3.5 animate-spin shrink-0 ${PORTAL_ROLE.iconBrand}`} />
            ) : (
              <ArrowLeftRight className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconBrand}`} />
            )}
            <span className="min-w-0">
              <span className={`block text-[10.5px] font-medium leading-tight text-left ${PORTAL_ROLE.secondary}`}>
                Active Role ({contexts.length})
              </span>
              <span className={`block text-xs font-semibold truncate text-left ${PORTAL_ROLE.heading}`}>
                {active.title}
              </span>
            </span>
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${PORTAL_ROLE.secondary} ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {open && (
          <div
            role="listbox"
            aria-label="Available dashboard roles"
            className={`rounded-lg p-1 space-y-0.5 shadow-lg max-h-[60vh] overflow-y-auto overscroll-contain ${PORTAL_ROLE.modal}`}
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
                  className={`w-full min-h-[44px] sm:min-h-0 flex items-center justify-between gap-2 px-2.5 py-2 sm:py-1.5 rounded-md text-left transition-colors cursor-pointer ${
                    isSelected
                      ? `${PORTAL_ROLE.rowSelected} font-semibold`
                      : `${PORTAL_ROLE.row} ${PORTAL_ROLE.body}`
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs truncate text-left">{ctx.title}</span>
                    <span className={`block text-[10px] font-mono truncate text-left ${PORTAL_ROLE.secondary}`}>
                      {ctx.isPrimary ? `Primary · ${ctx.scopeLabel}` : ctx.scopeLabel}
                    </span>
                  </span>
                  {isSelected && <Check className={`w-3.5 h-3.5 shrink-0 ${PORTAL_ROLE.iconBrand}`} />}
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
        className={`min-h-[44px] sm:min-h-0 sm:h-8.5 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${PORTAL_ROLE.chromeBtn}`}
      >
        {switching ? (
          <RefreshCw className={`w-3.5 h-3.5 animate-spin ${PORTAL_ROLE.iconBrand}`} />
        ) : (
          <ArrowLeftRight className={`w-3.5 h-3.5 ${PORTAL_ROLE.iconBrand}`} />
        )}
        <span className="hidden sm:inline">Switch Role</span>
        <span className="sm:hidden">Role</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${PORTAL_ROLE.secondary} ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Switch active dashboard role"
          className={`absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] max-h-[60vh] overflow-y-auto overscroll-contain rounded-lg shadow-lg z-40 p-1.5 space-y-1 ${PORTAL_ROLE.modal}`}
        >
          <p className={`px-2.5 pt-1 pb-1 font-mono text-[10px] uppercase tracking-wider text-left ${PORTAL_ROLE.secondary}`}>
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
                className={`w-full min-h-[44px] sm:min-h-0 flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors cursor-pointer ${
                  isSelected
                    ? `${PORTAL_ROLE.rowSelected} font-semibold`
                    : `${PORTAL_ROLE.row} ${PORTAL_ROLE.body}`
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold truncate text-left">
                    {ctx.title}
                  </span>
                  <span className={`block text-[11px] font-mono truncate text-left ${PORTAL_ROLE.secondary}`}>
                    {ctx.isPrimary ? `Primary · ${ctx.scopeLabel}` : ctx.scopeLabel}
                  </span>
                </span>
                {isSelected && <Check className={`w-4 h-4 shrink-0 ${PORTAL_ROLE.iconBrand}`} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
