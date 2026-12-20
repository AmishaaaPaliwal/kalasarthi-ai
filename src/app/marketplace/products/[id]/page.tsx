import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, User } from "lucide-react";
import { ListenButton } from "@/components/marketplace/ListenButton";
import { ProductImage } from "@/components/marketplace/ProductImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/format";
import { getProduct } from "@/lib/store";

async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product || product.status !== "published") notFound();

  return (
    <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-2">
      <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-card shadow-xl">
        <ProductImage src={product.imageUrl} alt={product.name} />
      </div>

      <div className="space-y-4 sm:space-y-6">
        <div>
          <Badge variant="outline" className="mb-3 border-primary/30 bg-primary/10 capitalize text-primary">
            {product.category}
          </Badge>
          <h1 className="mb-2 font-headline text-3xl leading-tight text-foreground sm:text-4xl">{product.name}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-accent text-accent-foreground hover:bg-accent">✓ Handmade</Badge>
            {product.craft && <Badge className="bg-secondary text-secondary-foreground hover:bg-secondary">🏆 {product.craft}</Badge>}
          </div>
        </div>

        <div className="rounded-xl border border-primary/20 bg-secondary p-4 sm:p-6">
          <span className="text-2xl font-bold text-primary sm:text-3xl lg:text-4xl">{formatPrice(product.price)}</span>
          <div className="mt-3 flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:gap-4">
            <span className="flex items-center gap-1.5">
              <User className="h-4 w-4 text-primary" /> {product.artisanName}
            </span>
            {product.region && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary" /> {product.region}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-6">
          <h2 className="text-lg font-semibold text-foreground">About this product</h2>
          <p className="leading-relaxed text-foreground/90">{product.description}</p>
          {product.descriptionHi && (
            <p lang="hi" className="leading-relaxed text-muted-foreground">
              {product.descriptionHi}
            </p>
          )}
        </div>

        {product.story && (
          <div className="space-y-2 rounded-xl border border-primary/20 bg-card p-4 shadow-xs sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">🎙️ The Artisan&apos;s Story</h2>
              <ListenButton text={product.story} lang={product.storyLanguage} />
            </div>
            <p lang={product.storyLanguage.startsWith("hi") ? "hi" : undefined} className="leading-relaxed text-foreground/90">
              {product.story}
            </p>
          </div>
        )}

        {product.materials.length > 0 && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Materials:</span> {product.materials.join(", ")}
          </p>
        )}

        {product.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {product.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="bg-secondary text-muted-foreground">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProductPage({ params }: PageProps<"/marketplace/products/[id]">) {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-6xl">
        <Button asChild variant="ghost" className="mb-4 text-sm hover:bg-primary/10 sm:mb-6 sm:text-base">
          <Link href="/marketplace">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Marketplace
          </Link>
        </Button>
        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-2">
              <Skeleton className="aspect-square w-full rounded-xl" />
              <div className="space-y-4">
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-40 w-full" />
              </div>
            </div>
          }
        >
          <ProductDetail params={params} />
        </Suspense>
      </div>
    </div>
  );
}
