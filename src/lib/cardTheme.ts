import type {
  AdministrativeUnit,
  AdminOfficeCategory,
  GalleryItemRecord,
} from '../types/pust';

export interface CardThemeVariant {
  cardClass: string;
  accentClass: string;
}

/** Rotating single-hue card surfaces — each entry is one color only */
const HUE_CYCLE = [
  'card-gradient-emerald',
  'card-gradient-teal',
  'card-gradient-lapis',
  'card-gradient-gold',
  'card-gradient-violet',
  'card-gradient-sage',
  'card-gradient-cerulean',
  'card-gradient-rose',
] as const;

const BORDER =
  'border-zinc-200/80 dark:border-zinc-700/80 hover:border-pust-600/45 dark:hover:border-emerald-500/50';

function hueAt(idx: number): string {
  return `${HUE_CYCLE[Math.abs(idx) % HUE_CYCLE.length]} ${BORDER}`;
}

export function getAlternatingEventCardTheme(
  category: GalleryItemRecord['category'],
  occurrenceIdx: number
): CardThemeVariant {
  // Category picks a fixed single hue; index only alternates shade family
  if (category === 'Convocation') {
    return {
      cardClass: `card-gradient-gold ${BORDER}`,
      accentClass: 'text-gold-700 dark:text-gold-300',
    };
  }
  if (category === 'Academic Event') {
    return {
      cardClass: occurrenceIdx % 2 === 0
        ? `card-gradient-emerald ${BORDER}`
        : `card-gradient-teal ${BORDER}`,
      accentClass: 'text-pust-800 dark:text-emerald-300',
    };
  }
  if (category === 'Festival') {
    return {
      cardClass: occurrenceIdx % 2 === 0
        ? `card-gradient-rose ${BORDER}`
        : `card-gradient-gold ${BORDER}`,
      accentClass: 'text-gold-700 dark:text-gold-300',
    };
  }
  return {
    cardClass: hueAt(occurrenceIdx),
    accentClass: 'text-zinc-600 dark:text-zinc-400',
  };
}

export function getAlternatingDepartmentCardClass(_facultyName: string, idx: number): string {
  return hueAt(idx);
}

export function getAlternatingUnitCardClass(
  _category: AdministrativeUnit['category'],
  occurrenceIdx: number
): string {
  return hueAt(occurrenceIdx);
}

export function getAlternatingOfficeCardClass(
  _category: AdminOfficeCategory,
  occurrenceIdx: number
): string {
  return hueAt(occurrenceIdx);
}
