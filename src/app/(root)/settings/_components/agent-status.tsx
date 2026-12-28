import { Button } from "@/components/ui/button";
import type { AgentStatus as Status } from "@/lib/incidents";
import { formatDistanceToNow } from "date-fns";
import { Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

const RESULT: Record<string, string> = {
  done: "found an explanation",
  running: "is still running",
  failed: "didn't finish",
};

/** What the agent is set up to do, what it's doing now, and what to do next. */
export function AgentStatus({
  status,
  autoRun,
  using,
  spending,
  connected,
  children,
}: {
  status: Status;
  autoRun: boolean;
  using: string;
  spending: string | null;
  connected: boolean;
  /** Buttons for changing the setup */
  children: ReactNode;
}) {
  const { watching, openIncidents, lastRun } = status;
  const now =
    lastRun?.status === "running"
      ? "Investigating an incident right now."
      : watching === 0
        ? "Waiting. No website has alerts on yet, so it has nothing to watch for."
        : openIncidents > 0
          ? `${openIncidents} open ${openIncidents === 1 ? "incident" : "incidents"}. See what it found on the Incidents page.`
          : "Standing by. Nothing is wrong, so there's nothing to investigate.";

  return (
    <section aria-label="Agent status" className="flex flex-col gap-5 p-5">
      <div>
        <h3 className="text-lg font-bold">
          {connected ? "Your agent is ready" : "Your settings are saved"}
        </h3>
        <p className="text-sm text-muted-foreground">Using {using}</p>
        {spending && (
          <p className="text-sm text-muted-foreground">{spending}</p>
        )}
      </div>
      {connected ? (
        <p>
          <span className="font-bold">Now: </span>
          {now}
        </p>
      ) : (
        <p className="rounded-lg bg-warn/10 px-3 py-2 text-sm text-warn">
          The agent service isn&apos;t connected to this server yet, so
          investigations won&apos;t run.
        </p>
      )}
      <ol className="flex max-w-2xl flex-col gap-3 text-sm">
        <Step n={1} done>
          <b>Key saved.</b> It costs nothing until an investigation runs.
        </Step>
        <Step n={2} done={watching > 0}>
          {watching > 0 ? (
            <>
              <b>
                Alerts are on for {watching}{" "}
                {watching === 1 ? "website" : "websites"}.
              </b>{" "}
              Lumora keeps checking {watching === 1 ? "it" : "them"} for you.
            </>
          ) : (
            <>
              <b>Turn on alerts for a website.</b> Do this on the Incidents
              page.
            </>
          )}
        </Step>
        <Step n={3}>
          <b>If a site goes down or its traffic looks wrong,</b>{" "}
          {autoRun
            ? "the agent looks into it by itself and explains the cause and what to do."
            : "open the incident and click Investigate. The agent won't start by itself, because that's switched off in your setup."}
        </Step>
      </ol>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button asChild variant={watching ? "outline" : "lamp"}>
          <Link href="/incidents">
            {watching ? "Open Incidents" : "Turn on alerts"}
          </Link>
        </Button>
        {children}
      </div>
      {lastRun && (
        <p className="text-sm text-muted-foreground">
          Last investigation{" "}
          <Link
            href={`/incidents/${lastRun.incidentId}`}
            className="font-bold text-signal underline underline-offset-2"
          >
            {RESULT[lastRun.status] ?? lastRun.status}
          </Link>
          , started{" "}
          {formatDistanceToNow(new Date(lastRun.startedAt), {
            addSuffix: true,
          })}
        </p>
      )}
    </section>
  );
}

function Step({
  n,
  done,
  children,
}: {
  n: number;
  done?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`mt-px grid size-6 shrink-0 place-items-center rounded-full border border-line text-xs font-bold ${done ? "bg-lamp text-lamp-ink" : ""}`}
      >
        {done ? <Check className="size-3.5" aria-label="Done" /> : n}
      </span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}
