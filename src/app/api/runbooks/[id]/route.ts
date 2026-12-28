import {
  fail,
  json,
  limitOr429,
  readJson,
  requireUser,
  zodFail,
} from "@/lib/api";
import prisma from "@/lib/db";
import { runbookSchema } from "@/lib/validations";
import { indexRunbook, ownsProject } from "@/use-cases/memory";
import { after } from "next/server";

export const maxDuration = 60;

type Context = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Context) {
  const { id } = await params;
  const { user, response } = await requireUser();
  if (!user) return response;
  const limited = await limitOr429("mutation", user.id);
  if (limited) return limited;
  const parsed = runbookSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodFail(parsed.error);
  if (!(await ownsProject(user.id, parsed.data.projectId))) {
    return fail("Website not found", 404);
  }
  const { count } = await prisma.runbook.updateMany({
    where: { id, ownerId: user.id },
    data: parsed.data,
  });
  if (!count) return fail("Runbook not found", 404);
  after(() => indexRunbook(id));
  return json({ success: true });
}

export async function DELETE(_req: Request, { params }: Context) {
  const { id } = await params;
  const { user, response } = await requireUser();
  if (!user) return response;
  const { count } = await prisma.runbook.deleteMany({
    where: { id, ownerId: user.id },
  });
  if (!count) return fail("Runbook not found", 404);
  return json({ success: true });
}
