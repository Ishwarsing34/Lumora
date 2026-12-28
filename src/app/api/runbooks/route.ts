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

export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const limited = await limitOr429("mutation", user.id);
  if (limited) return limited;
  const parsed = runbookSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodFail(parsed.error);
  if (!(await ownsProject(user.id, parsed.data.projectId))) {
    return fail("Website not found", 404);
  }
  if ((await prisma.runbook.count({ where: { ownerId: user.id } })) >= 100) {
    return fail("You can have at most 100 runbooks", 400);
  }
  const runbook = await prisma.runbook.create({
    data: { ...parsed.data, ownerId: user.id },
  });
  after(() => indexRunbook(runbook.id));
  return json({ success: true, id: runbook.id }, 201);
}
