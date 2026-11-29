'use client';

import { Pencil, Lock } from 'lucide-react';

interface AdminModeSwitchProps {
  checked: boolean;
  onToggle: () => void;
  variant?: 'desktop' | 'mobile';
  tone?: 'surface' | 'chrome';
}

export function AdminModeSwitch({
  checked,
  onToggle,
  variant = 'desktop',
  tone = 'surface',
}: AdminModeSwitchProps) {
  if (variant === 'mobile') {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        title={checked ? 'Edit Mode Active (Alt+E to exit)' : 'Enable Edit Mode (Alt+E)'}
        className={`lg:hidden inline-flex items-center gap-1 min-h-[38px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          checked
            ? 'bg-[var(--app-chip-gold-bg)] text-[var(--app-chip-gold-fg)] border-[var(--app-chip-gold-border)]'
            : 'border-white/25 bg-white/15 text-white hover:bg-white/25'
        }`}
      >
        {checked ? <Pencil className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
        <span>{checked ? 'Edit On' : 'Edit'}</span>
      </button>
    );
  }

  if (tone === 'chrome') {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        title="Toggle inline CMS edit mode (Alt+E)"
        className={`h-8.5 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          checked
            ? 'bg-[var(--app-chip-gold-bg)] text-[var(--app-chip-gold-fg)] border-[var(--app-chip-gold-border)] shadow-2xs'
            : 'portal-chrome-btn'
        }`}
      >
        {checked ? <Pencil className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 opacity-75" />}
        <span>{checked ? 'Edit Mode: On' : 'Edit Mode'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      title="Toggle inline CMS edit mode (Alt+E)"
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
        checked
          ? 'bg-[var(--app-chip-gold-bg)] text-[var(--app-chip-gold-fg)] border-[var(--app-chip-gold-border)] shadow-2xs'
          : 'bg-[var(--app-surface)] border-[var(--app-border-strong)] text-[var(--app-text-secondary)] hover:border-[var(--app-accent)] hover:text-[var(--app-accent-text)]'
      }`}
    >
      {checked ? <Pencil className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
      <span>{checked ? 'Edit Mode: On' : 'Edit Mode'}</span>
    </button>
  );
}
