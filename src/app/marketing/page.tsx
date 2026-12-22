import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AiSetupNotice } from "@/components/AiSetupNotice";
import { MarketingView, type InboxDraft } from "@/components/marketing/MarketingView";
import { Skeleton } from "@/components/ui/skeleton";
import { getUser } from "@/lib/auth/session";
import { instagramConfigured } from "@/lib/instagram";
import { checkDraft } from "@/lib/marketing";
import { listDrafts } from "@/lib/marketing-store";
import { listProducts } from "@/lib/store";

export const metadata: Metadata = { title: "Marketing assistant" };

async function Marketing() {
  await connection();
  const user = await getUser();
  if (!user) redirect("/login?next=/marketing");
  const [drafts, products] = await Promise.all([listDrafts(user.uid), listProducts({ ownerId: user.uid })]);
  const byId = new Map(products.map((p) => [p.id, p]));
  // Every pending draft is checked against the product as it is right now.
  const withChecks: InboxDraft[] = drafts.map((d) => ({
    ...d,
    checks: d.status === "pending" ? checkDraft(d, byId.get(d.productId) ?? null) : [],
  }));
  return <MarketingView drafts={withChecks} instagramConnected={instagramConfigured()} />;
}

export default function MarketingPage() {
  return (
    <>
      <AiSetupNotice />
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl space-y-6">
            <Skeleton className="h-20 w-96" />
            <Skeleton className="h-48 rounded-3xl" />
            <Skeleton className="h-96 rounded-3xl" />
          </div>
        }
      >
        <Marketing />
      </Suspense>
    </>
  );
}
