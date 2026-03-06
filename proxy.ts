import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

const PUBLIC_PATHS = ["/login", "/unauthorized"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Redirect root to /certificates
  if (pathname === "/") {
    return NextResponse.redirect(new URL("/certificates", request.url));
  }

  // Allow public paths and Next.js internals through
  const isPublic =
    PUBLIC_PATHS.some((p) => pathname.startsWith(p)) ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon");

  if (isPublic) {
    return NextResponse.next();
  }

  // Check for a Better Auth session cookie
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all paths except static files (_next/static, _next/image, favicon)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
