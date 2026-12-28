import { fail, json } from "@/lib/api";
import { env } from "@/lib/env";
import { bearerMatches } from "@/lib/secret-box";
import { runMonitor } from "@/use-cases/monitoring";
import { quickCheck, watched } from "@/use-cases/watchlist";
import { after } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Checks every monitored site. Called by a scheduler: a full check every 15
 * minutes, and `?quick=1` in between, which leaves the database asleep unless
 * a site went down or came back.
 */
export async function GET(req: Request) {
  if (!bearerMatches(req.headers.get("authorization"), env.CRON_SECRET)) {
    return fail("Unauthorized", 401);
  }
  const quick = new URL(req.url).searchParams.get("quick") === "1";
  const { tasks, opened, resolved, ...counts } = quick
    ? await quickCheck()
    : await runMonitor();
  // Remember the sites now, while the database is awake anyway
  if (!quick) await watched();
  after(() => Promise.allSettled(tasks.map((t) => t())));
  return json({
    success: true,
    quick,
    ...counts,
    opened: opened.length,
    resolved: resolved.length,
  });
}
export const POST = GET;
