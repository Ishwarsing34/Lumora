import {
  getBreakdown,
  getSummary,
  getTimeseries,
  isDimension,
} from "@/data-access/stats";
import { getOwnedProject, userFromApiKey } from "@/lib/project-access";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { resolveRange } from "@/lib/stats/range";
import { normalizeDomain } from "@/lib/validations";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const err = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status });

/**
 * Public read-only stats API.
 *   GET /api/v1/stats?domain=example.com&range=30d[&breakdown=page,source]
 *   Authorization: Bearer lm_…
 */
export async function GET(req: NextRequest) {
  const limited = await rateLimit("fetch", `v1:${getClientIp(req.headers)}`);
  if (!limited.ok) return err("Rate limited", 429);

  const userId = await userFromApiKey(req.headers.get("authorization"));
  if (!userId) return err("Missing or invalid API key", 401);

  const sp = req.nextUrl.searchParams;
  const domain = normalizeDomain(sp.get("domain") ?? "");
  const project = domain ? await getOwnedProject(domain, userId) : null;
  if (!project) return err("Project not found", 404);

  const range = resolveRange({
    range: sp.get("range"),
    from: sp.get("from"),
    to: sp.get("to"),
  });
  const dims = (sp.get("breakdown") ?? "")
    .split(",")
    .filter(isDimension)
    .slice(0, 5);

  const [summary, timeseries, ...breakdowns] = await Promise.all([
    getSummary(project.id, range),
    getTimeseries(project.id, range),
    ...dims.map((d) => getBreakdown(project.id, range, d, 25)),
  ]);

  return NextResponse.json({
    domain: project.domain,
    range: {
      preset: range.preset,
      from: range.from,
      to: range.to,
      granularity: range.granularity,
    },
    summary,
    timeseries,
    breakdowns: Object.fromEntries(dims.map((d, i) => [d, breakdowns[i]])),
  });
}
