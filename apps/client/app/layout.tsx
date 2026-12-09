import type { Metadata, Viewport } from "next";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import InitColorSchemeScript from "@mui/material/InitColorSchemeScript";
import "./globals.css";
import { Providers } from "@/components/providers";
import { PwaInit } from "@/components/pwa";

export const metadata: Metadata = {
  title: "PGG Marketing Field App",
  description: "Client Onboarding & Investor Communication — Prestige Glamour Group",
  applicationName: "PGG Field App",
  appleWebApp: {
    capable: true,
    title: "PGG Field",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#050B08",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>
        {/* Applies the saved light/dark choice before first paint (no flash) */}
        <InitColorSchemeScript attribute="data-theme" defaultMode="dark" modeStorageKey="pgg_theme" />
        <AppRouterCacheProvider>
          <Providers>
            <PwaInit />
            {children}
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
