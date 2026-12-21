import { PrismaClient } from "@prisma/client";
import { test as base, expect, type Page } from "@playwright/test";
import { encode } from "next-auth/jwt";

type WorkerFixtures = {
  prisma: PrismaClient;
  demoUser: { id: string; name: string | null; email: string; role: string };
  shareToken: string;
};

type TestFixtures = {
  authedPage: Page;
};

export const DEMO_EMAIL = "demo@lumora.local";
export const uid = () => Math.random().toString(36).slice(2, 8);

export const test = base.extend<TestFixtures, WorkerFixtures>({
  prisma: [
    async ({}, provide) => {
      const prisma = new PrismaClient();
      await provide(prisma);
      await prisma.$disconnect();
    },
    { scope: "worker" },
  ],
  demoUser: [
    async ({ prisma }, provide) => {
      const u = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
      if (!u) throw new Error("Seeded demo user not found");
      await provide({ id: u.id, name: u.name, email: u.email, role: u.role });
    },
    { scope: "worker" },
  ],
  shareToken: [
    async ({ prisma }, provide) => {
      const p = await prisma.project.findFirst({ where: { isPublic: true } });
      if (!p?.shareToken) throw new Error("No public demo project found");
      await provide(p.shareToken);
    },
    { scope: "worker" },
  ],
  authedPage: async ({ browser, baseURL, demoUser }, provide) => {
    const salt = "authjs.session-token";
    const token = await encode({
      salt,
      secret: process.env.AUTH_SECRET!,
      token: {
        sub: demoUser.id,
        id: demoUser.id,
        name: demoUser.name,
        email: demoUser.email,
        role: demoUser.role,
      },
    });
    const context = await browser.newContext({ baseURL });
    await context.addCookies([
      {
        name: salt,
        value: token,
        domain: new URL(baseURL!).hostname,
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    const page = await context.newPage();
    await provide(page);
    await context.close();
  },
});

export { expect };
