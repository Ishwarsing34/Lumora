import prisma from "@/lib/db";
import * as fetching from "@/lib/safe-fetch";
import { quickCheck } from "@/use-cases/watchlist";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";

// Next's cache needs a running server. This one remembers by key, like it does.
const cache = vi.hoisted(() => new Map<string, unknown>());
vi.mock("next/cache", () => ({
  unstable_cache: (load: () => Promise<unknown>, key: string[]) => async () => {
    const k = key.join();
    if (!cache.has(k)) cache.set(k, await load());
    return structuredClone(cache.get(k));
  },
}));

const tag = Math.random().toString(36).slice(2, 8);
const domain = `quick-${tag}.invalid`;
let up = true;
let userId = "";
let projectId = "";

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { email: `quick-${tag}@test.invalid` },
  });
  userId = user.id;
  const project = await prisma.project.create({
    data: {
      name: "Quick shop",
      domain,
      ownerId: userId,
      monitor: { create: { email: false, traffic: false } },
    },
  });
  projectId = project.id;
  // Other projects in a shared test database are reported as unchanged
  vi.spyOn(fetching, "safeFetchText").mockImplementation(async (url) => {
    const mine = url.includes(domain);
    const down = await prisma.incident.count({
      where: {
        status: "open",
        kind: "site_down",
        project: { domain: new URL(url).hostname },
      },
    });
    const status = (mine ? up : !down) ? 200 : 503;
    return { text: "", finalUrl: url, status };
  });
});

beforeEach(() => cache.clear());

afterAll(async () => {
  await prisma.project.deleteMany({ where: { ownerId: userId } });
  await prisma.user.deleteMany({ where: { id: userId } });
  await prisma.$disconnect();
});

const incidents = () =>
  prisma.incident.findMany({ where: { projectId }, select: { status: true } });

it("leaves a healthy site alone, using the remembered list", async () => {
  await quickCheck();
  const list = vi.spyOn(prisma.monitor, "findMany");
  const result = await quickCheck();
  expect(result.checked).toBeGreaterThan(0);
  expect(result.changed).toBe(0);
  expect(list).not.toHaveBeenCalled();
  expect(await prisma.siteCheck.count({ where: { projectId } })).toBe(0);
  list.mockRestore();
}, 20_000);

it("opens one incident for an outage, then ignores it until it's over", async () => {
  up = false;
  expect((await quickCheck()).opened).toHaveLength(1);
  // Same remembered list, so it looks again, but must not open a second one
  expect((await quickCheck()).opened).toHaveLength(0);
  expect(await incidents()).toEqual([{ status: "open" }]);

  cache.clear();
  expect((await quickCheck()).changed).toBe(0);

  up = true;
  expect((await quickCheck()).resolved).toHaveLength(1);
  expect(await incidents()).toEqual([{ status: "resolved" }]);
}, 30_000);
