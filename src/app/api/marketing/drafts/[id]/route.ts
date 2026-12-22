import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { jsonError, limited, readJson, text } from "@/lib/api";
import { InstagramError, instagramConfigured, postPhoto, publicImageUrl } from "@/lib/instagram";
import { checkDraft, checksPass } from "@/lib/marketing";
import { getDraft, updateDraft } from "@/lib/marketing-store";
import { getProduct, updateProduct } from "@/lib/store";

export const maxDuration = 60;

/**
 * Acts on one draft in the approval inbox.
 * - edit: save a new caption
 * - decline: move it to history without posting
 * - approve: re-check the product as it is now, then post to Instagram (or mark it ready to share)
 */
export async function POST(req: Request, ctx: RouteContext<"/api/marketing/drafts/[id]">) {
  const tooMany = limited(req, "marketing-action", 20);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await ctx.params;
  const draft = await getDraft(id, user.uid);
  if (!draft) return jsonError("Draft not found.", 404);
  if (draft.status !== "pending") return jsonError("This draft was already handled.", 409);

  const body = await readJson(req);
  const action = body?.action;
  const caption = text(body?.caption, 2200).trim() || draft.caption;

  if (action === "edit") {
    await updateDraft(id, { caption });
    revalidatePath("/marketing");
    return NextResponse.json({ ok: true });
  }
  if (action === "decline") {
    await updateDraft(id, { status: "declined", decidedAt: Date.now(), caption });
    revalidatePath("/marketing");
    return NextResponse.json({ ok: true });
  }
  if (action !== "approve") return jsonError("Unknown action.", 400);

  const product = await getProduct(draft.productId);
  const checks = checkDraft(draft, product && product.ownerId === user.uid ? product : null);
  if (!checksPass(checks)) {
    return NextResponse.json({ error: checks.find((c) => !c.ok)!.detail, checks }, { status: 409 });
  }

  if (!instagramConfigured()) {
    await updateDraft(id, {
      status: "approved",
      decidedAt: Date.now(),
      caption,
      note: "Approved. Instagram isn't connected, so share it with the copy and download buttons.",
    });
    revalidatePath("/marketing");
    return NextResponse.json({ ok: true, posted: false });
  }

  const imageUrl = publicImageUrl(req, product!.id, product!.imageUrl);
  if (!imageUrl) return jsonError("Instagram only accepts JPEG photos. Re-upload the product photo.", 422);
  try {
    const { mediaId, permalink } = await postPhoto(imageUrl, caption);
    const instagram = { mediaId, ...(permalink ? { permalink } : {}) };
    await updateDraft(id, { status: "posted", decidedAt: Date.now(), caption, instagram });
    await updateProduct(product!.id, { instagram: { ...instagram, postedAt: Date.now() } }, user.uid);
    revalidatePath("/marketing");
    return NextResponse.json({ ok: true, posted: true, permalink });
  } catch (err) {
    if (err instanceof InstagramError) return jsonError(err.message, err.status);
    console.error("marketing post failed", err);
    return jsonError("Could not post to Instagram. Please try again.", 502);
  }
}
