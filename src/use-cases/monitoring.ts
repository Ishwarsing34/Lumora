import "server-only";
import prisma from "@/lib/db";
import { env } from "@/lib/env";
import {
  isHealthyStatus,
  judgeTraffic,
  judgeUptime,
  type Check,
  type IncidentKind,
  type Verdict,
} from "@/lib/monitor/rules";
import { safeFetchText } from "@/lib/safe-fetch";
import { Prisma } from "@prisma/client";
import { sendIncidentEmail } from "./alerts";
import { startInvestigation } from "./investigate";

const HOUR = 3_600_000;
const WEEK = 7 * 24 * HOUR;

export async function probe(domain: string, path = "/"): Promise<Check> {
  const started = Date.now();
  try {
    const { status } = await safeFetchText(
      new URL(path, `https://${domain}`).toString(),
      { timeoutMs: 8000, maxBytes: 200_000 },
    );
    return {
      ok: isHealthyStatus(status),
      status,
      latencyMs: Date.now() - started,
      error: null,
    };
  } catch (e) {
    const err = e as Error & { cause?: { code?: string } };
    const error =
      err.name === "AbortError"
        ? "Timed out after 8 seconds"
        : (err.cause?.code ?? err.message);
    return {
      ok: false,
      status: null,
      latencyMs: Date.now() - started,
      error: error.slice(0, 300),
    };
  }
}

/** Pageviews in the last hour, then the same hour 1–4 weeks earlier. */
async function hourlyPageviews(projectId: string, now: Date) {
  const starts = [0, 1, 2, 3, 4].map(
    (w) => new Date(now.getTime() - w * WEEK - HOUR),
  );
  return Promise.all(
    starts.map((gte) =>
      prisma.event.count({
        where: {
          projectId,
          type: "pageview",
          createdAt: { gte, lt: new Date(gte.getTime() + HOUR) },
        },
      }),
    ),
  );
}

type Task = () => Promise<unknown>;

/** Opens at most one incident per kind; the unique openKey settles races. */
async function openIncident(
  project: { id: string; ownerId: string },
  kind: IncidentKind,
  title: string,
  details: Prisma.InputJsonValue,
): Promise<{ id: string; followUp: Task } | null> {
  const openKey = `${project.id}:${kind}`;
  if (await prisma.incident.findUnique({ where: { openKey } })) return null;
  const incident = await prisma.incident
    .create({
      data: { projectId: project.id, kind, title, details, openKey },
    })
    .catch((e: unknown) => {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === "P2002"
      ) {
        return null;
      }
      throw e;
    });
  if (!incident) return null;

  const followUp = async () => {
    // The plain alert goes out first, whatever happens to the AI part
    await sendIncidentEmail(incident.id, "opened");
    const cred = await prisma.aiCredential.findUnique({
      where: { userId: project.ownerId },
      select: { autoRun: true },
    });
    if (!cred?.autoRun || !env.agentEnabled) return;
    try {
      await (await startInvestigation(incident.id)).execute();
    } catch (e) {
      console.warn("[monitor] auto-investigation skipped:", (e as Error).name);
    }
  };
  return { id: incident.id, followUp };
}

async function resolveIncident(projectId: string, kind: IncidentKind) {
  const incident = await prisma.incident.findUnique({
    where: { openKey: `${projectId}:${kind}` },
    select: { id: true },
  });
  if (!incident) return null;
  const { count } = await prisma.incident.updateMany({
    where: { id: incident.id, status: "open" },
    data: { status: "resolved", resolvedAt: new Date(), openKey: null },
  });
  return count ? incident.id : null;
}

export type CheckResult = {
  opened: string[];
  resolved: string[];
  tasks: Task[];
};

export async function checkProject(projectId: string): Promise<CheckResult> {
  const result: CheckResult = { opened: [], resolved: [], tasks: [] };
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { monitor: true },
  });
  const monitor = project?.monitor;
  if (!project || !monitor) return result;

  const apply = async (
    verdict: Verdict,
    kind: IncidentKind,
    title: string,
    details: Prisma.InputJsonValue,
  ) => {
    if (verdict === "open") {
      const opened = await openIncident(project, kind, title, details);
      if (opened) {
        result.opened.push(opened.id);
        result.tasks.push(opened.followUp);
      }
    } else if (verdict === "resolve") {
      const id = await resolveIncident(project.id, kind);
      if (id) {
        result.resolved.push(id);
        result.tasks.push(() => sendIncidentEmail(id, "resolved"));
      }
    }
  };

  if (monitor.uptime) {
    const checks = [await probe(project.domain)];
    // A single failure can be a blip, so look again before crying wolf
    if (!checks[0].ok) {
      await new Promise((r) => setTimeout(r, 2000));
      checks.unshift(await probe(project.domain));
    }
    await prisma.siteCheck.createMany({
      data: [...checks].reverse().map((c, i) => ({
        projectId: project.id,
        ...c,
        createdAt: new Date(Date.now() + i),
      })),
    });
    await apply(
      judgeUptime(checks),
      "site_down",
      `${project.name} is down`,
      checks[0],
    );
  }

  if (monitor.traffic) {
    const [current, ...past] = await hourlyPageviews(project.id, new Date());
    const t = judgeTraffic(current, past);
    const details = {
      pageviewsLastHour: current,
      usualForThisHour: t.baseline,
    };
    await apply(
      t.spike,
      "traffic_spike",
      `Unusually high traffic on ${project.name}`,
      details,
    );
    await apply(
      t.drop,
      "traffic_drop",
      `Visits to ${project.name} have stopped`,
      details,
    );
  }

  await prisma.monitor.updateMany({
    where: { projectId: project.id },
    data: { lastCheckedAt: new Date() },
  });
  return result;
}

/** Checks every monitored project, five at a time, oldest check first. */
export async function runMonitor() {
  const deadline = Date.now() + 45_000;
  const queue = await prisma.monitor.findMany({
    orderBy: { lastCheckedAt: { sort: "asc", nulls: "first" } },
    select: { projectId: true },
    take: 500,
  });
  const total: CheckResult = { opened: [], resolved: [], tasks: [] };
  let checked = 0;
  let failed = 0;
  const worker = async () => {
    while (queue.length && Date.now() < deadline) {
      const { projectId } = queue.shift()!;
      try {
        const r = await checkProject(projectId);
        total.opened.push(...r.opened);
        total.resolved.push(...r.resolved);
        total.tasks.push(...r.tasks);
        checked++;
      } catch (e) {
        failed++;
        console.error("[monitor] check failed", projectId, e);
      }
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
  await prisma.siteCheck.deleteMany({
    where: { createdAt: { lt: new Date(Date.now() - WEEK) } },
  });
  return { ...total, checked, failed, notReached: queue.length };
}
