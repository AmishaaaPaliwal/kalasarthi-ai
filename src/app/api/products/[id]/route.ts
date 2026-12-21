import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";
import { jsonError, limited, readJson } from "@/lib/api";
import { updateProduct } from "@/lib/store";
import { parseProductUpdate } from "@/lib/types";

export async function PATCH(req: Request, ctx: RouteContext<"/api/products/[id]">) {
  const tooMany = limited(req, "update", 30);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await ctx.params;
  const update = parseProductUpdate(await readJson(req));
  if (typeof update === "string") return jsonError(update, 400);

  try {
    const product = await updateProduct(id, update, user.uid);
    if (!product) return jsonError("Product not found.", 404);
    revalidatePath("/marketplace");
    revalidatePath("/inventory");
    return NextResponse.json(product);
  } catch (err) {
    console.error("update product failed", err);
    return jsonError("Could not update the product. Please try again.", 500);
  }
}
