import { fail, json } from "@/lib/api";
import { env } from "@/lib/env";
import { bearerMatches } from "@/lib/secret-box";
import { runMonitor } from "@/use-cases/monitoring";
import { after } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Checks every monitored site. Called by a scheduler every few minutes. */
export async function GET(req: Request) {
  if (!bearerMatches(req.headers.get("authorization"), env.CRON_SECRET)) {
    return fail("Unauthorized", 401);
  }
  const { tasks, opened, resolved, ...counts } = await runMonitor();
  after(() => Promise.allSettled(tasks.map((t) => t())));
  return json({
    success: true,
    ...counts,
    opened: opened.length,
    resolved: resolved.length,
  });
}
export const POST = GET;
