import { fail, json, readJson, requireUser } from "@/lib/api";
import prisma from "@/lib/db";

/** Permanently delete the signed-in user and all their projects & data. */
export async function DELETE(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = (await readJson(req)) as { confirm?: string } | null;
  if (body?.confirm !== user.email) {
    return fail("Type your email address to confirm", 400);
  }
  await prisma.$transaction([
    prisma.bugReport.deleteMany({ where: { ownerId: user.id } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);
  return json({ success: true });
}
