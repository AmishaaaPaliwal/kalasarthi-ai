import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { KhataView } from "@/components/khata/KhataView";
import { Skeleton } from "@/components/ui/skeleton";
import { listEntries } from "@/lib/khata-store";
import { listProducts } from "@/lib/store";

export const metadata: Metadata = { title: "Digital Khata" };

async function Khata() {
  await connection();
  const [entries, products] = await Promise.all([listEntries(), listProducts()]);
  const forSale = products
    .filter((p) => p.status !== "archived")
    .map((p) => ({ id: p.id, name: p.name, price: p.price, stock: p.stock }));
  return <KhataView entries={entries} products={forSale} />;
}

export default function DigitalKhataPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6">
          <Skeleton className="h-16 w-80" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      }
    >
      <Khata />
    </Suspense>
  );
}
