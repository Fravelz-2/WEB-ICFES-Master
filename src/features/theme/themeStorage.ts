export type AppTheme = 'light' | 'dark';

export const DEFAULT_APP_THEME: AppTheme = 'light';

export const THEME_STORAGE_KEY = 'icfes-theme';

export function readStoredTheme(): AppTheme {
  if (typeof window === 'undefined') return DEFAULT_APP_THEME;
  try {
    const theme = localStorage.getItem(THEME_STORAGE_KEY);
    return theme === 'dark' || theme === 'light' ? theme : DEFAULT_APP_THEME;
  } catch {
    return DEFAULT_APP_THEME;
  }
}

export function persistTheme(theme: AppTheme) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore quota / private mode
  }
}

export function applyThemeToDocument(theme: AppTheme) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
}
