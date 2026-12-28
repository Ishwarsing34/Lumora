"use client";

import { Panel } from "@/components/dashboard/shared";
import { Button } from "@/components/ui/button";
import type { AgentReport } from "@/lib/incidents";
import { cn } from "@/lib/utils";
import axios from "axios";
import {
  Bot,
  CheckCheck,
  ChevronDown,
  ListTree,
  MessageSquare,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Step = {
  id: string;
  kind: string;
  title: string;
  data: Record<string, unknown> | null;
  durationMs: number | null;
};
type Run = {
  id: string;
  provider: string;
  model: string;
  status: string;
  error: string | null;
  costUsd: number;
  seconds: number | null;
  report: AgentReport | null;
  steps: Step[];
};

const TOOL_LABEL: Record<string, string> = {
  check_site: "Loaded the site",
  get_traffic: "Compared traffic",
  get_breakdown: "Looked at where visits come from",
  get_page_health: "Checked page speed and missing pages",
  get_history: "Read past checks and incidents",
  search_memory: "Searched your past fixes and runbooks",
};
const STEP_ICON = { thought: MessageSquare, tool: Wrench, check: CheckCheck };

export function Investigation({
  incidentId,
  run,
}: {
  incidentId: string;
  run: Run | null;
}) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const [needsModel, setNeedsModel] = useState(false);
  const running = run?.status === "running";

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => router.refresh(), 1500);
    return () => clearInterval(timer);
  }, [running, router]);

  const start = async () => {
    setStarting(true);
    try {
      await axios.post(`/api/incidents/${incidentId}/investigate`);
      router.refresh();
    } catch (e) {
      const message = axios.isAxiosError(e) && e.response?.data?.message;
      toast.error(message || "Could not start. Try again.");
      setNeedsModel(String(message).includes("Settings"));
    } finally {
      setStarting(false);
    }
  };

  const button = (
    <Button
      size="sm"
      variant={run?.report ? "outline" : "lamp"}
      disabled={starting || running}
      onClick={start}
    >
      <Bot />
      {running ? "Investigating…" : run ? "Run again" : "Investigate"}
    </Button>
  );

  return (
    <>
      <Panel title="What happened" icon={<Bot />} action={button}>
        <div className="p-5" aria-live="polite">
          {run?.report ? (
            <Report report={run.report} memories={memoriesIn(run.steps)} />
          ) : running ? (
            <p>The agent is looking into it. Each step appears below.</p>
          ) : run ? (
            <p className="text-bad">{run.error}</p>
          ) : (
            <p className="text-muted-foreground">
              Let the AI agent look into this. It checks the site, compares
              traffic with a normal week and explains what it finds.
            </p>
          )}
          {needsModel && (
            <Link
              href="/settings?tab=ai"
              className="mt-3 inline-block font-bold text-signal underline underline-offset-2"
            >
              Choose an AI model
            </Link>
          )}
        </div>
        {run && !running && (
          <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground">
            {run.provider === "practice"
              ? "Practice run: scripted, not AI"
              : run.model}
            {run.seconds !== null && ` · ${run.seconds.toFixed(1)} seconds`}
            {run.costUsd > 0 && ` · about $${run.costUsd.toFixed(4)}`}
          </p>
        )}
      </Panel>

      {run && run.steps.length > 0 && (
        <Panel title="How it got there" icon={<ListTree />}>
          <ol className="divide-y divide-border">
            {run.steps.map((s) => (
              <StepRow key={s.id} step={s} />
            ))}
          </ol>
        </Panel>
      )}
    </>
  );
}

type Memory = {
  ref: string;
  type: string;
  title: string;
  site: string | null;
  date: string;
};

/** Everything the agent was shown from memory, by reference. */
function memoriesIn(steps: Step[]) {
  return new Map(
    steps
      .filter((s) => s.kind === "tool" && s.title === "search_memory")
      .flatMap(
        (s) =>
          (s.data?.result as { memories?: Memory[] } | undefined)?.memories ??
          [],
      )
      .map((m) => [m.ref, m]),
  );
}

const memoryHref = (ref: string) => {
  const [type, id] = ref.split(":");
  return type === "incident" ? `/incidents/${id}` : `/runbooks#${id}`;
};

function Report({
  report,
  memories,
}: {
  report: AgentReport;
  memories: Map<string, Memory>;
}) {
  const used = (report.usedMemory ?? []).flatMap((r) => memories.get(r) ?? []);
  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-prose text-xl font-bold leading-snug">
        {report.summary}
      </p>
      <div>
        <h4 className="text-sm font-bold">
          Likely cause{" "}
          <span
            className={cn(
              "ml-1 rounded-md px-1.5 py-0.5 text-xs",
              report.confidence === "high"
                ? "bg-good/10 text-good"
                : report.confidence === "medium"
                  ? "bg-warn/10 text-warn"
                  : "bg-muted text-muted-foreground",
            )}
          >
            {report.confidence} confidence
          </span>
        </h4>
        <p className="mt-1 max-w-prose">{report.likelyCause}</p>
      </div>
      {report.suggestedActions.length > 0 && (
        <div>
          <h4 className="text-sm font-bold">What to do</h4>
          <ol className="mt-1 max-w-prose list-decimal space-y-1 pl-5">
            {report.suggestedActions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ol>
        </div>
      )}
      {used.length > 0 && (
        <div>
          <h4 className="text-sm font-bold">From your own notes</h4>
          <ul className="mt-1 max-w-prose space-y-1">
            {used.map((m) => (
              <li key={m.ref}>
                <Link
                  href={memoryHref(m.ref)}
                  className="font-bold text-signal underline underline-offset-2"
                >
                  {m.title}
                </Link>{" "}
                <span className="text-sm text-muted-foreground">
                  {m.type === "past incident"
                    ? `Past incident, ${m.date}`
                    : "Runbook"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {report.evidence.length > 0 && (
        <div>
          <h4 className="text-sm font-bold">Evidence</h4>
          <ul className="mt-1 max-w-prose divide-y divide-border">
            {report.evidence.map((e, i) => (
              <li key={i} className="flex gap-3 py-2">
                <span className="mt-0.5 h-fit rounded bg-marker px-1.5 text-xs font-bold leading-5">
                  {e.source}
                </span>
                {e.claim}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function StepRow({ step }: { step: Step }) {
  const Icon = STEP_ICON[step.kind as keyof typeof STEP_ICON] ?? Wrench;
  const source = step.data?.source as string | undefined;
  const title =
    step.kind === "tool" ? (TOOL_LABEL[step.title] ?? step.title) : step.title;
  return (
    <li>
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-sm hover:bg-muted [&::-webkit-details-marker]:hidden">
          <Icon className="size-4 shrink-0 text-muted-foreground" />
          <span className="flex-1">
            {title}
            {source && (
              <span className="ml-2 rounded bg-marker px-1.5 text-xs font-bold leading-5">
                {source}
              </span>
            )}
          </span>
          {step.durationMs !== null && (
            <span className="text-xs text-muted-foreground">
              {(step.durationMs / 1000).toFixed(1)}s
            </span>
          )}
          <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words bg-muted px-4 py-3 font-mono text-xs">
          {step.kind === "thought"
            ? String(step.data?.text ?? "")
            : JSON.stringify(step.data, null, 2)}
        </pre>
      </details>
    </li>
  );
}
