import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";
import { jsonError, limited, readJson } from "@/lib/api";
import { createProduct } from "@/lib/store";
import { parseNewProduct } from "@/lib/types";

export async function POST(req: Request) {
  const tooMany = limited(req, "create", 5);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const parsed = parseNewProduct(await readJson(req));
  if (typeof parsed === "string") return jsonError(parsed, 400);

  try {
    const product = await createProduct(parsed, user.uid);
    revalidatePath("/marketplace");
    revalidatePath("/inventory");
    return NextResponse.json({ id: product.id, status: product.status }, { status: 201 });
  } catch (err) {
    console.error("create product failed", err);
    return jsonError("Could not save the product. Please try again.", 500);
  }
}
