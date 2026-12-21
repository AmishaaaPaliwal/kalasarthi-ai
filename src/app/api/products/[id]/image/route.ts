import { getProduct } from "@/lib/store";

/**
 * Serves a published product's photo as a real image file, so services that need a public
 * image link (like Instagram) can fetch photos that are stored inline as data URLs.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/products/[id]/image">) {
  const { id } = await ctx.params;
  const product = await getProduct(id);
  if (!product || product.status !== "published") return new Response("Not found", { status: 404 });

  const m = product.imageUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!m) return Response.redirect(product.imageUrl, 302);
  return new Response(Buffer.from(m[2], "base64"), {
    headers: {
      "Content-Type": m[1],
      "Cache-Control": "public, max-age=3600",
    },
  });
}
