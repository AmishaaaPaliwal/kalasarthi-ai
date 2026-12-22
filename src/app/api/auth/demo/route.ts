import { NextResponse } from "next/server";
import { jsonError, limited } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/auth/config";
import { demoLoginEnabled, demoSessionValue, sessionCookieOptions } from "@/lib/auth/session";

/** Only same-site paths, so this can't be used to send people elsewhere. */
const safeNext = (v: unknown) => (typeof v === "string" && v.startsWith("/") && !v.startsWith("//") ? v : "/");

/** Where to go after sign-in: the form's `next` field, else the `next` in the login page's URL. */
async function nextPath(req: Request): Promise<string> {
  const form = await req.formData().catch(() => null);
  const field = form?.get("next");
  if (typeof field === "string" && field) return safeNext(field);
  const referer = req.headers.get("referer");
  if (!referer) return "/";
  try {
    return safeNext(new URL(referer).searchParams.get("next"));
  } catch {
    return "/";
  }
}

/**
 * Signs in to the shared demo account, which owns the sample products and khata.
 * Works as a plain HTML form post (redirects back into the app) and as a fetch (returns JSON).
 */
export async function POST(req: Request) {
  const tooMany = limited(req, "login", 10);
  if (tooMany) return tooMany;
  if (!demoLoginEnabled()) return jsonError("The demo account is turned off.", 403);

  const isForm = (req.headers.get("content-type") ?? "").includes("form");
  const res = isForm
    ? NextResponse.redirect(new URL(await nextPath(req), req.url), 303)
    : NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, demoSessionValue(), sessionCookieOptions);
  return res;
}
