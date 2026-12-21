import { fail, json, requireUser } from "@/lib/api";
import prisma from "@/lib/db";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { user, response } = await requireUser();
  if (!user) return response;
  const res = await prisma.apiKey.deleteMany({
    where: { id, userId: user.id },
  });
  if (!res.count) return fail("Key not found", 404);
  return json({ success: true });
}
