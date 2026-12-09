'use client';
import { ReactNode } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { muiTheme } from '@/lib/mui-theme';
import { THEME_KEY } from '@/lib/theme';
import { AuthProvider } from '@/lib/auth-context';
import { ToastProvider } from '@/lib/toast';

/** Client-side providers: MUI theme (light/dark on <html data-theme>), auth and toasts. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={muiTheme} defaultMode="dark" modeStorageKey={THEME_KEY} disableTransitionOnChange>
      <CssBaseline enableColorScheme />
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
