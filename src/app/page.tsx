import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, Camera, IndianRupee, Mic, Sparkles } from "lucide-react";
import { ProductImage } from "@/components/marketplace/ProductImage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getUser } from "@/lib/auth/session";
import { navItems } from "@/lib/nav";
import { listProducts } from "@/lib/store";

const steps = [
  { icon: Camera, title: "Snap a photo", text: "AI turns it into a studio-ready picture." },
  { icon: Mic, title: "Tell your story", text: "Speak in Hindi or English. AI polishes it." },
  { icon: IndianRupee, title: "Price it fairly", text: "Your time and costs, paid properly." },
  { icon: Sparkles, title: "Publish", text: "A bilingual listing, live in minutes." },
];

async function Stats() {
  await connection();
  const user = await getUser();
  if (!user) redirect("/login");
  const products = await listProducts({ ownerId: user.uid });
  const published = products.filter((p) => p.status === "published");
  const drafts = products.filter((p) => p.status === "draft").length;
  const stock = products.filter((p) => p.status !== "archived").reduce((n, p) => n + p.stock, 0);
  const latest = published.slice(0, 3);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {(
          [
            ["Live products", published.length],
            ["Drafts", drafts],
            ["Items in stock", stock],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="rounded-2xl border bg-card p-4">
            <p className="font-headline text-3xl font-semibold">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {latest.map((p) => (
          <Link key={p.id} href={`/marketplace/products/${p.id}`} className="group overflow-hidden rounded-2xl border bg-card">
            <div className="aspect-square overflow-hidden">
              <ProductImage src={p.imageUrl} alt={p.name} className="transition-transform duration-500 group-hover:scale-105" />
            </div>
            <p className="truncate px-3 py-2 text-sm font-medium">{p.name}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <div className="mx-auto max-w-6xl space-y-12">
      <section className="relative grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-10 hidden size-[28rem] rounded-full bg-accent/70 lg:block" />
        <div className="relative space-y-6">
          <h1 className="font-headline text-4xl leading-[1.1] sm:text-5xl lg:text-6xl">
            Namaste! Let&apos;s bring <em className="text-primary">your craft online.</em>
          </h1>
          <div className="h-1 w-20 rounded-full bg-primary" />
          <p className="max-w-xl text-lg text-muted-foreground">
            KalaSarthi helps artisans turn a photo and a few spoken words into a beautiful, fairly priced listing, in
            English and Hindi.
          </p>
          <div className="rounded-2xl bg-accent p-5 text-accent-foreground">
            <p className="font-semibold">
              From your hands to every buyer, <mark className="rounded bg-amber-100 px-1 text-primary dark:bg-amber-900/40">without typing</mark> a word.
            </p>
            <p className="mt-1 text-sm opacity-80">Record your story by voice, and AI does the writing.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-full px-6">
              <Link href="/smart-product-creator">
                <Sparkles /> Create a product
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full px-6">
              <Link href="/inventory">View inventory</Link>
            </Button>
          </div>
        </div>
        <div className="relative">
          <Suspense
            fallback={
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-24 rounded-2xl" />
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="aspect-square rounded-2xl" />
                  ))}
                </div>
              </div>
            }
          >
            <Stats />
          </Suspense>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="font-headline text-3xl">
          How it <em className="text-primary">works</em>
        </h2>
        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl border bg-card p-5">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <s.icon className="size-5" />
                </span>
                <span className="font-headline text-lg italic text-muted-foreground">0{i + 1}</span>
              </div>
              <p className="font-semibold">{s.title}</p>
              <p className="text-sm text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {navItems
          .filter((n) => n.path !== "/")
          .map((item) => (
            <Link
              key={item.path}
              href={item.path}
              className="group flex flex-col rounded-2xl border bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <item.icon className="mb-3 size-7 text-primary" />
              <p className="font-headline text-xl">{item.label}</p>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">{item.description}</p>
              <span className="mt-4 flex items-center gap-1 text-sm font-medium text-primary">
                Open <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
      </section>
    </div>
  );
}
