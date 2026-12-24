import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

/**
 * Edge-safe auth config (no Prisma / Node APIs) — used by middleware.
 * The full config in `auth.ts` extends this with the DB adapter and
 * the dev-only demo provider.
 */
export const authConfig = {
  providers: [Google],
  session: { strategy: "jwt" },
  // errors land on /signin too, so a failed attempt can simply be retried
  pages: { signIn: "/signin", error: "/signin" },
  trustHost: true,
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role ?? "USER";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as string) ?? "USER";
      }
      return session;
    },
    redirect({ url, baseUrl }) {
      // Only allow same-origin redirects (prevents open redirect)
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      try {
        if (new URL(url).origin === baseUrl) return url;
      } catch {
        /* ignore malformed */
      }
      return `${baseUrl}/projects`;
    },
  },
} satisfies NextAuthConfig;
