import "server-only";
import prisma from "@/lib/db";
import { unstable_cache } from "next/cache";
import { checkProject, probe, type CheckResult } from "./monitoring";

const FULL_CHECK_MS = 15 * 60_000;

export type Watched = { projectId: string; domain: string; down: boolean };

const loadWatched = async (): Promise<Watched[]> => {
  const monitors = await prisma.monitor.findMany({
    where: { uptime: true },
    select: { projectId: true, project: { select: { domain: true } } },
    take: 500,
  });
  const down = await prisma.incident.findMany({
    where: {
      kind: "site_down",
      status: "open",
      projectId: { in: monitors.map((m) => m.projectId) },
    },
    select: { projectId: true },
  });
  const downIds = new Set(down.map((d) => d.projectId));
  return monitors.map((m) => ({
    projectId: m.projectId,
    domain: m.project.domain,
    down: downIds.has(m.projectId),
  }));
};

/**
 * The sites to look at, remembered between full checks. The key changes every
 * 15 minutes, so the list is never older than that.
 */
export const watched = (now = Date.now()) =>
  unstable_cache(
    loadWatched,
    ["watchlist", String(Math.floor(now / FULL_CHECK_MS))],
    { revalidate: 3600 },
  )();

/**
 * Loads each site without touching the database, so a serverless one can stay
 * asleep. Only a site that went down or came back gets a proper check.
 */
export async function quickCheck() {
  const deadline = Date.now() + 45_000;
  const queue = [...(await watched())];
  const total: CheckResult = { opened: [], resolved: [], tasks: [] };
  let checked = 0;
  let changed = 0;
  let failed = 0;
  const worker = async () => {
    while (queue.length && Date.now() < deadline) {
      const site = queue.shift()!;
      try {
        const { ok } = await probe(site.domain);
        checked++;
        if (ok !== site.down) continue;
        changed++;
        const r = await checkProject(site.projectId);
        total.opened.push(...r.opened);
        total.resolved.push(...r.resolved);
        total.tasks.push(...r.tasks);
      } catch (e) {
        failed++;
        console.error("[monitor] quick check failed", site.projectId, e);
      }
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
  return { ...total, checked, changed, failed, notReached: queue.length };
}
