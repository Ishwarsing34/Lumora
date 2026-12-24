import { authConfig } from "@/auth.config";
import { canonicalRedirect } from "@/lib/auth-flow";
import { AUTH_ROUTES, DEFAULT_LOGIN_REDIRECT, isPublicRoute } from "@/routes";
import NextAuth from "next-auth";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const isAuthenticated = !!req.auth;
  const path = nextUrl.pathname;

  if (!path.startsWith("/api")) {
    // read the Host header: nextUrl is already rewritten to AUTH_URL
    const canonical = canonicalRedirect({
      host: req.headers.get("host"),
      path: path + nextUrl.search,
      authUrl: process.env.AUTH_URL,
      isProduction: process.env.VERCEL_ENV === "production",
    });
    if (canonical) return NextResponse.redirect(canonical);
  }

  // API routes enforce their own auth; public pages are always reachable
  if (path.startsWith("/api") || isPublicRoute(path)) {
    return NextResponse.next();
  }

  const isAuthRoute = AUTH_ROUTES.includes(path);
  if (isAuthRoute) {
    return isAuthenticated
      ? NextResponse.redirect(new URL(DEFAULT_LOGIN_REDIRECT, nextUrl))
      : NextResponse.next();
  }

  if (!isAuthenticated) {
    const url = new URL("/signin", nextUrl);
    url.searchParams.set("callbackUrl", path + nextUrl.search);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
});

export const config = {
  // Skip static files, Next internals and the public tracking endpoints
  matcher: ["/((?!_next|api/track|.*\\.[\\w]+$).*)"],
};
