import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { MarketplaceView } from "@/components/marketplace/MarketplaceView";
import { Skeleton } from "@/components/ui/skeleton";
import { listProducts } from "@/lib/store";

export const metadata: Metadata = { title: "Artisan Marketplace" };

async function Marketplace() {
  await connection(); // listings change at runtime, so read them per request
  const products = await listProducts();
  const now = new Date().getTime(); // per request, after connection()
  return <MarketplaceView products={products} now={now} />;
}

function MarketplaceSkeleton() {
  return (
    <div className="-m-4 min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 md:-m-8">
      <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-8 text-center sm:mb-12">
          <Skeleton className="mx-auto mb-4 h-8 w-48 sm:h-10 sm:w-64 lg:h-12 lg:w-80" />
          <Skeleton className="mx-auto h-4 w-64 sm:h-5 sm:w-80 lg:h-6 lg:w-96" />
        </div>
        <div className="mb-6 space-y-3 sm:mb-8 sm:space-y-4">
          <Skeleton className="h-12 w-full" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="space-y-3 rounded-lg bg-white p-3 shadow-xs sm:space-y-4 sm:p-4">
              <Skeleton className="aspect-square w-full rounded-lg" />
              <Skeleton className="h-4 w-3/4 sm:h-5" />
              <Skeleton className="h-3 w-full sm:h-4" />
              <Skeleton className="h-6 w-1/2 sm:h-8" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={<MarketplaceSkeleton />}>
      <Marketplace />
    </Suspense>
  );
}
