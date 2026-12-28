import { auth } from "@/auth";
import prisma from "@/lib/db";
import { KIND_LABEL, type AgentReport } from "@/lib/incidents";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FixNote } from "../_components/fix-note";
import { IncidentStatus } from "../_components/incident-status";
import { Investigation } from "../_components/investigation";
import { LocalTime } from "../_components/local-time";

export const dynamic = "force-dynamic";
export const metadata = { title: "Incident" };

const FACTS: Record<string, string> = {
  status: "Site answered",
  error: "Error",
  latencyMs: "Response time (ms)",
  pageviewsLastHour: "Pageviews in the last hour",
  usualForThisHour: "Usual for this hour",
};
const EMAIL_KIND: Record<string, string> = {
  opened: "First alert",
  investigated: "Findings",
  resolved: "All clear",
};

export default async function IncidentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const incident = await prisma.incident.findFirst({
    where: { id, project: { ownerId: session.user.id } },
    include: {
      project: { select: { name: true, domain: true } },
      alerts: { orderBy: { createdAt: "asc" } },
      runs: {
        orderBy: { startedAt: "desc" },
        take: 1,
        include: { steps: { orderBy: { seq: "asc" } } },
      },
    },
  });
  if (!incident) notFound();
  const run = incident.runs[0];
  const facts = Object.entries(
    incident.details as Record<string, string | number | null>,
  ).filter(([k, v]) => k in FACTS && v !== null);

  return (
    <div className="flex w-full max-w-5xl flex-col gap-6 p-4 md:p-8">
      <header className="flex flex-col gap-3">
        <Link
          href="/incidents"
          className="flex w-fit items-center gap-1.5 text-sm font-bold text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Incidents
        </Link>
        <h1 className="text-3xl font-bold md:text-4xl">{incident.title}</h1>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
          <IncidentStatus status={incident.status} />
          <span>{KIND_LABEL[incident.kind] ?? incident.kind}</span>
          <span>{incident.project.domain}</span>
          <span>
            Started <LocalTime iso={incident.startedAt.toISOString()} />
          </span>
          {incident.resolvedAt && (
            <span>
              Ended <LocalTime iso={incident.resolvedAt.toISOString()} />
            </span>
          )}
        </p>
      </header>

      <dl className="flex flex-wrap gap-x-10 gap-y-3 border-y border-border py-4">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-muted-foreground">{FACTS[k]}</dt>
            <dd className="text-xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>

      <Investigation
        incidentId={incident.id}
        run={
          run
            ? {
                id: run.id,
                model: run.model,
                provider: run.provider,
                status: run.status,
                error: run.error,
                costUsd: run.costUsd,
                seconds: run.finishedAt
                  ? (run.finishedAt.getTime() - run.startedAt.getTime()) / 1000
                  : null,
                report: run.report as AgentReport | null,
                steps: run.steps.map((s) => ({
                  id: s.id,
                  kind: s.kind,
                  title: s.title,
                  data: s.data as Record<string, unknown> | null,
                  durationMs: s.durationMs,
                })),
              }
            : null
        }
      />

      <FixNote incidentId={incident.id} fix={incident.fix} />

      {incident.alerts.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-bold">Emails</h2>
          <ul className="divide-y divide-border border-y border-border text-sm">
            {incident.alerts.map((a) => (
              <li key={a.id} className="flex flex-wrap gap-x-4 py-2">
                <span className="w-24 font-bold">{EMAIL_KIND[a.kind]}</span>
                <span className="flex-1 text-muted-foreground">
                  {a.status === "sent"
                    ? "Sent"
                    : a.status === "skipped"
                      ? `Not sent: ${a.error}`
                      : "Could not be sent"}
                </span>
                <LocalTime iso={a.createdAt.toISOString()} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
