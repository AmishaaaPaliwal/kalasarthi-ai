import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { jsonError, limited, readJson, text } from "@/lib/api";
import { AiError, readKhataEntry } from "@/lib/gemini";
import { EXPENSE_CATEGORIES, guessKhataDraft, SALE_CATEGORIES } from "@/lib/khata";

/** Turns a spoken sentence into a ledger entry for the artisan to confirm. Falls back to simple rules without AI. */
// AI calls can try several models; give them time before the platform cuts them off.
export const maxDuration = 60;

export async function POST(req: Request) {
  const tooMany = limited(req, "khata-parse", 15);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const sentence = text((await readJson(req))?.text, 400).trim();
  if (!sentence) return jsonError("Say or type what you sold or spent.", 400);

  try {
    const draft = await readKhataEntry(sentence, { sale: SALE_CATEGORIES, expense: EXPENSE_CATEGORIES });
    return NextResponse.json({ draft, source: "ai" });
  } catch (err) {
    const draft = guessKhataDraft(sentence);
    if (draft) return NextResponse.json({ draft, source: "rules" });
    const message = err instanceof AiError && err.status === 422 ? err.message : "I couldn't find an amount. Please include the price, like “sold 2 vases for 1500”.";
    return jsonError(message, 422);
  }
}
