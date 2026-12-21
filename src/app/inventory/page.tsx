import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { InventoryView } from "@/components/inventory/InventoryView";
import { Skeleton } from "@/components/ui/skeleton";
import { getUser } from "@/lib/auth/session";
import { instagramConfigured } from "@/lib/instagram";
import { listProducts } from "@/lib/store";
import { STATUSES, type ProductStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Inventory" };

async function Inventory({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const user = await getUser();
  if (!user) redirect("/login?next=/inventory");
  const [params, products] = await Promise.all([searchParams, listProducts({ ownerId: user.uid })]);
  const tab = (STATUSES as readonly string[]).includes(params.tab as string) ? (params.tab as ProductStatus) : "published";
  const open = typeof params.open === "string" ? params.open : null;
  return <InventoryView key={`${tab}-${open}`} initialProducts={products} initialTab={tab} initialOpen={open} instagramConnected={instagramConfigured()} />;
}

export default function InventoryPage(props: PageProps<"/inventory">) {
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
      <Inventory searchParams={props.searchParams} />
    </Suspense>
  );
}
