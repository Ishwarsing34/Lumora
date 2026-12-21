import {
  fail,
  json,
  limitOr429,
  readJson,
  requireUser,
  zodFail,
} from "@/lib/api";
import prisma from "@/lib/db";
import { getOwnedProject } from "@/lib/project-access";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const goalSchema = z.object({
  name: z.string().trim().min(1).max(80),
  kind: z.enum(["event", "path"]),
  value: z.string().trim().min(1).max(1024),
});

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const { user, response } = await requireUser();
  if (!user) return response;
  const limited = await limitOr429("mutation", user.id);
  if (limited) return limited;

  const project = await getOwnedProject(id, user.id);
  if (!project) return fail("Project not found", 404);

  const parsed = goalSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodFail(parsed.error);
  const value =
    parsed.data.kind === "path" && !parsed.data.value.startsWith("/")
      ? `/${parsed.data.value}`
      : parsed.data.value;

  const count = await prisma.goal.count({ where: { projectId: project.id } });
  if (count >= 20) return fail("A project can have at most 20 goals", 400);

  try {
    const goal = await prisma.goal.create({
      data: {
        projectId: project.id,
        name: parsed.data.name,
        kind: parsed.data.kind,
        value,
      },
    });
    revalidatePath(`/projects/${project.domain}`);
    return json({ success: true, goal }, 201);
  } catch {
    return fail("That goal already exists", 409);
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  const { user, response } = await requireUser();
  if (!user) return response;
  const project = await getOwnedProject(id, user.id);
  if (!project) return fail("Project not found", 404);

  const goalId = new URL(req.url).searchParams.get("goalId") ?? "";
  const deleted = await prisma.goal.deleteMany({
    where: { id: goalId, projectId: project.id },
  });
  if (!deleted.count) return fail("Goal not found", 404);
  revalidatePath(`/projects/${project.domain}`);
  return json({ success: true });
}
