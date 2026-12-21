import "server-only";
import {
  getBreakdown,
  getCustomEvents,
  getGoalStats,
  getLiveVisitors,
  getPerformance,
  getScrollDepth,
  getSummary,
  getTimeseries,
} from "@/data-access/stats";
import { getWorldShapes } from "@/lib/geo/world-paths";
import type { AccessibleProject } from "@/lib/project-access";
import { RANGE_LABELS, resolveRange, type DateRange } from "@/lib/stats/range";

export type DashboardData = Awaited<ReturnType<typeof loadDashboard>>;

export async function loadDashboard(
  project: AccessibleProject,
  query: { range?: string | null; from?: string | null; to?: string | null },
) {
  const range: DateRange = resolveRange(query);
  const id = project.id;

  const [
    summary,
    series,
    pages,
    sources,
    campaigns,
    countries,
    devices,
    os,
    browsers,
    events,
    scroll,
    performance,
    live,
  ] = await Promise.all([
    getSummary(id, range),
    getTimeseries(id, range),
    getBreakdown(id, range, "page", 100),
    getBreakdown(id, range, "source", 100),
    getBreakdown(id, range, "campaign", 50),
    getBreakdown(id, range, "country", 250),
    getBreakdown(id, range, "device", 5),
    getBreakdown(id, range, "os", 20),
    getBreakdown(id, range, "browser", 20),
    getCustomEvents(id, range, 50),
    getScrollDepth(id, range),
    getPerformance(id, range),
    getLiveVisitors(id),
  ]);
  const goals = await getGoalStats(id, range, summary.current.visitors);

  return {
    project: {
      id: project.id,
      name: project.name,
      domain: project.domain,
      description: project.description,
      isPublic: project.isPublic,
      shareToken: project.shareToken,
    },
    range: {
      preset: range.preset,
      label:
        range.preset === "custom" ? "Custom range" : RANGE_LABELS[range.preset],
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      granularity: range.granularity,
    },
    summary,
    series,
    breakdowns: { pages, sources, campaigns, countries, devices, os, browsers },
    events,
    goals,
    scroll,
    performance,
    live,
    worldShapes: getWorldShapes(),
    hasData: summary.current.pageviews + summary.previous.pageviews > 0,
  };
}
