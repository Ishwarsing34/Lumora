import "server-only";
import prisma from "@/lib/db";
import {
  percentChange,
  type DateRange,
  type Granularity,
} from "@/lib/stats/range";
import { Prisma } from "@prisma/client";

/* ───────────────────────── helpers ───────────────────────── */

const n = (v: unknown) => (typeof v === "bigint" ? Number(v) : Number(v ?? 0));
const ts = (d: Date) => Prisma.sql`${d.toISOString()}::timestamp`;
const within = (projectId: string, from: Date, to: Date) =>
  Prisma.sql`"projectId" = ${projectId} AND "createdAt" >= ${ts(from)} AND "createdAt" < ${ts(to)}`;

/* ───────────────────────── summary ───────────────────────── */

export type Summary = {
  visitors: number;
  pageviews: number;
  sessions: number;
  bounceRate: number; // 0–100
  avgDuration: number; // seconds
  viewsPerSession: number;
};

async function summaryFor(
  projectId: string,
  from: Date,
  to: Date,
): Promise<Summary> {
  const [row] = await prisma.$queryRaw<
    {
      visitors: bigint;
      pageviews: bigint;
      sessions: bigint;
      bounces: bigint;
      avg_duration: number | null;
    }[]
  >(Prisma.sql`
    WITH s AS (
      SELECT "sessionId",
             count(*) FILTER (WHERE type = 'pageview') AS pv,
             EXTRACT(EPOCH FROM (max("createdAt") - min("createdAt"))) AS dur
      FROM "Event"
      WHERE ${within(projectId, from, to)}
      GROUP BY "sessionId"
    )
    SELECT
      (SELECT count(DISTINCT "visitorHash") FROM "Event"
        WHERE ${within(projectId, from, to)} AND type = 'pageview')      AS visitors,
      (SELECT coalesce(sum(pv), 0) FROM s)                               AS pageviews,
      (SELECT count(*) FROM s WHERE pv > 0)                              AS sessions,
      (SELECT count(*) FROM s WHERE pv = 1)                              AS bounces,
      (SELECT avg(dur) FROM s WHERE pv > 0)                              AS avg_duration
  `);

  const sessions = n(row?.sessions);
  const pageviews = n(row?.pageviews);
  return {
    visitors: n(row?.visitors),
    pageviews,
    sessions,
    bounceRate: sessions
      ? Math.round((n(row?.bounces) / sessions) * 1000) / 10
      : 0,
    avgDuration: Math.round(Number(row?.avg_duration ?? 0)),
    viewsPerSession: sessions
      ? Math.round((pageviews / sessions) * 100) / 100
      : 0,
  };
}

export type SummaryWithChange = {
  current: Summary;
  previous: Summary;
  change: Record<keyof Summary, number | null>;
};

export async function getSummary(
  projectId: string,
  range: DateRange,
): Promise<SummaryWithChange> {
  const [current, previous] = await Promise.all([
    summaryFor(projectId, range.from, range.to),
    summaryFor(projectId, range.prevFrom, range.prevTo),
  ]);
  const change = Object.fromEntries(
    (Object.keys(current) as (keyof Summary)[]).map((k) => [
      k,
      percentChange(current[k], previous[k]),
    ]),
  ) as SummaryWithChange["change"];
  return { current, previous, change };
}

/* ───────────────────────── time series ───────────────────────── */

export type SeriesPoint = {
  bucket: string;
  pageviews: number;
  visitors: number;
};

export async function getTimeseries(
  projectId: string,
  range: DateRange,
): Promise<SeriesPoint[]> {
  const g: Granularity = range.granularity;
  const step = Prisma.raw(`'1 ${g}'::interval`);
  const unit = Prisma.raw(`'${g}'`);
  const rows = await prisma.$queryRaw<
    { bucket: Date; pageviews: bigint; visitors: bigint }[]
  >(Prisma.sql`
    SELECT b.bucket,
           count(e.id)                       AS pageviews,
           count(DISTINCT e."visitorHash")   AS visitors
    FROM generate_series(
           date_trunc(${unit}, ${ts(range.from)}),
           date_trunc(${unit}, ${ts(range.to)} - interval '1 millisecond'),
           ${step}
         ) AS b(bucket)
    LEFT JOIN "Event" e
      ON e."projectId" = ${projectId}
     AND e.type = 'pageview'
     AND e."createdAt" >= ${ts(range.from)}
     AND e."createdAt" <  ${ts(range.to)}
     AND date_trunc(${unit}, e."createdAt") = b.bucket
    GROUP BY b.bucket
    ORDER BY b.bucket
  `);
  return rows.map((r) => ({
    bucket: new Date(r.bucket).toISOString(),
    pageviews: n(r.pageviews),
    visitors: n(r.visitors),
  }));
}

