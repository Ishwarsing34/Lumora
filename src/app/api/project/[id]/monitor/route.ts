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
import { checkProject } from "@/use-cases/monitoring";
import { after } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type Ctx = { params: Promise<{ id: string }> };

const settings = z.object({
  enabled: z.boolean(),
  uptime: z.boolean().default(true),
  traffic: z.boolean().default(true),
  email: z.boolean().default(true),
});

async function ownedProject(ctx: Ctx) {
  const { id } = await ctx.params;
  const { user, response } = await requireUser();
  if (!user) return { response } as const;
  const project = await getOwnedProject(id, user.id);
  if (!project) return { response: fail("Project not found", 404) } as const;
  const limited = await limitOr429("fetch", user.id);
  return limited ? ({ response: limited } as const) : ({ project } as const);
}

/** Turn alerts on, off or change what they cover. */
export async function PUT(req: Request, ctx: Ctx) {
  const { project, response } = await ownedProject(ctx);
  if (!project) return response;
  const parsed = settings.safeParse(await readJson(req));
  if (!parsed.success) return zodFail(parsed.error);
  const { enabled, ...data } = parsed.data;
  if (!enabled) {
    await prisma.monitor.deleteMany({ where: { projectId: project.id } });
    return json({ success: true, monitor: null });
  }
  const monitor = await prisma.monitor.upsert({
    where: { projectId: project.id },
    create: { projectId: project.id, ...data },
    update: data,
  });
  return json({ success: true, monitor });
}

/** Check now. */
export async function POST(_req: Request, ctx: Ctx) {
  const { project, response } = await ownedProject(ctx);
  if (!project) return response;
  const monitor = await prisma.monitor.findUnique({
    where: { projectId: project.id },
  });
  if (!monitor) return fail("Turn alerts on first", 400);
  const { opened, resolved, tasks } = await checkProject(project.id);
  after(() => Promise.allSettled(tasks.map((t) => t())));
  const last = await prisma.siteCheck.findFirst({
    where: { projectId: project.id },
    orderBy: { createdAt: "desc" },
  });
  return json({ success: true, opened, resolved, check: last });
}
