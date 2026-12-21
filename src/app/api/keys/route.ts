import { fail, json, limitOr429, readJson, requireUser } from "@/lib/api";
import prisma from "@/lib/db";
import { generateApiKey } from "@/lib/project-access";
import { z } from "zod";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const keys = await prisma.apiKey.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      prefix: true,
      createdAt: true,
      lastUsedAt: true,
    },
  });
  return json({ success: true, keys });
}

export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const limited = await limitOr429("mutation", user.id);
  if (limited) return limited;

  const parsed = z
    .object({ name: z.string().trim().min(1).max(80) })
    .safeParse(await readJson(req));
  if (!parsed.success) return fail("Name is required", 400);
  if ((await prisma.apiKey.count({ where: { userId: user.id } })) >= 10) {
    return fail("You can have at most 10 API keys", 400);
  }

  const { key, prefix, hashedKey } = generateApiKey();
  const record = await prisma.apiKey.create({
    data: { userId: user.id, name: parsed.data.name, prefix, hashedKey },
    select: {
      id: true,
      name: true,
      prefix: true,
      createdAt: true,
      lastUsedAt: true,
    },
  });
  // The plain key is only ever shown once
  return json({ success: true, key, record }, 201);
}
