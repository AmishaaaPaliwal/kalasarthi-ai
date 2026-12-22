import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpenText, Landmark, Mic, ShoppingBag, Sparkles } from "lucide-react";
import { LoginForm } from "@/components/auth/LoginForm";
import { authEnabled } from "@/lib/auth/config";
import { Logo } from "@/components/icons";

export const metadata: Metadata = { title: "Sign in" };

const highlights = [
  { icon: Mic, text: "Speak in Hindi or English, AI writes the listing" },
  { icon: BookOpenText, text: "Digital Khata: sales and profit by voice" },
  { icon: Landmark, text: "Yojana Mitra: find schemes and loans you qualify for" },
];

// Rendered once at build time, so the sign-in options appear instantly and don't depend on a server round trip.
const demoEnabled = process.env.DEMO_LOGIN !== "off";

export default function LoginPage() {
  // While sign-in is off there is nothing to log in to.
  if (!authEnabled) redirect("/");
  return (
    // Covers the app shell, so sign-in is a page of its own.
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background">
      <div className="mx-auto grid min-h-full max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-[1.1fr_1fr] lg:px-8">
        <section className="space-y-6">
          <div className="flex items-center gap-2">
            <Logo className="size-9 text-primary" />
            <span className="font-headline text-2xl font-semibold">
              Kala<em className="text-primary">Sarthi</em>
            </span>
          </div>
          <h1 className="font-headline text-4xl leading-tight sm:text-5xl">
            Namaste! Your craft, <em className="text-primary">your shop online.</em>
          </h1>
          <p className="max-w-lg text-lg text-muted-foreground">
            Sign in to list products, keep your khata and find government help. Your products and accounts are yours
            alone.
          </p>
          <ul className="space-y-3">
            {highlights.map((h) => (
              <li key={h.text} className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <h.icon className="size-4" />
                </span>
                {h.text}
              </li>
            ))}
          </ul>
          <Link href="/marketplace" className="inline-flex items-center gap-2 font-medium text-primary hover:underline">
            <ShoppingBag className="size-4" /> Just browsing? Visit the marketplace
          </Link>
        </section>

        <section className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="mb-1 flex items-center gap-2 font-headline text-2xl font-semibold">
            <Sparkles className="size-5 text-primary" /> Welcome
          </h2>
          <p className="mb-6 text-sm text-muted-foreground">Sign in or create a free account.</p>
          <LoginForm demoEnabled={demoEnabled} />
        </section>
      </div>
    </div>
  );
}
