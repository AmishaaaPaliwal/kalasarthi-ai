import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, User } from "lucide-react";
import { ProductImage } from "@/components/marketplace/ProductImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/format";
import { getProduct } from "@/lib/store";

async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  return (
    <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-2">
      <div className="relative aspect-square overflow-hidden rounded-xl border border-gray-100 bg-white shadow-xl">
        <ProductImage src={product.imageUrl} alt={product.name} />
      </div>

      <div className="space-y-4 sm:space-y-6">
        <div>
          <Badge variant="outline" className="mb-3 border-orange-200 bg-orange-50 capitalize text-orange-700">
            {product.category}
          </Badge>
          <h1 className="mb-2 text-2xl font-bold leading-tight text-gray-900 sm:text-3xl lg:text-4xl">{product.name}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-green-100 text-green-800 hover:bg-green-200">✓ Handmade</Badge>
            {product.craft && <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200">🏆 {product.craft}</Badge>}
          </div>
        </div>

        <div className="rounded-xl border border-orange-100 bg-gradient-to-r from-orange-50 to-amber-50 p-4 sm:p-6">
          <span className="font-price text-2xl font-bold text-orange-600 sm:text-3xl lg:text-4xl">{formatPrice(product.price)}</span>
          <div className="mt-3 flex flex-col gap-1 text-sm text-gray-600 sm:flex-row sm:gap-4">
            <span className="flex items-center gap-1.5">
              <User className="h-4 w-4 text-orange-500" /> {product.artisanName}
            </span>
            {product.region && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-orange-500" /> {product.region}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-gray-100 bg-white p-4 shadow-xs sm:p-6">
          <h2 className="text-lg font-semibold text-gray-900">About this product</h2>
          <p className="leading-relaxed text-gray-700">{product.description}</p>
          {product.descriptionHi && (
            <p lang="hi" className="leading-relaxed text-gray-600">
              {product.descriptionHi}
            </p>
          )}
        </div>

        {product.story && (
          <div className="space-y-2 rounded-xl border border-orange-100 bg-white p-4 shadow-xs sm:p-6">
            <h2 className="text-lg font-semibold text-gray-900">🎙️ The Artisan&apos;s Story</h2>
            <p className="leading-relaxed text-gray-700">{product.story}</p>
          </div>
        )}

        {product.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {product.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="bg-gray-100 text-gray-600">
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
    <div className="-m-4 min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 md:-m-8">
      <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Button asChild variant="ghost" className="mb-4 text-sm hover:bg-orange-50 sm:mb-6 sm:text-base">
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
