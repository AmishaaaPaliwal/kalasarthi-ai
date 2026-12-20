import { NextResponse } from "next/server";
import { AI_UNAVAILABLE, jsonError, limited, readJson } from "@/lib/api";
import { enhanceProductImage, parseDataUrl } from "@/lib/gemini";
import { IMAGE_MAX_BYTES } from "@/lib/types";

// Image generation can take a while.
export const maxDuration = 60;

export async function POST(req: Request) {
  const tooMany = limited(req, "enhance-image", 5);
  if (tooMany) return tooMany;

  const body = await readJson(req);
  const image = parseDataUrl(body?.imageUrl);
  if (!body || !image) return jsonError("Please add a product photo first.", 400);
  if ((body.imageUrl as string).length > IMAGE_MAX_BYTES) return jsonError("The photo is too large.", 413);

  try {
    return NextResponse.json({ imageUrl: await enhanceProductImage(image) });
  } catch (err) {
    console.error("enhance-image failed", err);
    return jsonError(AI_UNAVAILABLE, 502);
  }
}
