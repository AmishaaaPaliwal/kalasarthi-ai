import { NextResponse } from "next/server";
import { jsonError, limited } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/auth/config";
import { demoLoginEnabled, demoSessionValue, sessionCookieOptions } from "@/lib/auth/session";

/** Signs in to the shared demo account, which owns the sample products and khata. */
export async function POST(req: Request) {
  const tooMany = limited(req, "login", 10);
  if (tooMany) return tooMany;
  if (!demoLoginEnabled()) return jsonError("The demo account is turned off.", 403);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, demoSessionValue(), sessionCookieOptions);
  return res;
}
