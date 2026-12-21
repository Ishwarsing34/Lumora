import { fail, json, readJson, requireUser } from "@/lib/api";
import prisma from "@/lib/db";
import { getOwnedProject, newShareToken } from "@/lib/project-access";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  enabled: z.boolean(),
  regenerate: z.boolean().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { user, response } = await requireUser();
  if (!user) return response;
  const project = await getOwnedProject(id, user.id);
  if (!project) return fail("Project not found", 404);

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid input", 400);

  const token =
    parsed.data.regenerate || !project.shareToken
      ? newShareToken()
      : project.shareToken;
  const updated = await prisma.project.update({
    where: { id: project.id },
    data: { isPublic: parsed.data.enabled, shareToken: token },
    select: { isPublic: true, shareToken: true },
  });
  revalidatePath(`/projects/${project.domain}`);
  return json({ success: true, ...updated });
}
