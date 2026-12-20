import Link from "next/link";
import type { Product } from "@/lib/types";

export const formatPrice = (rupees: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(rupees);

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/products/${product.id}`}
      className="group overflow-hidden rounded-2xl border border-sand bg-white transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      {/* Listing photos are stored as data URLs, which next/image can't optimise. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={product.imageUrl} alt={product.name} className="aspect-square w-full object-cover" />
      <div className="space-y-1 p-4">
        <p className="text-xs uppercase tracking-wide text-clay">{product.craft}</p>
        <h3 className="font-serif text-lg leading-snug">{product.name}</h3>
        <p className="text-sm text-ink/60">
          by {product.artisanName} · {product.region}
        </p>
        <p className="pt-1 font-medium">{formatPrice(product.price)}</p>
      </div>
    </Link>
  );
}
