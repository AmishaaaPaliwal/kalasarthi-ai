import { NextResponse } from "next/server";
import { jsonError, limited, readJson, text } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/auth/config";
import { createFirebaseSession, sessionCookieOptions } from "@/lib/auth/session";

/** Exchanges a fresh Firebase ID token for an httpOnly session cookie. */
export async function POST(req: Request) {
  const tooMany = limited(req, "login", 10);
  if (tooMany) return tooMany;

  const idToken = text((await readJson(req))?.idToken, 5000);
  if (!idToken) return jsonError("Missing sign-in token.", 400);
  try {
    const session = await createFirebaseSession(idToken);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, session, sessionCookieOptions);
    return res;
  } catch (err) {
    console.error("create session failed", err);
    return jsonError("Couldn't sign you in. Please try again.", 401);
  }
}

/** Signs out. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return res;
}
