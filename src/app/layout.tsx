import type { Metadata, Viewport } from "next";
import "./globals.css";
import AppShell from "@/components/layout/AppShell";
import ThemeSync from "@/components/settings/ThemeSync";
import { THEME_INIT_SCRIPT } from "@/lib/settings";

export const metadata: Metadata = {
  title: "BizTrack",
  description: "Personal and business finance tracker",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "BizTrack",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#18181b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <ThemeSync />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
