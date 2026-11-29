import type {
  AdministrativeUnit,
  AdminOfficeCategory,
  GalleryItemRecord,
} from '../types/pust';

export interface CardThemeVariant {
  cardClass: string;
  accentClass: string;
}

export function getAlternatingEventCardTheme(
  category: GalleryItemRecord['category'],
  occurrenceIdx: number
): CardThemeVariant {
  const isEven = occurrenceIdx % 2 === 0;
  const baseCard = isEven
    ? 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-pust-600/45 dark:hover:border-emerald-500/50'
    : 'bg-[var(--app-surface-2)] border-zinc-200 dark:border-zinc-800 hover:border-pust-600/45 dark:hover:border-emerald-500/50';

  if (category === 'Convocation') {
    return { cardClass: baseCard, accentClass: 'text-gold-700 dark:text-gold-300' };
  }
  if (category === 'Academic Event') {
    return { cardClass: baseCard, accentClass: 'text-pust-800 dark:text-emerald-300' };
  }
  if (category === 'Festival') {
    return { cardClass: baseCard, accentClass: 'text-gold-700 dark:text-gold-300' };
  }
  return { cardClass: baseCard, accentClass: 'text-zinc-600 dark:text-zinc-400' };
}

export function getAlternatingDepartmentCardClass(_facultyName: string, idx: number): string {
  return idx % 2 === 0
    ? 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-pust-600/45 dark:hover:border-emerald-500/50'
    : 'bg-[var(--app-surface-2)] border-zinc-200 dark:border-zinc-800 hover:border-pust-600/45 dark:hover:border-emerald-500/50';
}

export function getAlternatingUnitCardClass(
  _category: AdministrativeUnit['category'],
  occurrenceIdx: number
): string {
  return occurrenceIdx % 2 === 0
    ? 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-pust-600/45 dark:hover:border-emerald-500/50'
    : 'bg-[var(--app-surface-2)] border-zinc-200 dark:border-zinc-800 hover:border-pust-600/45 dark:hover:border-emerald-500/50';
}

export function getAlternatingOfficeCardClass(
  _category: AdminOfficeCategory,
  occurrenceIdx: number
): string {
  return occurrenceIdx % 2 === 0
    ? 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-pust-600/45 dark:hover:border-emerald-500/50'
    : 'bg-[var(--app-surface-2)] border-zinc-200 dark:border-zinc-800 hover:border-pust-600/45 dark:hover:border-emerald-500/50';
}
