import { afterAll, beforeAll, describe, expect, it } from "vitest";
import prisma from "@/lib/db";
import { resolveRange } from "@/lib/stats/range";
import {
  getBreakdown,
  getCustomEvents,
  getGoalStats,
  getLiveVisitors,
  getPerformance,
  getProjectSparklines,
  getScrollDepth,
  getSummary,
  getTimeseries,
} from "@/data-access/stats";

// Runs against the seeded dev database (pnpm db:seed)
let projectId = "";

beforeAll(async () => {
  const p = await prisma.project.findUnique({
    where: { domain: "docs.aurora-demo.dev" },
  });
  if (!p) throw new Error("Seed data missing — run `pnpm db:seed` first");
  projectId = p.id;
});
afterAll(() => prisma.$disconnect());

describe("stats queries (seeded data)", () => {
  const range = resolveRange({ range: "30d" });

  it("summary has sane numbers and a comparison", async () => {
    const s = await getSummary(projectId, range);
    expect(s.current.visitors).toBeGreaterThan(1000);
    expect(s.current.pageviews).toBeGreaterThanOrEqual(s.current.sessions);
    expect(s.current.bounceRate).toBeGreaterThan(20);
    expect(s.current.bounceRate).toBeLessThan(70);
    expect(s.current.avgDuration).toBeGreaterThan(0);
    expect(s.previous.visitors).toBeGreaterThan(0);
    expect(typeof s.change.visitors).toBe("number");
  });

  it("timeseries returns one bucket per day, zero-filled", async () => {
    const t = await getTimeseries(projectId, range);
    expect(t).toHaveLength(30);
    expect(t.reduce((a, p) => a + p.pageviews, 0)).toBeGreaterThan(0);
    const h = await getTimeseries(projectId, resolveRange({ range: "24h" }));
    expect(h).toHaveLength(24);
  });

  it("breakdowns are sorted by visitors", async () => {
    for (const dim of [
      "page",
      "source",
      "country",
      "device",
      "os",
      "browser",
      "campaign",
    ] as const) {
      const rows = await getBreakdown(projectId, range, dim, 5);
      expect(rows.length).toBeGreaterThan(0);
      for (let i = 1; i < rows.length; i++)
        expect(rows[i - 1].visitors).toBeGreaterThanOrEqual(rows[i].visitors);
    }
  });

  it("live, events, scroll, performance, goals, sparklines", async () => {
    // seeded "live" traffic ages out after 5 minutes, so add a fresh visit
    const fresh = await prisma.event.create({
      data: {
        projectId,
        type: "pageview",
        path: "/vitest-live",
        visitorHash: "vitest-live",
        sessionId: "vitest-live",
        source: "Direct",
        country: "US",
        device: "DESKTOP",
        os: "Linux",
        browser: "Chrome",
      },
    });
    try {
      expect((await getLiveVisitors(projectId)).visitors).toBeGreaterThan(0);
    } finally {
      await prisma.event.delete({ where: { id: fresh.id } });
    }
    expect((await getCustomEvents(projectId, range)).length).toBeGreaterThan(0);
    const scroll = await getScrollDepth(projectId, range);
    expect(scroll.map((s) => s.depth)).toEqual([25, 50, 75, 90]);
    const perf = await getPerformance(projectId, range);
    expect(perf.overall.p75).toBeGreaterThan(perf.overall.p50);
    const summary = await getSummary(projectId, range);
    const goals = await getGoalStats(
      projectId,
      range,
      summary.current.visitors,
    );
    expect(goals[0].rate).toBeGreaterThan(0);
    const spark = await getProjectSparklines([projectId]);
    expect(spark[projectId]).toHaveLength(14);
  });
});
