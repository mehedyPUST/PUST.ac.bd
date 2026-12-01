import type {
  AdministrativeUnit,
  AdminOfficeCategory,
  GalleryItemRecord,
} from '../types/pust';

export interface CardThemeVariant {
  cardClass: string;
  accentClass: string;
}

const CYCLING_CARD_SURFACES = [
  'card-gradient-emerald',
  'card-gradient-cerulean',
  'card-gradient-violet',
  'card-gradient-gold',
  'card-gradient-teal',
] as const;

function surfaceAt(idx: number): string {
  const safeIdx = ((idx % CYCLING_CARD_SURFACES.length) + CYCLING_CARD_SURFACES.length) % CYCLING_CARD_SURFACES.length;
  return CYCLING_CARD_SURFACES[safeIdx];
}

export function getAlternatingEventCardTheme(
  category: GalleryItemRecord['category'],
  occurrenceIdx: number
): CardThemeVariant {
  if (category === 'Convocation') {
    return {
      cardClass: occurrenceIdx % 2 === 0 ? 'card-gradient-gold' : 'card-gradient-crimson',
      accentClass: 'text-[var(--app-chip-gold-fg)]',
    };
  }
  if (category === 'Academic Event') {
    return {
      cardClass: occurrenceIdx % 2 === 0 ? 'card-gradient-cerulean' : 'card-gradient-teal',
      accentClass: 'text-[var(--app-chip-cerulean-fg)]',
    };
  }
  if (category === 'Festival') {
    return {
      cardClass: occurrenceIdx % 2 === 0 ? 'card-gradient-violet' : 'card-gradient-rose',
      accentClass: 'text-[var(--app-chip-violet-fg)]',
    };
  }
  return {
    cardClass: occurrenceIdx % 2 === 0 ? 'card-gradient-emerald' : 'card-gradient-teal',
    accentClass: 'text-[var(--app-chip-emerald-fg)]',
  };
}

export function getAlternatingDepartmentCardClass(facultyName: string, idx: number): string {
  const f = facultyName.toLowerCase();
  if (f.includes('engineering') || f.includes('technology')) {
    return idx % 2 === 0 ? 'card-gradient-cerulean' : 'card-gradient-teal';
  }
  if (f.includes('science')) {
    return idx % 2 === 0 ? 'card-gradient-emerald' : 'card-gradient-cerulean';
  }
  if (f.includes('business')) {
    return idx % 2 === 0 ? 'card-gradient-gold' : 'card-gradient-emerald';
  }
  if (f.includes('humanities') || f.includes('social')) {
    return idx % 2 === 0 ? 'card-gradient-violet' : 'card-gradient-rose';
  }
  if (f.includes('life') || f.includes('earth')) {
    return idx % 2 === 0 ? 'card-gradient-teal' : 'card-gradient-emerald';
  }
  return surfaceAt(idx);
}

export function getAlternatingUnitCardClass(
  category: AdministrativeUnit['category'],
  occurrenceIdx: number
): string {
  switch (category) {
    case 'Statutory Governance':
      return occurrenceIdx % 2 === 0 ? 'card-gradient-gold' : 'card-gradient-cerulean';
    case 'Administrative Office':
      return occurrenceIdx % 2 === 0 ? 'card-gradient-cerulean' : 'card-gradient-violet';
    case 'Specialized Cell & Institute':
      return occurrenceIdx % 2 === 0 ? 'card-gradient-emerald' : 'card-gradient-teal';
    default:
      return surfaceAt(occurrenceIdx);
  }
}

export function getAlternatingOfficeCardClass(
  category: AdminOfficeCategory,
  occurrenceIdx: number
): string {
  switch (category) {
    case 'Executive Leadership':
      return occurrenceIdx % 2 === 0 ? 'card-gradient-gold' : 'card-gradient-crimson';
    case 'Administrative Sections & Offices':
      return occurrenceIdx % 2 === 0 ? 'card-gradient-cerulean' : 'card-gradient-teal';
    case 'Residential Halls & Accommodation':
      return occurrenceIdx % 2 === 0 ? 'card-gradient-violet' : 'card-gradient-gold';
    case 'Student Welfare & Campus Services':
      return occurrenceIdx % 2 === 0 ? 'card-gradient-emerald' : 'card-gradient-cerulean';
    case 'Research, ICT & Quality Cells':
      return occurrenceIdx % 2 === 0 ? 'card-gradient-teal' : 'card-gradient-violet';
    default:
      return surfaceAt(occurrenceIdx);
  }
}
