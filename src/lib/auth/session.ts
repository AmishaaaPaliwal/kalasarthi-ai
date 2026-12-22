import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { firestore } from "../firebase";
import { authEnabled, DEMO_NAME, DEMO_UID, SESSION_COOKIE, SESSION_DAYS } from "./config";

/**
 * Firebase Admin Auth, loaded only when a real account is used. Keeping it out of the
 * demo and AI code paths means those keep working even if this module can't load.
 */
async function adminAuth() {
  const { getAuth } = await import("firebase-admin/auth");
  return getAuth();
}

export type User = { uid: string; name: string; email?: string; demo: boolean };

/** Whether the demo account can be used. Set DEMO_LOGIN=off to turn it off. */
export const demoLoginEnabled = () => process.env.DEMO_LOGIN !== "off";

function secret() {
  // Prefer AUTH_SECRET. Without it, derive one from the Firebase key so it's still private when Firebase is set up.
  return process.env.AUTH_SECRET || createHash("sha256").update(`kalasarthi:${process.env.FIREBASE_PRIVATE_KEY ?? "demo"}`).digest("hex");
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function demoSessionValue(): string {
  const payload = Buffer.from(JSON.stringify({ uid: DEMO_UID, exp: Date.now() + SESSION_DAYS * 86_400_000 })).toString("base64url");
  return `demo.${payload}.${sign(payload)}`;
}

function readDemoSession(value: string): User | null {
  const [, payload, signature] = value.split(".");
  if (!payload || !signature || !demoLoginEnabled()) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { exp: number };
  return exp > Date.now() ? DEMO_USER : null;
}

/** Turns a Firebase ID token from the browser into a long-lived session cookie value. */
export async function createFirebaseSession(idToken: string): Promise<string> {
  if (!firestore()) throw new Error("Firebase Admin is not configured.");
  const auth = await adminAuth();
  const decoded = await auth.verifyIdToken(idToken);
  // Only accept a fresh sign-in, so a stolen old token can't be swapped for a session.
  if (Date.now() / 1000 - decoded.auth_time > 5 * 60) throw new Error("Sign-in is too old. Please sign in again.");
  return auth.createSessionCookie(idToken, { expiresIn: SESSION_DAYS * 86_400_000 });
}

const DEMO_USER: User = { uid: DEMO_UID, name: DEMO_NAME, demo: true };

/** The signed-in artisan, or null. While sign-in is off, everyone is the demo artisan. */
export async function getUser(): Promise<User | null> {
  if (!authEnabled) return DEMO_USER;
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  if (value.startsWith("demo.")) return readDemoSession(value);
  if (!firestore()) return null;
  try {
    const t = await (await adminAuth()).verifySessionCookie(value);
    return { uid: t.uid, name: (t.name as string) || t.email?.split("@")[0] || "Artisan", email: t.email, demo: false };
  } catch {
    return null;
  }
}

/** For route handlers: the user, or a 401 response to return. */
export async function requireUser(): Promise<User | NextResponse> {
  const user = await getUser();
  return user ?? NextResponse.json({ error: "Please sign in again." }, { status: 401 });
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_DAYS * 86_400,
};
