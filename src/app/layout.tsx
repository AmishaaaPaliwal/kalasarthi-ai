import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "KalaSarthi", template: "%s · KalaSarthi" },
  description:
    "Handmade products from Indian artisans, with listings written by AI from a photo and a few spoken words.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-sand bg-paper/90 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
            <Link href="/" className="font-serif text-2xl font-semibold text-clay-dark">
              KalaSarthi
            </Link>
            <Link
              href="/sell"
              className="rounded-full bg-clay px-4 py-2 text-sm font-medium text-white hover:bg-clay-dark"
            >
              List a product
            </Link>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">{children}</main>
        <footer className="border-t border-sand py-6 text-center text-sm text-ink/60">
          KalaSarthi · a marketplace helper for Indian artisans
        </footer>
      </body>
    </html>
  );
}
