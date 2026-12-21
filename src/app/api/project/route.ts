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

export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;

  const limited = await limitOr429("mutation", user.id);
  if (limited) return limited;

  const parsed = projectInputSchema.safeParse(await readJson(req));
  if (!parsed.success) return zodFail(parsed.error);
  const values = parsed.data;

  try {
    const existing = await prisma.project.findUnique({
      where: { domain: values.domain },
      select: { id: true },
    });
    if (existing) return fail("Domain already exists", 409);

    const project = await prisma.project.create({
      data: { ...values, owner: { connect: { id: user.id } } },
    });

    revalidateTag("projects");
    revalidatePath("/projects");

    return json({ project, message: "Project created", success: true }, 201);
  } catch (error) {
    console.error("[api/project] create failed", error);
    return fail("Internal Server Error", 500);
  }
}
