import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { listProducts } from "@/lib/store";

async function Catalogue() {
  await connection(); // listings change at runtime, so read them per request
  const products = await listProducts();
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

function CatalogueSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-sand" />
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <div className="space-y-12">
      <section className="grid gap-8 rounded-3xl bg-sand px-6 py-10 md:grid-cols-[1.4fr_1fr] md:px-10">
        <div className="space-y-4">
          <h1 className="font-serif text-4xl leading-tight md:text-5xl">
            Handmade in India, <span className="text-clay">listed in a minute.</span>
          </h1>
          <p className="max-w-xl text-lg text-ink/70">
            Artisans take a photo and say a few words, in Hindi or English. KalaSarthi writes the
            listing in both languages, ready for buyers.
          </p>
          <Link
            href="/sell"
            className="inline-block rounded-full bg-clay px-6 py-3 font-medium text-white hover:bg-clay-dark"
          >
            List your first product
          </Link>
        </div>
        <ol className="space-y-3 self-center text-ink/80">
          {[
            ["📷", "Add a photo of your product"],
            ["🎙️", "Speak the details, or type them"],
            ["✨", "AI writes the title, story and Hindi copy"],
          ].map(([icon, text], i) => (
            <li key={text} className="flex items-center gap-3 rounded-xl bg-paper px-4 py-3">
              <span className="text-xl" aria-hidden>
                {icon}
              </span>
              <span>
                <span className="mr-1 font-medium text-clay">{i + 1}.</span>
                {text}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-5">
        <h2 className="font-serif text-2xl">Latest from our artisans</h2>
        <Suspense fallback={<CatalogueSkeleton />}>
          <Catalogue />
        </Suspense>
      </section>
    </div>
  );
}
