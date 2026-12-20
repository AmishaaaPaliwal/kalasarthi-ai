import type { Metadata, Viewport } from "next";
import { Noto_Sans, Playfair_Display, PT_Sans } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

const ptSans = PT_Sans({ variable: "--font-pt-sans", subsets: ["latin"], weight: ["400", "700"] });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"] });
// Used only for prices and Hindi text (see globals.css): PT Sans lacks a proper ₹ and Devanagari.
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

export const viewport: Viewport = { themeColor: "#E07A5F" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${ptSans.variable} ${playfair.variable} ${notoDevanagari.variable}`}>
      <body className="font-body antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
