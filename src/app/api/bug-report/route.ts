import {
  fail,
  json,
  limitOr429,
  readJson,
  requireUser,
  zodFail,
} from "@/lib/api";
import prisma from "@/lib/db";
import { bugReportSchema } from "@/lib/validations";
import { revalidatePath } from "next/cache";

export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;

  const limited = await limitOr429("mutation", user.id);
  if (limited) return limited;

  const parsed = bugReportSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodFail(parsed.error);

  try {
    const bugReport = await prisma.bugReport.create({
      data: { ...parsed.data, ownerId: user.id },
    });
    revalidatePath("/settings");
    return json(
      { bugReport, message: "Bug report submitted", success: true },
      201,
    );
  } catch (error) {
    console.error("[api/bug-report] create failed", error);
    return fail("Internal Server Error", 500);
  }
}

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;

  try {
    const bugReports = await prisma.bugReport.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return json({ bugReports, success: true });
  } catch (error) {
    console.error("[api/bug-report] fetch failed", error);
    return fail("Internal Server Error", 500);
  }
}
