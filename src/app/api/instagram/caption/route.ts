import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { aiFailure, jsonError, limited, readJson, text } from "@/lib/api";
import { writeInstagramCaption } from "@/lib/gemini";
import { getProduct } from "@/lib/store";

// AI calls can try several models; give them time before the platform cuts them off.
export const maxDuration = 60;

export async function POST(req: Request) {
  const tooMany = limited(req, "caption", 10);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = await readJson(req);
  const product = await getProduct(text(body?.productId, 80));
  if (!product || product.ownerId !== user.uid) return jsonError("Product not found.", 404);
  const language = body?.language === "hi" || body?.language === "both" ? body.language : "en";

  try {
    const caption = await writeInstagramCaption({ ...product, language });
    return NextResponse.json({ caption });
  } catch (err) {
    return aiFailure(err);
  }
}
