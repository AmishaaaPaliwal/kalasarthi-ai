import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { aiFailure, jsonError, limited, readJson, text } from "@/lib/api";
import { writePromotions, type PromoProduct } from "@/lib/gemini";
import { defaultCaption } from "@/lib/instagram-caption";
import { listEntries } from "@/lib/khata-store";
import { findSignals, REASON_LABELS, type DraftCopy, type DraftReason, type PostDraft } from "@/lib/marketing";
import { createDrafts, listDrafts } from "@/lib/marketing-store";
import { listProducts } from "@/lib/store";
import type { Product } from "@/lib/types";

// AI calls can try several models; give them time before the platform cuts them off.
export const maxDuration = 60;

const toPromo = (p: Product, why?: string): PromoProduct => ({
  id: p.id,
  name: p.name,
  price: p.price,
  stock: p.stock,
  craft: p.craft,
  region: p.region,
  artisanName: p.artisanName,
  description: p.description,
  tags: p.tags,
  ...(why ? { why } : {}),
});

/** Without AI: the product whose name shares the most words with the request. */
function guessProduct(request: string, products: Product[]): Product | null {
  const words = request.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2);
  const scored = products
    .map((p) => ({ p, score: words.filter((w) => `${p.name} ${p.craft} ${p.category} ${p.tags.join(" ")}`.toLowerCase().includes(w)).length }))
    .sort((a, b) => b.score - a.score);
  return scored[0]?.score ? scored[0].p : null;
}

/**
 * Creates post drafts for the approval inbox: from the artisan's own request,
 * or (suggest: true) from what the assistant notices in the shop and khata.
 */
export async function POST(req: Request) {
  const tooMany = limited(req, "marketing", 10);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = await readJson(req);
  const request = text(body?.request, 300).trim();
  const suggest = body?.suggest === true;
  const language = body?.language === "hi" || body?.language === "both" ? body.language : "en";
  if (!request && !suggest) return jsonError("Say or type what you'd like to promote.", 400);

  const products = await listProducts({ ownerId: user.uid, status: "published" });
  if (!products.length) return jsonError("Publish a product first, then I can promote it.", 409);
  const byId = new Map(products.map((p) => [p.id, p]));

  let copies: (DraftCopy & { reason: DraftReason })[];
  let usedAi = true;

  if (suggest) {
    const [entries, drafts] = await Promise.all([listEntries(user.uid), listDrafts(user.uid)]);
    const lastSaleAt = new Map<string, number>();
    for (const e of entries) {
      if (e.type === "sale" && e.productId) lastSaleAt.set(e.productId, Math.max(lastSaleAt.get(e.productId) ?? 0, Date.parse(e.date)));
    }
    const pending = new Set(drafts.filter((d) => d.status === "pending").map((d) => d.productId));
    const signals = findSignals(products, lastSaleAt, pending);
    if (!signals.length) {
      return NextResponse.json({ drafts: [], message: "Nothing new to promote right now. Every live product already has a draft or is selling well." });
    }
    const reasonOf = new Map(signals.map((s) => [s.product.id, s.reason]));
    try {
      const written = await writePromotions({
        products: signals.map((s) => toPromo(s.product, REASON_LABELS[s.reason])),
        language,
      });
      copies = written.map((c) => ({ ...c, reason: reasonOf.get(c.productId)! }));
    } catch {
      // The assistant still works without AI, with a plain caption built from the listing.
      usedAi = false;
      copies = signals.map((s) => ({
        productId: s.product.id,
        headline: `${s.product.name}: ${REASON_LABELS[s.reason].toLowerCase()}`,
        caption: defaultCaption(s.product),
        reason: s.reason,
      }));
    }
  } else {
    try {
      const written = await writePromotions({ products: products.map((p) => toPromo(p)), request, language });
      copies = written.map((c) => ({ ...c, reason: "request" as const }));
    } catch (err) {
      const product = guessProduct(request, products);
      if (!product) return aiFailure(err);
      usedAi = false;
      copies = [{ productId: product.id, headline: request.slice(0, 80), caption: defaultCaption(product), reason: "request" }];
    }
  }

  const drafts = await createDrafts(
    copies.map((c): Omit<PostDraft, "id" | "createdAt" | "status"> => {
      const p = byId.get(c.productId)!;
      return {
        ownerId: user.uid,
        productId: p.id,
        productName: p.name,
        imageUrl: p.imageUrl.startsWith("data:") ? `/api/products/${p.id}/image` : p.imageUrl,
        reason: c.reason,
        ...(c.reason === "request" ? { request } : {}),
        headline: c.headline || p.name,
        caption: c.caption,
        ...(c.offerPercent ? { offerPercent: c.offerPercent } : {}),
        priceAtDraft: p.price,
      };
    }),
  );
  revalidatePath("/marketing");
  return NextResponse.json(
    {
      drafts,
      ...(usedAi ? {} : { message: "The AI is busy, so I used a simple caption from your listing. You can edit it before approving." }),
    },
    { status: 201 },
  );
}
