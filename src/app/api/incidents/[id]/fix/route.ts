import { fail, json, limitOr429, readJson, requireUser } from "@/lib/api";
import prisma from "@/lib/db";
import { fixSchema } from "@/lib/validations";
import { indexIncident } from "@/use-cases/memory";
import { after } from "next/server";

export const maxDuration = 60;

/** Saves what fixed an incident, so the agent remembers it next time. */
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { user, response } = await requireUser();
  if (!user) return response;
  const limited = await limitOr429("mutation", user.id);
  if (limited) return limited;
  const parsed = fixSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Keep it under 2,000 characters", 400);
  const { count } = await prisma.incident.updateMany({
    where: { id, project: { ownerId: user.id } },
    data: { fix: parsed.data.fix || null },
  });
  if (!count) return fail("Incident not found", 404);
  after(() => indexIncident(id));
  return json({ success: true });
}
