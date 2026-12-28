import "server-only";
import {
  getBreakdown,
  getPerformance,
  getSummary,
  getTimeseries,
} from "@/data-access/stats";
import prisma from "@/lib/db";
import type { DateRange } from "@/lib/stats/range";
import { z } from "zod";
import { searchMemory } from "./memory";
import { probe } from "./monitoring";

/**
 * Everything the AI agent can do. All read-only. The project comes from the
 * signed run token, never from the model. Memory also covers what the same
 * owner wrote about their other sites.
 */
const HOUR = 3_600_000;
const WEEK = 168 * HOUR;
const hours = z.number().int().min(1).max(720).default(24);

/** The last N hours, compared with the same hours a week (or more) earlier. */
function lastHours(h: number, now = new Date()): DateRange {
  const to = now;
  const from = new Date(to.getTime() - h * HOUR);
  const back = Math.ceil((h * HOUR) / WEEK) * WEEK;
  return {
    preset: "custom",
    from,
    to,
    prevFrom: new Date(from.getTime() - back),
    prevTo: new Date(to.getTime() - back),
    granularity: h <= 48 ? "hour" : "day",
  };
}

const window = (r: DateRange) => ({
  from: r.from.toISOString(),
  to: r.to.toISOString(),
  comparedWith: `${r.prevFrom.toISOString()} to ${r.prevTo.toISOString()}`,
});

export const agentToolSchema = z.discriminatedUnion("tool", [
  z.object({
    tool: z.literal("check_site"),
    args: z.object({
      path: z
        .string()
        .max(300)
        .regex(/^\/(?![/\\])[^\s\\]*$/, "path must start with a single /")
        .default("/"),
    }),
  }),
  z.object({ tool: z.literal("get_traffic"), args: z.object({ hours }) }),
  z.object({
    tool: z.literal("get_breakdown"),
    args: z.object({
      dimension: z.enum([
        "page",
        "source",
        "campaign",
        "country",
        "device",
        "browser",
      ]),
      hours,
    }),
  }),
  z.object({ tool: z.literal("get_page_health"), args: z.object({ hours }) }),
  z.object({ tool: z.literal("get_history"), args: z.object({}) }),
  z.object({
    tool: z.literal("search_memory"),
    args: z.object({ query: z.string().trim().min(1).max(300) }),
  }),
]);
export type AgentToolCall = z.infer<typeof agentToolSchema>;

export async function runAgentTool(
  project: { id: string; domain: string; ownerId: string },
  incidentId: string,
  call: AgentToolCall,
): Promise<Record<string, unknown>> {
  switch (call.tool) {
    case "check_site": {
      const url = `https://${project.domain}${call.args.path}`;
      return { url, ...(await probe(project.domain, call.args.path)) };
    }
    case "get_traffic": {
      const range = lastHours(call.args.hours);
      const [summary, series] = await Promise.all([
        getSummary(project.id, range),
        getTimeseries(project.id, range),
      ]);
      return { ...window(range), ...summary, series: series.slice(-48) };
    }
    case "get_breakdown": {
      const range = lastHours(call.args.hours);
      const before = { ...range, from: range.prevFrom, to: range.prevTo };
      const [rows, prev] = await Promise.all([
        getBreakdown(project.id, range, call.args.dimension, 10),
        getBreakdown(project.id, before, call.args.dimension, 200),
      ]);
      const old = new Map(prev.map((r) => [r.key, r.pageviews]));
      return {
        ...window(range),
        dimension: call.args.dimension,
        rows: rows.map((r) => ({
          ...r,
          key: r.key.slice(0, 200),
          pageviewsBefore: old.get(r.key) ?? 0,
        })),
      };
    }
    case "get_page_health": {
      const range = lastHours(call.args.hours);
      const [speed, missing] = await Promise.all([
        getPerformance(project.id, range, 5),
        prisma.event.groupBy({
          by: ["path"],
          where: {
            projectId: project.id,
            type: "pageview",
            createdAt: { gte: range.from, lt: range.to },
            OR: [
              { path: { contains: "404" } },
              { title: { contains: "404" } },
              { title: { contains: "not found", mode: "insensitive" } },
            ],
          },
          _count: { _all: true },
          orderBy: { _count: { path: "desc" } },
          take: 10,
        }),
      ]);
      return {
        ...window(range),
        loadTimeMs: speed.overall,
        slowestPages: speed.pages,
        notFoundPages: missing.map((m) => ({
          path: m.path.slice(0, 200),
          views: m._count._all,
        })),
      };
    }
    case "search_memory": {
      const memories = await searchMemory({
        ownerId: project.ownerId,
        projectId: project.id,
        query: call.args.query,
        exceptIncidentId: incidentId,
      });
      return { memories };
    }
    case "get_history": {
      const [checks, incidents, lastEvent] = await Promise.all([
        prisma.siteCheck.findMany({
          where: { projectId: project.id },
          orderBy: { createdAt: "desc" },
          take: 20,
          select: {
            createdAt: true,
            ok: true,
            status: true,
            latencyMs: true,
            error: true,
          },
        }),
        prisma.incident.findMany({
          where: { projectId: project.id },
          orderBy: { startedAt: "desc" },
          take: 10,
          select: {
            kind: true,
            status: true,
            startedAt: true,
            resolvedAt: true,
          },
        }),
        prisma.event.findFirst({
          where: { projectId: project.id },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        }),
      ]);
      return {
        recentChecks: checks,
        recentIncidents: incidents,
        lastVisitRecordedAt: lastEvent?.createdAt ?? null,
      };
    }
  }
}
