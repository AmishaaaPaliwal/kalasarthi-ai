import { NextResponse } from "next/server";
import { writeProductCopy } from "@/lib/gemini";
import { allow, clientKey } from "@/lib/rate-limit";
import { IMAGE_MAX_BYTES } from "@/lib/types";

export async function POST(req: Request) {
  if (!allow(clientKey(req))) {
    return NextResponse.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const imageUrl: unknown = body?.imageUrl;
  const match = typeof imageUrl === "string" && imageUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!match) return NextResponse.json({ error: "Please add a product photo first." }, { status: 400 });
  if (imageUrl.length > IMAGE_MAX_BYTES)
    return NextResponse.json({ error: "The photo is too large." }, { status: 413 });

  const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

  try {
    const copy = await writeProductCopy({
      mimeType: match[1],
      imageBase64: match[2],
      notes: text(body.notes, 1000),
      craft: text(body.craft, 80),
      region: text(body.region, 80),
      artisanName: text(body.artisanName, 80),
    });
    return NextResponse.json(copy);
  } catch (err) {
    console.error("describe failed", err);
    return NextResponse.json(
      { error: "The AI writer is unavailable right now. You can still write the description yourself." },
      { status: 502 },
    );
  }
}
