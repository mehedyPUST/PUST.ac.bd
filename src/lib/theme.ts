export type AppTheme = 'basic' | 'standard' | 'dark';

export const DEFAULT_APP_THEME: AppTheme = 'standard';
export const APP_THEME_STORAGE_KEY = 'pust-theme';

export const APP_THEMES: ReadonlyArray<{
  id: AppTheme;
  label: string;
  description: string;
}> = [
  {
    id: 'basic',
    label: 'Basic',
    description: 'Crisp limestone, heritage burgundy, slate navy, sapphire & burnished gold',
  },
  {
    id: 'standard',
    label: 'Standard',
    description: 'Oxford navy, forest teal, royal cobalt, amber gold & alabaster slate',
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'MongoDB evergreen slate, spring green & forest accents',
  },
];

export function parseAppTheme(value: unknown): AppTheme {
  if (value === 'basic' || value === 'standard' || value === 'dark') {
    return value;
  }
  return DEFAULT_APP_THEME;
}

export function getThemeMetaColor(theme: AppTheme): string {
  if (theme === 'basic') return '#681326';
  if (theme === 'dark') return '#001E2B';
  return '#0E3B43';
}

export function applyAppTheme(theme: AppTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme === 'dark' ? 'dark' : 'light';

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', getThemeMetaColor(theme));
  }
}
