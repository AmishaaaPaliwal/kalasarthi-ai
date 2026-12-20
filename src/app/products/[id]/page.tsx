import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPrice } from "@/components/ProductCard";
import { getProduct } from "@/lib/store";

async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  return (
    <article className="grid gap-10 md:grid-cols-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={product.imageUrl}
        alt={product.name}
        className="aspect-square w-full rounded-3xl border border-sand object-cover"
      />
      <div className="space-y-5">
        <div className="space-y-1">
          <p className="text-sm uppercase tracking-wide text-clay">
            {product.craft} · {product.region}
          </p>
          <h1 className="font-serif text-4xl leading-tight">{product.name}</h1>
          <p className="text-ink/70">by {product.artisanName}</p>
        </div>
        <p className="text-2xl font-medium">{formatPrice(product.price)}</p>
        <p className="text-lg leading-relaxed">{product.description}</p>
        {product.descriptionHi && (
          <p lang="hi" className="leading-relaxed text-ink/80">
            {product.descriptionHi}
          </p>
        )}
        {product.story && (
          <div className="rounded-2xl bg-sand p-5">
            <h2 className="mb-1 font-serif text-lg">The maker&apos;s story</h2>
            <p className="leading-relaxed text-ink/80">{product.story}</p>
          </div>
        )}
        {product.tags.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {product.tags.map((t) => (
              <li key={t} className="rounded-full border border-sand bg-white px-3 py-1 text-sm">
                {t}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm text-clay hover:underline">
        ← All products
      </Link>
      <Suspense fallback={<div className="aspect-[2/1] animate-pulse rounded-3xl bg-sand" />}>
        <ProductDetail params={params} />
      </Suspense>
    </div>
  );
}