/* ───────────────────────── breakdowns ───────────────────────── */

export const DIMENSIONS = {
  page: `"path"`,
  source: `"source"`,
  referrer: `"referrer"`,
  campaign: `"utmCampaign"`,
  medium: `"utmMedium"`,
  country: `"country"`,
  device: `"device"::text`,
  os: `"os"`,
  browser: `"browser"`,
  language: `"language"`,
} as const;
export type Dimension = keyof typeof DIMENSIONS;

export const isDimension = (v: unknown): v is Dimension =>
  typeof v === "string" && v in DIMENSIONS;

export type BreakdownRow = { key: string; visitors: number; pageviews: number };

export async function getBreakdown(
  projectId: string,
  range: DateRange,
  dimension: Dimension,
  limit = 10,
): Promise<BreakdownRow[]> {
  const col = Prisma.raw(DIMENSIONS[dimension]); // whitelisted above
  const rows = await prisma.$queryRaw<
    { key: string; visitors: bigint; pageviews: bigint }[]
  >(Prisma.sql`
    SELECT ${col} AS key,
           count(DISTINCT "visitorHash") AS visitors,
           count(*)                      AS pageviews
    FROM "Event"
    WHERE ${within(projectId, range.from, range.to)}
      AND type = 'pageview'
      AND ${col} IS NOT NULL AND ${col} <> ''
    GROUP BY 1
    ORDER BY visitors DESC, pageviews DESC
    LIMIT ${Math.min(Math.max(limit, 1), 500)}
  `);
  return rows.map((r) => ({
    key: r.key,
    visitors: n(r.visitors),
    pageviews: n(r.pageviews),
  }));
}

/* ───────────────────────── live ───────────────────────── */

export async function getLiveVisitors(projectId: string, minutes = 5) {
  const since = new Date(Date.now() - minutes * 60_000);
  const [row] = await prisma.$queryRaw<{ visitors: bigint }[]>(Prisma.sql`
    SELECT count(DISTINCT "visitorHash") AS visitors
    FROM "Event"
    WHERE "projectId" = ${projectId} AND "createdAt" >= ${ts(since)}
  `);
  const pages = await prisma.$queryRaw<
    { path: string; visitors: bigint }[]
  >(Prisma.sql`
    SELECT "path", count(DISTINCT "visitorHash") AS visitors
    FROM "Event"
    WHERE "projectId" = ${projectId} AND "createdAt" >= ${ts(since)} AND type = 'pageview'
    GROUP BY 1 ORDER BY 2 DESC LIMIT 5
  `);
  return {
    visitors: n(row?.visitors),
    pages: pages.map((p) => ({ path: p.path, visitors: n(p.visitors) })),
  };
}

/* ───────────────────────── events & engagement ───────────────────────── */

export type EventRow = {
  type: string;
  name: string;
  count: number;
  visitors: number;
};

export async function getCustomEvents(
  projectId: string,
  range: DateRange,
  limit = 20,
): Promise<EventRow[]> {
  const rows = await prisma.$queryRaw<
    { type: string; name: string; count: bigint; visitors: bigint }[]
  >(Prisma.sql`
    SELECT type,
           coalesce(
             name,
             CASE type
               WHEN 'outbound_click' THEN props->>'url'
               WHEN 'download'       THEN props->>'name'
               WHEN 'form_submit'    THEN props->>'form_id'
             END,
             type
           ) AS name,
           count(*)                      AS count,
           count(DISTINCT "visitorHash") AS visitors
    FROM "Event"
    WHERE ${within(projectId, range.from, range.to)}
      AND type IN ('event', 'outbound_click', 'download', 'form_submit')
    GROUP BY 1, 2
    ORDER BY count DESC
    LIMIT ${limit}
  `);
  return rows.map((r) => ({
    type: r.type,
    name: r.name,
    count: n(r.count),
    visitors: n(r.visitors),
  }));
}

export async function getScrollDepth(projectId: string, range: DateRange) {
  const rows = await prisma.$queryRaw<
    { depth: number; sessions: bigint }[]
  >(Prisma.sql`
    SELECT (props->>'depth')::int AS depth, count(DISTINCT "sessionId") AS sessions
    FROM "Event"
    WHERE ${within(projectId, range.from, range.to)}
      AND type = 'scroll_depth' AND props->>'depth' ~ '^[0-9]+$'
    GROUP BY 1 ORDER BY 1
  `);
  return rows.map((r) => ({ depth: Number(r.depth), sessions: n(r.sessions) }));
}

export type PerfRow = {
  path: string;
  samples: number;
  p50: number;
  p75: number;
  p95: number;
};

