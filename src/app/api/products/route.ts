import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { allow, clientKey } from "@/lib/rate-limit";
import { createProduct } from "@/lib/store";
import { parseNewProduct } from "@/lib/types";

export async function POST(req: Request) {
  if (!allow(`create:${clientKey(req)}`, 5)) {
    return NextResponse.json({ error: "Too many listings at once. Please wait a minute." }, { status: 429 });
  }

  const parsed = parseNewProduct(await req.json().catch(() => null));
  if (typeof parsed === "string") return NextResponse.json({ error: parsed }, { status: 400 });

  try {
    const product = await createProduct(parsed);
    revalidatePath("/");
    return NextResponse.json({ id: product.id }, { status: 201 });
  } catch (err) {
    console.error("create product failed", err);
    return NextResponse.json({ error: "Could not save the listing. Please try again." }, { status: 500 });
  }
}
