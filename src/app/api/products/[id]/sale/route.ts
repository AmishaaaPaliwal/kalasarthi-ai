import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";
import { jsonError, limited, readJson } from "@/lib/api";
import { parseKhataEntry } from "@/lib/khata";
import { recordProductSale } from "@/lib/khata-store";

/** Records a sale of this product: stock goes down and the sale lands in the Digital Khata. */
export async function POST(req: Request, ctx: RouteContext<"/api/products/[id]/sale">) {
  const tooMany = limited(req, "sale", 30);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await ctx.params;
  const input = parseKhataEntry({ ...(await readJson(req)), type: "sale" });
  if (typeof input === "string") return jsonError(input, 400);

  try {
    const result = await recordProductSale(id, {
      amount: input.amount,
      category: input.category,
      note: input.note,
      date: input.date,
      quantity: input.quantity,
    }, user.uid);
    if (result === "not-found") return jsonError("Product not found.", 404);
    if (result === "no-stock") return jsonError("Not enough stock for this sale. Update the stock first.", 409);
    for (const path of ["/inventory", "/marketplace", "/digital-khata", "/"]) revalidatePath(path);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error("record sale failed", err);
    return jsonError("Could not record the sale. Please try again.", 500);
  }
}
