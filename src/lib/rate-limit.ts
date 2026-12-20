import "server-only";

const hits = new Map<string, number[]>();

/**
 * Small per-instance limiter to stop casual abuse of the AI endpoint.
 * Serverless instances don't share memory, so this is a guard, not a quota.
 */
export function allow(key: string, limit = 10, windowMs = 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export function clientKey(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
