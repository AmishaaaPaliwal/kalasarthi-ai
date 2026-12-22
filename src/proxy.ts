import { NextResponse, type NextRequest } from "next/server";
import { authEnabled, PROTECTED_PATHS, SESSION_COOKIE } from "@/lib/auth/config";

/**
 * Sends visitors without a session to the login page. This only checks that a cookie exists;
 * pages and API routes verify it properly on the server.
 */
export function proxy(req: NextRequest) {
  if (!authEnabled) return NextResponse.next();
  const { pathname, search } = req.nextUrl;
  if (!PROTECTED_PATHS.includes(pathname) || req.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const login = new URL("/login", req.url);
  if (pathname !== "/") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/", "/smart-product-creator", "/inventory", "/digital-khata", "/yojana-mitra", "/marketing"],
};
