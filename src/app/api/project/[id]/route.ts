import {
  fail,
  json,
  limitOr429,
  readJson,
  requireUser,
  zodFail,
} from "@/lib/api";
import prisma from "@/lib/db";
import { projectInputSchema } from "@/lib/validations";
import { revalidatePath, revalidateTag } from "next/cache";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const { user, response } = await requireUser();
  if (!user) return response;

  const limited = await limitOr429("mutation", user.id);
  if (limited) return limited;

  try {
    const deleted = await prisma.project.deleteMany({
      where: { id, ownerId: user.id },
    });
    if (deleted.count === 0) return fail("Project not found", 404);

    revalidateTag("projects");
    revalidatePath("/projects");
    return json({ message: "Project deleted", success: true });
  } catch (error) {
    console.error("[api/project] delete failed", error);
    return fail("Internal Server Error", 500);
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const { user, response } = await requireUser();
  if (!user) return response;

  const limited = await limitOr429("mutation", user.id);
  if (limited) return limited;

  const parsed = projectInputSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodFail(parsed.error);
  const values = parsed.data;

  try {
    const existing = await prisma.project.findFirst({
      where: { id, ownerId: user.id },
      select: { id: true },
    });
    if (!existing) return fail("Project not found", 404);

    const clash = await prisma.project.findFirst({
      where: { domain: values.domain, NOT: { id } },
      select: { id: true },
    });
    if (clash) return fail("Domain already exists", 409);

    const project = await prisma.project.update({
      where: { id },
      data: values,
    });

    revalidateTag("projects");
    revalidatePath("/projects");
    return json({ project, message: "Project updated", success: true });
  } catch (error) {
    console.error("[api/project] update failed", error);
    return fail("Internal Server Error", 500);
  }
}
