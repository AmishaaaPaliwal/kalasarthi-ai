import Link from "next/link";
import { Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";

const WEEK = 7 * 24 * 60 * 60 * 1000;

export function ProductCard({ product, now }: { product: Product; now: number }) {
  const isNew = product.createdAt > now - WEEK;

  return (
    <Link href={`/marketplace/products/${product.id}`}>
      <Card className="group flex h-full transform flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-lg transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl">
        <div className="relative aspect-square overflow-hidden rounded-t-xl">
          <ProductImage
            src={product.imageUrl}
            alt={product.name}
            className="transition-transform duration-500 group-hover:scale-110"
          />

          {isNew && (
            <div className="absolute left-2 top-2 flex flex-col gap-1 sm:left-3 sm:top-3">
              <Badge className="rounded-full bg-green-500 px-2 py-1 text-xs text-white shadow-lg hover:bg-green-600">
                ✨ New
              </Badge>
            </div>
          )}

          <div className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/60 via-transparent to-transparent pb-4 opacity-0 transition-all duration-500 group-hover:opacity-100">
            <span
              className={cn(
                buttonVariants({ variant: "secondary", size: "sm" }),
                "rounded-full bg-white/95 px-4 text-gray-900 shadow-xl hover:bg-white",
              )}
            >
              <Eye className="mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4" />
              <span className="text-xs sm:text-sm">Quick View</span>
            </span>
          </div>
        </div>

        <CardContent className="flex flex-1 flex-col space-y-2 p-3">
          <Badge variant="outline" className="w-fit border-orange-200 bg-orange-50 text-xs capitalize text-orange-700">
            {product.category}
          </Badge>

          <h3 className="line-clamp-2 text-sm font-semibold leading-tight transition-colors group-hover:text-orange-600 sm:text-base">
            {product.name}
          </h3>

          <p className="line-clamp-2 text-xs leading-relaxed text-gray-600">{product.description}</p>

          {product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {product.tags.slice(0, 2).map((tag) => (
                <Badge key={tag} variant="secondary" className="bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600 hover:bg-gray-200">
                  {tag}
                </Badge>
              ))}
              {product.tags.length > 2 && (
                <Badge variant="secondary" className="bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                  +{product.tags.length - 2}
                </Badge>
              )}
            </div>
          )}

          <div className="min-h-[0.5rem] flex-1" />

          <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
            <span className="truncate">by {product.artisanName}</span>
            <span className="truncate">{product.region}</span>
          </div>

          <div className="rounded-lg bg-gradient-to-r from-orange-50 to-amber-50 p-2">
            <div className="flex items-center justify-between">
              <span className="font-price text-base font-bold text-orange-600 sm:text-lg">{formatPrice(product.price)}</span>
              <div className="text-right text-xs">
                <div className="text-gray-500">Handmade</div>
                <div className="font-medium text-green-600">✓ Authentic</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
