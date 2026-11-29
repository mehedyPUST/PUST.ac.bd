import type {
  AdministrativeUnit,
  AdminOfficeCategory,
  GalleryItemRecord,
} from '../types/pust';

export interface CardThemeVariant {
  cardClass: string;
  accentClass: string;
}

/** Cohesive archival surface alternation — avoids multi-hue patchwork */
const SURFACE_CYCLE = [
  'card-surface-gradient',
  'card-surface-gradient-alt',
] as const;

const BORDER =
  'border-[var(--app-border)] hover:border-[var(--app-accent-border)]';

function surfaceAt(idx: number): string {
  return `${SURFACE_CYCLE[Math.abs(idx) % SURFACE_CYCLE.length]} ${BORDER}`;
}

export function getAlternatingEventCardTheme(
  category: GalleryItemRecord['category'],
  occurrenceIdx: number
): CardThemeVariant {
  if (category === 'Convocation') {
    return {
      cardClass: surfaceAt(occurrenceIdx),
      accentClass: 'text-[var(--app-warning-text)]',
    };
  }
  if (category === 'Academic Event') {
    return {
      cardClass: surfaceAt(occurrenceIdx),
      accentClass: 'text-[var(--app-accent-text)]',
    };
  }
  if (category === 'Festival') {
    return {
      cardClass: surfaceAt(occurrenceIdx),
      accentClass: 'text-[var(--app-warning-text)]',
    };
  }
  return {
    cardClass: surfaceAt(occurrenceIdx),
    accentClass: 'text-[var(--app-text-muted)]',
  };
}

export function getAlternatingDepartmentCardClass(_facultyName: string, idx: number): string {
  return surfaceAt(idx);
}

export function getAlternatingUnitCardClass(
  _category: AdministrativeUnit['category'],
  occurrenceIdx: number
): string {
  return surfaceAt(occurrenceIdx);
}

export function getAlternatingOfficeCardClass(
  _category: AdminOfficeCategory,
  occurrenceIdx: number
): string {
  return surfaceAt(occurrenceIdx);
}
