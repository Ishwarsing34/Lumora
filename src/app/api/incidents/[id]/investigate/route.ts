import { fail, json, limitOr429, requireUser } from "@/lib/api";
import prisma from "@/lib/db";
import { PublicError } from "@/lib/utils";
import { startInvestigation } from "@/use-cases/investigate";
import { after } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { user, response } = await requireUser();
  if (!user) return response;
  const limited = await limitOr429("mutation", user.id);
  if (limited) return limited;
  const incident = await prisma.incident.findFirst({
    where: { id, project: { ownerId: user.id } },
    select: { id: true },
  });
  if (!incident) return fail("Incident not found", 404);
  try {
    const { run, execute } = await startInvestigation(incident.id);
    after(execute);
    return json({ success: true, runId: run.id }, 202);
  } catch (e) {
    if (e instanceof PublicError) return fail(e.message, 409);
    throw e;
  }
}
