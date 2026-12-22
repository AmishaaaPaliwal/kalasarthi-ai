import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { aiFailure, jsonError, limited, readJson, text } from "@/lib/api";
import { parseDataUrl, writeProductCopy } from "@/lib/gemini";
import { IMAGE_MAX_BYTES } from "@/lib/types";

// AI calls can try several models; give them time before the platform cuts them off.
export const maxDuration = 60;

export async function POST(req: Request) {
  const tooMany = limited(req, "describe", 10);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = await readJson(req);
  const image = parseDataUrl(body?.imageUrl);
  if (!body || !image) return jsonError("Please add a product photo first.", 400);
  if ((body.imageUrl as string).length > IMAGE_MAX_BYTES) return jsonError("The photo is too large.", 413);

  try {
    const copy = await writeProductCopy({
      image,
      story: text(body.story, 5000),
      craft: text(body.craft, 80),
      region: text(body.region, 80),
      artisanName: text(body.artisanName, 80),
    });
    return NextResponse.json(copy);
  } catch (err) {
    return aiFailure(err);
  }
}