export async function getPerformance(
  projectId: string,
  range: DateRange,
  limit = 10,
) {
  const [overall] = await prisma.$queryRaw<
    {
      samples: bigint;
      p50: number | null;
      p75: number | null;
      p95: number | null;
    }[]
  >(Prisma.sql`
    SELECT count(*) AS samples,
           percentile_cont(0.5)  WITHIN GROUP (ORDER BY duration) AS p50,
           percentile_cont(0.75) WITHIN GROUP (ORDER BY duration) AS p75,
           percentile_cont(0.95) WITHIN GROUP (ORDER BY duration) AS p95
    FROM "Event"
    WHERE ${within(projectId, range.from, range.to)}
      AND type = 'performance' AND duration IS NOT NULL AND duration < 120000
  `);
  const byPage = await prisma.$queryRaw<
    { path: string; samples: bigint; p50: number; p75: number; p95: number }[]
  >(Prisma.sql`
    SELECT "path",
           count(*) AS samples,
           percentile_cont(0.5)  WITHIN GROUP (ORDER BY duration) AS p50,
           percentile_cont(0.75) WITHIN GROUP (ORDER BY duration) AS p75,
           percentile_cont(0.95) WITHIN GROUP (ORDER BY duration) AS p95
    FROM "Event"
    WHERE ${within(projectId, range.from, range.to)}
      AND type = 'performance' AND duration IS NOT NULL AND duration < 120000
    GROUP BY 1
    ORDER BY p75 DESC
    LIMIT ${limit}
  `);
  const round = (v: number | null | undefined) => Math.round(Number(v ?? 0));
  return {
    overall: {
      samples: n(overall?.samples),
      p50: round(overall?.p50),
      p75: round(overall?.p75),
      p95: round(overall?.p95),
    },
    pages: byPage.map((r): PerfRow => ({
      path: r.path,
      samples: n(r.samples),
      p50: round(r.p50),
      p75: round(r.p75),
      p95: round(r.p95),
    })),
  };
}

/* ───────────────────────── goals ───────────────────────── */

export type GoalStat = {
  id: string;
  name: string;
  kind: string;
  value: string;
  conversions: number;
  rate: number;
};

export async function getGoalStats(
  projectId: string,
  range: DateRange,
  totalVisitors: number,
): Promise<GoalStat[]> {
  const goals = await prisma.goal.findMany({
    where: { projectId },
    orderBy: { createdAt: "asc" },
  });
  return Promise.all(
    goals.map(async (g) => {
      const match =
        g.kind === "event"
          ? Prisma.sql`type = 'event' AND name = ${g.value}`
          : Prisma.sql`type = 'pageview' AND "path" = ${g.value}`;
      const [row] = await prisma.$queryRaw<{ c: bigint }[]>(Prisma.sql`
        SELECT count(DISTINCT "visitorHash") AS c FROM "Event"
        WHERE ${within(projectId, range.from, range.to)} AND ${match}
      `);
      const conversions = n(row?.c);
      return {
        id: g.id,
        name: g.name,
        kind: g.kind,
        value: g.value,
        conversions,
        rate: totalVisitors
          ? Math.round((conversions / totalVisitors) * 1000) / 10
          : 0,
      };
    }),
  );
}

/* ───────────────────────── raw export ───────────────────────── */

export async function exportEvents(
  projectId: string,
  range: DateRange,
  max = 50_000,
) {
  return prisma.event.findMany({
    where: { projectId, createdAt: { gte: range.from, lt: range.to } },
    orderBy: { createdAt: "asc" },
    take: max,
    select: {
      createdAt: true,
      type: true,
      name: true,
      path: true,
      source: true,
      utmSource: true,
      utmMedium: true,
      utmCampaign: true,
      country: true,
      device: true,
      os: true,
      browser: true,
      duration: true,
    },
  });
}

/** Sparkline data for the projects grid: daily pageviews, last 14 days. */
export async function getProjectSparklines(projectIds: string[], days = 14) {
  if (projectIds.length === 0) return {} as Record<string, number[]>;
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (days - 1));
  const rows = await prisma.$queryRaw<
    { projectId: string; day: Date; c: bigint }[]
  >(Prisma.sql`
    SELECT "projectId", date_trunc('day', "createdAt") AS day, count(*) AS c
    FROM "Event"
    WHERE "projectId" IN (${Prisma.join(projectIds)})
      AND type = 'pageview' AND "createdAt" >= ${ts(since)}
    GROUP BY 1, 2
  `);
  const out: Record<string, number[]> = {};
  for (const id of projectIds) out[id] = Array(days).fill(0);
  for (const r of rows) {
    const idx = Math.round(
      (new Date(r.day).getTime() - since.getTime()) / 86_400_000,
    );
    if (idx >= 0 && idx < days) out[r.projectId][idx] = n(r.c);
  }
  return out;
}
