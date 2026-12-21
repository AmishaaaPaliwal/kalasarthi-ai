import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BookOpenText, Landmark, Mic, ShoppingBag, Sparkles } from "lucide-react";
import { LoginForm } from "@/components/auth/LoginForm";
import { Logo } from "@/components/icons";
import { demoLoginEnabled } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in" };

const highlights = [
  { icon: Mic, text: "Speak in Hindi or English, AI writes the listing" },
  { icon: BookOpenText, text: "Digital Khata: sales and profit by voice" },
  { icon: Landmark, text: "Yojana Mitra: find schemes and loans you qualify for" },
];

/** Only same-site paths, so the login page can't be used to send people elsewhere. */
const safeNext = (v: unknown) => (typeof v === "string" && v.startsWith("/") && !v.startsWith("//") ? v : "/");

async function Form({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const next = safeNext((await searchParams).next);
  return <LoginForm next={next} demoEnabled={demoLoginEnabled()} />;
}

export default function LoginPage(props: PageProps<"/login">) {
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
          <Suspense fallback={<div className="h-80" />}>
            <Form searchParams={props.searchParams} />
          </Suspense>
        </section>
      </div>
    </div>
  );
}
