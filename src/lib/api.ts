import "server-only";
import { NextResponse } from "next/server";
import { allow, clientKey } from "./rate-limit";

export const jsonError = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Returns a 429 response when this client has used up its budget for the action, otherwise null. */
export function limited(req: Request, action: string, limit: number): NextResponse | null {
  return allow(`${action}:${clientKey(req)}`, limit) ? null : jsonError("Too many requests. Please wait a minute.", 429);
}

export const readJson = (req: Request): Promise<Record<string, unknown> | null> =>
  req.json().then((b) => (b && typeof b === "object" ? b : null)).catch(() => null);

export const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export const AI_UNAVAILABLE = "The AI service is unavailable right now. Please try again, or continue without it.";
