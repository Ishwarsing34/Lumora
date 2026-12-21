import { isAdmin } from "@/auth";
import { fail, json, readJson, requireUser, zodFail } from "@/lib/api";
import prisma from "@/lib/db";
import { logInputSchema } from "@/lib/validations";
import { revalidateTag } from "next/cache";

export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  if (!isAdmin(user.role)) {
    return fail("Only admins can create logs", 403);
  }

  const parsed = logInputSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodFail(parsed.error);

  try {
    const log = await prisma.log.create({ data: parsed.data });
    revalidateTag("logs");
    return json({ log, message: "Log created", success: true }, 201);
  } catch (error) {
    console.error("[api/logs] create failed", error);
    return fail("Internal Server Error", 500);
  }
}

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;

  try {
    const logs = await prisma.log.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return json({ logs, success: true });
  } catch (error) {
    console.error("[api/logs] fetch failed", error);
    return fail("Internal Server Error", 500);
  }
}
