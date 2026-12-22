import { connection, NextResponse } from "next/server";
import { geminiKey } from "@/lib/ai-key";
import { usableModels } from "@/lib/gemini";

/** Which Gemini models the app will use with the configured key. Never returns the key itself. */
export async function GET() {
  await connection(); // read the key at request time, not at build time
  const key = geminiKey();
  if (!key) return NextResponse.json({ configured: false });
  try {
    const [text, image] = await Promise.all([usableModels("text"), usableModels("image")]);
    return NextResponse.json({ configured: true, keyVariable: key.name, textModels: text, imageModels: image });
  } catch {
    return NextResponse.json({ configured: true, keyVariable: key.name, error: "Couldn't list models." }, { status: 502 });
  }
}
