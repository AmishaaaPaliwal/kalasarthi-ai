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
      <Card className="group flex h-full transform flex-col overflow-hidden rounded-xl border border-border bg-card shadow-lg transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl">
        <div className="relative aspect-square overflow-hidden rounded-t-xl">
          <ProductImage
            src={product.imageUrl}
            alt={product.name}
            className="transition-transform duration-500 group-hover:scale-110"
          />

          {isNew && (
            <div className="absolute left-2 top-2 flex flex-col gap-1 sm:left-3 sm:top-3">
              <Badge className="rounded-full bg-success px-2 py-1 text-xs text-white shadow-lg hover:bg-success">
                ✨ New
              </Badge>
            </div>
          )}

          <div className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/60 via-transparent to-transparent pb-4 opacity-0 transition-all duration-500 group-hover:opacity-100">
            <span
              className={cn(
                buttonVariants({ variant: "secondary", size: "sm" }),
                "rounded-full bg-card/95 px-4 text-foreground shadow-xl hover:bg-card",
              )}
            >
              <Eye className="mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4" />
              <span className="text-xs sm:text-sm">Quick View</span>
            </span>
          </div>
        </div>

        <CardContent className="flex flex-1 flex-col space-y-2 p-3">
          <Badge variant="outline" className="w-fit border-primary/30 bg-primary/10 text-xs capitalize text-primary">
            {product.category}
          </Badge>

          <h3 className="line-clamp-2 text-sm font-semibold leading-tight transition-colors group-hover:text-primary sm:text-base">
            {product.name}
          </h3>

          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{product.description}</p>

          {product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {product.tags.slice(0, 2).map((tag) => (
                <Badge key={tag} variant="secondary" className="bg-secondary px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-secondary/80">
                  {tag}
                </Badge>
              ))}
              {product.tags.length > 2 && (
                <Badge variant="secondary" className="bg-secondary px-1.5 py-0.5 text-xs text-muted-foreground">
                  +{product.tags.length - 2}
                </Badge>
              )}
            </div>
          )}

          <div className="min-h-[0.5rem] flex-1" />

          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">by {product.artisanName}</span>
            <span className="truncate">{product.region}</span>
          </div>

          <div className="rounded-lg bg-secondary p-2">
            <div className="flex items-center justify-between">
              <span className="text-base font-bold text-primary sm:text-lg">{formatPrice(product.price)}</span>
              <div className="text-right text-xs">
                <div className="text-muted-foreground">Handmade</div>
                <div className="font-medium text-success">✓ Authentic</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
