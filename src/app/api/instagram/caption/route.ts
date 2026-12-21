import { NextResponse } from "next/server";
import { aiFailure, jsonError, limited, readJson, text } from "@/lib/api";
import { writeInstagramCaption } from "@/lib/gemini";
import { getProduct } from "@/lib/store";

export async function POST(req: Request) {
  const tooMany = limited(req, "caption", 10);
  if (tooMany) return tooMany;

  const body = await readJson(req);
  const product = await getProduct(text(body?.productId, 80));
  if (!product) return jsonError("Product not found.", 404);
  const language = body?.language === "hi" || body?.language === "both" ? body.language : "en";

  try {
    const caption = await writeInstagramCaption({ ...product, language });
    return NextResponse.json({ caption });
  } catch (err) {
    return aiFailure(err);
  }
}
