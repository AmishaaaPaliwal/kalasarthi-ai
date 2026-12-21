import { Suspense } from "react";
import { UserMenu } from "@/components/auth/UserMenu";
import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans, Playfair_Display } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], style: ["normal", "italic"] });
// Used for Hindi text (see globals.css).
const notoDevanagari = Noto_Sans({ variable: "--font-noto-deva", subsets: ["latin", "devanagari"], preload: false });

export const metadata: Metadata = {
  title: { default: "KalaSarthi - Your Artisan Digital Twin", template: "%s · KalaSarthi" },
  description: "AI-Powered Marketplace-as-a-Service to empower artisans.",
  icons: { icon: "/icon-192x192.svg", apple: "/icon-192x192.svg" },
  openGraph: {
    type: "website",
    siteName: "KalaSarthi",
    title: "KalaSarthi - Your Artisan Digital Twin",
    description: "AI-Powered Marketplace-as-a-Service to empower artisans.",
  },
};

export const viewport: Viewport = { themeColor: "#E07258" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable} ${notoDevanagari.variable}`}>
      <body className="font-body antialiased">
        <AppShell
          userMenu={
            <Suspense fallback={null}>
              <UserMenu />
            </Suspense>
          }
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
