import { authConfig } from "@/auth.config";
import { AUTH_ROUTES, DEFAULT_LOGIN_REDIRECT, isPublicRoute } from "@/routes";
import NextAuth from "next-auth";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const isAuthenticated = !!req.auth;
  const path = nextUrl.pathname;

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
