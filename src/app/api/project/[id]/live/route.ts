import { getLiveVisitors } from "@/data-access/stats";
import { fail, json } from "@/lib/api";
import { getReadableProject } from "@/lib/project-access";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const project = await getReadableProject(
    id,
    req.nextUrl.searchParams.get("token"),
  );
  if (!project) return fail("Not found", 404);
  const live = await getLiveVisitors(project.id);
  return json({ success: true, ...live, at: new Date().toISOString() }, 200, {
    "Cache-Control": "no-store",
  });
}
