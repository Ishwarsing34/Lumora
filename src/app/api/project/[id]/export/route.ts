import { exportEvents } from "@/data-access/stats";
import { fail, limitOr429 } from "@/lib/api";
import { getReadableProject } from "@/lib/project-access";
import { resolveRange } from "@/lib/stats/range";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const COLUMNS = [
  "createdAt",
  "type",
  "name",
  "path",
  "source",
  "utmSource",
  "utmMedium",
  "utmCampaign",
  "country",
  "device",
  "os",
  "browser",
  "duration",
] as const;

function csvCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = v instanceof Date ? v.toISOString() : String(v);
  // neutralise spreadsheet formula injection and quote special chars
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sp = req.nextUrl.searchParams;
  const project = await getReadableProject(id, sp.get("token"));
  if (!project) return fail("Not found", 404);

  const limited = await limitOr429("fetch", `export:${project.id}`);
  if (limited) return limited;

  const range = resolveRange({
    range: sp.get("range"),
    from: sp.get("from"),
    to: sp.get("to"),
  });
  const rows = await exportEvents(project.id, range);
  const stamp =
    range.from.toISOString().slice(0, 10) +
    "_" +
    range.to.toISOString().slice(0, 10);
  const base = `${project.domain}_${stamp}`;

  if (sp.get("format") === "json") {
    return new Response(JSON.stringify(rows), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${base}.json"`,
      },
    });
  }

  const lines = [COLUMNS.join(",")];
  for (const r of rows) lines.push(COLUMNS.map((c) => csvCell(r[c])).join(","));
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${base}.csv"`,
    },
  });
}
