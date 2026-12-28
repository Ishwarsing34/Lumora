import { fail, json, readJson } from "@/lib/api";
import prisma from "@/lib/db";
import { env } from "@/lib/env";
import { readRunToken } from "@/lib/secret-box";
import { agentToolSchema, runAgentTool } from "@/use-cases/agent-tools";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Called by the agent service, with a run token instead of a login. */
export async function POST(req: Request) {
  const claims = readRunToken(
    req.headers.get("authorization"),
    env.AGENT_SECRET,
  );
  if (!claims) return fail("Unauthorized", 401);
  const run = await prisma.agentRun.findUnique({
    where: { id: claims.runId },
    select: {
      status: true,
      incident: {
        select: {
          id: true,
          project: { select: { id: true, domain: true, ownerId: true } },
        },
      },
    },
  });
  // The pass dies with the run, even if it hasn't expired yet
  if (
    run?.status !== "running" ||
    run.incident.project.id !== claims.projectId
  ) {
    return fail("This investigation is over", 403);
  }
  const parsed = agentToolSchema.safeParse(await readJson(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid tool call", 400);
  }
  try {
    const result = await runAgentTool(
      run.incident.project,
      run.incident.id,
      parsed.data,
    );
    return json({ success: true, result });
  } catch (e) {
    console.error("[agent] tool failed", parsed.data.tool, e);
    return fail("The tool failed", 500);
  }
}
