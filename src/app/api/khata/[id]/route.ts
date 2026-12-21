import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";
import { jsonError, limited } from "@/lib/api";
import { deleteEntry } from "@/lib/khata-store";

export async function DELETE(req: Request, ctx: RouteContext<"/api/khata/[id]">) {
  const tooMany = limited(req, "khata", 30);
  if (tooMany) return tooMany;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await ctx.params;
  try {
    if (!(await deleteEntry(id, user.uid))) return jsonError("Entry not found.", 404);
    revalidatePath("/digital-khata");
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("delete khata entry failed", err);
    return jsonError("Could not delete the entry. Please try again.", 500);
  }
}
