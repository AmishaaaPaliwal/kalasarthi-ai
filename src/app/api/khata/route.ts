import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";
import { jsonError, limited, readJson } from "@/lib/api";
import { parseKhataEntry } from "@/lib/khata";
import { addEntry } from "@/lib/khata-store";

export async function POST(req: Request) {
  const tooMany = limited(req, "khata", 30);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const input = parseKhataEntry(await readJson(req));
  if (typeof input === "string") return jsonError(input, 400);
  // Product sales go through /api/products/[id]/sale so stock stays right.
  delete input.productId;

  try {
    const entry = await addEntry(input, user.uid);
    revalidatePath("/digital-khata");
    return NextResponse.json(entry, { status: 201 });
  } catch (err) {
    console.error("add khata entry failed", err);
    return jsonError("Could not save the entry. Please try again.", 500);
  }
}
