import { authConfig } from "@/auth.config";
import db from "@/lib/db";
import { env } from "@/lib/env";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { DefaultSession } from "next-auth";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import type { Provider } from "next-auth/providers";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role?: string;
    };
  }
  interface User {
    role?: string;
  }
}

export const DEMO_USER_EMAIL = "demo@weblytics.local";

const providers: Provider[] = [
  Google({
    clientId: env.AUTH_GOOGLE_ID,
    clientSecret: env.AUTH_GOOGLE_SECRET,
  }),
];

if (env.demoLoginEnabled) {
  providers.push(
    Credentials({
      id: "demo",
      name: "Demo account",
      credentials: {},
      async authorize() {
        const user = await db.user.upsert({
          where: { email: DEMO_USER_EMAIL },
          update: {},
          create: { email: DEMO_USER_EMAIL, name: "Demo User" },
        });
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  );
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(db),
  providers,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        const email = user.email?.toLowerCase() ?? "";
        const isAdmin = env.ADMIN_EMAILS.includes(email);
        token.role = isAdmin ? "ADMIN" : (user.role ?? "USER");
        if (isAdmin && user.role !== "ADMIN" && user.id) {
          await db.user
            .update({ where: { id: user.id }, data: { role: "ADMIN" } })
            .catch(() => undefined);
        }
      }
      return token;
    },
  },
});

export const isAdmin = (role?: string) => role?.toUpperCase() === "ADMIN";
