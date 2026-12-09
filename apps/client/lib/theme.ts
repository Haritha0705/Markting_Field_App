'use client';
import { useColorScheme } from '@mui/material/styles';

export type Theme = 'dark' | 'light';
/** localStorage key for the chosen theme (MUI stores 'light' | 'dark' here). */
export const THEME_KEY = 'pgg_theme';

/** Current theme, persisted per device; MUI applies it to <html data-theme>. */
export function useTheme() {
  const { mode, setMode } = useColorScheme();
  const theme: Theme = mode === 'light' ? 'light' : 'dark';
  const setTheme = (t: Theme) => setMode(t);
  return { theme, setTheme, toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark') };
}
