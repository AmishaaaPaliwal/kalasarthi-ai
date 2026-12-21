import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";
import { jsonError, limited, readJson, text } from "@/lib/api";
import { InstagramError, instagramConfigured, postPhoto } from "@/lib/instagram";
import { getProduct, updateProduct } from "@/lib/store";

export const maxDuration = 60;

/** A public JPEG link to the product photo that Instagram's servers can download. */
function publicImageUrl(req: Request, id: string, imageUrl: string) {
  if (/^https?:\/\//.test(imageUrl)) {
    const url = new URL(imageUrl);
    if (url.hostname === "images.unsplash.com") url.searchParams.set("fm", "jpg");
    return url.toString();
  }
  if (!imageUrl.startsWith("data:image/jpeg")) return null;
  const origin = process.env.PUBLIC_APP_URL?.replace(/\/$/, "") || new URL(req.url).origin;
  return `${origin}/api/products/${id}/image`;
}

export async function POST(req: Request, ctx: RouteContext<"/api/products/[id]/instagram">) {
  const tooMany = limited(req, "instagram", 5);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;
  if (!instagramConfigured()) {
    return jsonError("Instagram isn't connected yet. Use the share kit, or add the Instagram keys on the server.", 501);
  }

  const { id } = await ctx.params;
  const caption = text((await readJson(req))?.caption, 2200).trim();
  if (!caption) return jsonError("Please write a caption first.", 400);

  const product = await getProduct(id);
  if (!product || product.ownerId !== user.uid) return jsonError("Product not found.", 404);
  if (product.status !== "published") return jsonError("Publish the product before posting it to Instagram.", 409);

  const imageUrl = publicImageUrl(req, id, product.imageUrl);
  if (!imageUrl) return jsonError("Instagram only accepts JPEG photos. Re-upload the photo and try again.", 422);
  if (/^https?:\/\/(localhost|127\.0\.0\.1)/.test(imageUrl)) {
    return jsonError("Instagram can't download photos from localhost. Post from the deployed site instead.", 422);
  }

  try {
    const { mediaId, permalink } = await postPhoto(imageUrl, caption);
    const instagram = { mediaId, postedAt: Date.now(), ...(permalink ? { permalink } : {}) };
    const updated = await updateProduct(id, { instagram }, user.uid);
    revalidatePath("/inventory");
    return NextResponse.json({ product: updated, instagram });
  } catch (err) {
    if (err instanceof InstagramError) return jsonError(err.message, err.status);
    console.error("instagram post failed", err);
    return jsonError("Could not post to Instagram. Please try again.", 502);
  }
}
