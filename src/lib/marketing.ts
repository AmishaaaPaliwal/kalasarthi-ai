// Marketing assistant: AI drafts promotional posts, the artisan approves them before anything goes out.
// Shared by the server and the browser.

import { fairPrice, type Product } from "./types";

export const DRAFT_STATUSES = ["pending", "approved", "posted", "declined"] as const;
export type DraftStatus = (typeof DRAFT_STATUSES)[number];

/** Why the draft was made: the artisan asked, or the assistant noticed something in the shop. */
export type DraftReason = "request" | "new-product" | "low-stock" | "slow-mover";

export const REASON_LABELS: Record<DraftReason, string> = {
  request: "You asked",
  "new-product": "New product, not promoted yet",
  "low-stock": "Only a few left",
  "slow-mover": "No sales in 30 days",
};

export type PostDraft = {
  id: string;
  ownerId: string;
  productId: string;
  productName: string;
  imageUrl: string;
  reason: DraftReason;
  request?: string; // what the artisan said, for "request" drafts
  headline: string;
  caption: string;
  offerPercent?: number; // discount mentioned in the post, if any
  priceAtDraft: number;
  status: DraftStatus;
  createdAt: number;
  decidedAt?: number;
  instagram?: { mediaId: string; permalink?: string };
  note?: string; // e.g. why it was approved without posting
};

/** What the AI writes for one draft. */
export type DraftCopy = {
  productId: string;
  headline: string;
  caption: string;
  offerPercent?: number;
};

export type DraftCheck = { label: string; ok: boolean; detail: string };

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

/**
 * Checks done right before a post goes out, against the product as it is now,
 * so an old draft can't advertise something that is sold out or priced differently.
 */
export function checkDraft(draft: Pick<PostDraft, "priceAtDraft" | "offerPercent">, product: Product | null): DraftCheck[] {
  if (!product) return [{ label: "Product exists", ok: false, detail: "This product was deleted." }];
  const checks: DraftCheck[] = [
    {
      label: "Listed in the marketplace",
      ok: product.status === "published",
      detail: product.status === "published" ? "Buyers can find it." : `It is ${product.status}. Publish it first.`,
    },
    {
      label: "In stock",
      ok: product.stock > 0,
      detail: product.stock > 0 ? `${product.stock} available.` : "Sold out. Add stock before promoting it.",
    },
    {
      label: "Price unchanged",
      ok: product.price === draft.priceAtDraft,
      detail:
        product.price === draft.priceAtDraft
          ? `${rupees(product.price)}, same as in the post.`
          : `The post was written for ${rupees(draft.priceAtDraft)} but the price is now ${rupees(product.price)}. Edit the caption.`,
    },
  ];
  if (draft.offerPercent && product.pricing) {
    const { cost } = fairPrice(product.pricing);
    const offerPrice = Math.round(product.price * (1 - draft.offerPercent / 100));
    checks.push({
      label: "Offer still covers your costs",
      ok: offerPrice >= cost,
      detail:
        offerPrice >= cost
          ? `${draft.offerPercent}% off is ${rupees(offerPrice)}, above your cost of ${rupees(cost)}.`
          : `${draft.offerPercent}% off is ${rupees(offerPrice)}, below your cost of ${rupees(cost)}. Lower the discount.`,
    });
  }
  return checks;
}

export const checksPass = (checks: DraftCheck[]) => checks.every((c) => c.ok);

export type ShopSignal = { product: Product; reason: Exclude<DraftReason, "request"> };

/**
 * Finds products worth promoting: new ones never posted, ones nearly sold out, and ones
 * with no sale in 30 days. At most one suggestion per product, and none that already has a pending draft.
 */
export function findSignals(
  products: Product[],
  lastSaleAt: Map<string, number>,
  pendingProductIds: Set<string>,
  now = Date.now(),
): ShopSignal[] {
  const live = products.filter((p) => p.status === "published" && p.stock > 0 && !pendingProductIds.has(p.id));
  const used = new Set<string>();
  const pick = (reason: ShopSignal["reason"], list: Product[]) =>
    list
      .filter((p) => !used.has(p.id))
      .slice(0, 1)
      .map((product) => {
        used.add(product.id);
        return { product, reason };
      });
  const day = 86_400_000;
  return [
    ...pick(
      "new-product",
      live.filter((p) => !p.instagram && now - p.createdAt < 14 * day).sort((a, b) => b.createdAt - a.createdAt),
    ),
    ...pick("low-stock", live.filter((p) => p.stock <= 2).sort((a, b) => a.stock - b.stock)),
    ...pick(
      "slow-mover",
      live
        .filter((p) => now - (lastSaleAt.get(p.id) ?? p.createdAt) > 30 * day)
        .sort((a, b) => (lastSaleAt.get(a.id) ?? a.createdAt) - (lastSaleAt.get(b.id) ?? b.createdAt)),
    ),
  ];
}
