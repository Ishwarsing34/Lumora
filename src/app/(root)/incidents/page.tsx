import { auth } from "@/auth";
import { EmptyState, Panel } from "@/components/dashboard/shared";
import prisma from "@/lib/db";
import { env } from "@/lib/env";
import { KIND_LABEL } from "@/lib/incidents";
import { formatDistanceToNow } from "date-fns";
import { BellRing, Siren } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MonitorRow } from "./_components/monitor-row";
import { IncidentStatus } from "./_components/incident-status";

export const dynamic = "force-dynamic";
export const metadata = { title: "Incidents" };

export default async function IncidentsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const ownerId = session.user.id;
  const [projects, incidents, credential] = await Promise.all([
    prisma.project.findMany({
      where: { ownerId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        domain: true,
        monitor: true,
        siteChecks: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    }),
    prisma.incident.findMany({
      where: { project: { ownerId } },
      orderBy: { startedAt: "desc" },
      take: 50,
      include: {
        project: { select: { name: true } },
        runs: {
          orderBy: { startedAt: "desc" },
          take: 1,
          select: { status: true },
        },
      },
    }),
    prisma.aiCredential.findUnique({
      where: { userId: ownerId },
      select: { id: true },
    }),
  ]);

  return (
    <div className="flex w-full flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold md:text-4xl">Incidents</h1>
        <p className="text-muted-foreground">
          Lumora watches your websites and tells you when something is wrong.
          {!credential && (
            <>
              {" "}
              <Link
                href="/settings?tab=ai"
                className="font-bold text-signal underline underline-offset-2"
              >
                Add an AI model
              </Link>{" "}
              to find out why, too.
            </>
          )}
        </p>
      </div>

      <Panel title="Alerts" icon={<BellRing />}>
        {!env.RESEND_API_KEY && (
          <p className="border-b border-border bg-warn/10 px-4 py-2 text-sm text-warn">
            Email isn&apos;t set up on this server, so alerts only show here.
          </p>
        )}
        {projects.length === 0 ? (
          <EmptyState
            title="No websites yet"
            hint="Add a project first, then turn alerts on for it here."
          />
        ) : (
          <ul className="divide-y divide-border">
            {projects.map((p) => (
              <MonitorRow
                key={p.id}
                project={{ id: p.id, name: p.name, domain: p.domain }}
                monitor={
                  p.monitor && {
                    uptime: p.monitor.uptime,
                    traffic: p.monitor.traffic,
                    email: p.monitor.email,
                    lastCheckedAt:
                      p.monitor.lastCheckedAt?.toISOString() ?? null,
                  }
                }
                lastOk={p.siteChecks[0]?.ok ?? null}
              />
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="History" icon={<Siren />}>
        {incidents.length === 0 ? (
          <EmptyState
            title="No incidents"
            hint="When a site goes down or its traffic looks unusual, it appears here."
          />
        ) : (
          <ul className="divide-y divide-border">
            {incidents.map((i) => (
              <li key={i.id}>
                <Link
                  href={`/incidents/${i.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-muted"
                >
                  <IncidentStatus status={i.status} />
                  <span className="min-w-0 flex-1 basis-60">
                    <span className="block font-bold">{i.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {KIND_LABEL[i.kind] ?? i.kind}, {i.project.name}
                    </span>
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {i.runs[0]?.status === "done" && "Explained · "}
                    {i.runs[0]?.status === "running" && "Investigating · "}
                    {formatDistanceToNow(i.startedAt, { addSuffix: true })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
