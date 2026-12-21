"use client";

import { CountUp, formatNumber } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EventRow, GoalStat, PerfRow } from "@/data-access/stats";
import { formatMs } from "@/lib/format";
import { cn } from "@/lib/utils";
import axios from "axios";
import { motion } from "framer-motion";
import {
  Download,
  ExternalLink,
  Gauge,
  MousePointerClick,
  Plus,
  ScrollText,
  Target,
  Trash2,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState, Panel } from "./shared";

/* ───────────── Events & goals ───────────── */

const TYPE_LABEL: Record<string, string> = {
  event: "Custom",
  outbound_click: "Outbound",
  download: "Download",
  form_submit: "Form",
};

export function EventsPanel({ events }: { events: EventRow[] }) {
  const custom = events.filter((e) => e.type === "event");
  const max = Math.max(1, ...custom.map((e) => e.count));
  return (
    <Panel hue="violet" title="Custom events" icon={<Zap />}>
      {custom.length ? (
        <ul className="flex flex-col gap-1 p-2">
          {custom.map((e, i) => (
            <li
              key={e.name}
              className="relative flex items-center justify-between rounded-lg px-3 py-2 text-sm"
            >
              <motion.span
                aria-hidden
                className="absolute inset-y-0 left-0 rounded-lg bg-aurora-violet/15"
                initial={{ width: 0 }}
                animate={{ width: `${(e.count / max) * 100}%` }}
                transition={{ delay: i * 0.04, duration: 0.7 }}
              />
              <span className="relative">{e.name}</span>
              <span className="relative flex gap-4 font-mono text-xs tabular">
                <span className="text-muted-foreground">
                  {formatNumber(e.visitors)} uniq
                </span>
                <span>{formatNumber(e.count)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<Zap />}
          title="No custom events yet"
          hint={
            'Send one with window.lumora.event("cta", "Signup") from your site.'
          }
        />
      )}
    </Panel>
  );
}

export function GoalsPanel({
  goals,
  projectId,
  editable,
}: {
  goals: GoalStat[];
  projectId: string;
  editable: boolean;
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    name: "",
    kind: "event" as "event" | "path",
    value: "",
  });
  const [busy, setBusy] = useState(false);

  const add = async () => {
    if (!form.name || !form.value)
      return toast.error("Give the goal a name and a value");
    setBusy(true);
    try {
      await axios.post(`/api/project/${projectId}/goals`, form);
      toast.success("Goal created");
      setForm({ name: "", kind: "event", value: "" });
      setAdding(false);
      router.refresh();
    } catch (e) {
      toast.error(
        axios.isAxiosError(e)
          ? (e.response?.data?.message ?? "Failed")
          : "Failed",
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async (goalId: string) => {
    await axios
      .delete(`/api/project/${projectId}/goals?goalId=${goalId}`)
      .catch(() => null);
    router.refresh();
  };

  return (
    <Panel
      hue="lime"
      title="Goals & conversions"
      icon={<Target />}
      action={
        editable && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setAdding((a) => !a)}
          >
            <Plus /> Goal
          </Button>
        )
      }
    >
      {adding && (
        <motion.form
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
          className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3"
        >
          <Input
            placeholder="Goal name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="h-8 w-36"
          />
          <select
            aria-label="Goal type"
            value={form.kind}
            onChange={(e) =>
              setForm({ ...form, kind: e.target.value as "event" | "path" })
            }
            className="h-8 rounded-md border bg-transparent px-2 text-sm"
          >
            <option value="event">Event name</option>
            <option value="path">Page visit</option>
          </select>
          <Input
            placeholder={form.kind === "event" ? "Signup" : "/thank-you"}
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
            className="h-8 flex-1"
          />
          <Button size="sm" type="submit" disabled={busy}>
            Save
          </Button>
        </motion.form>
      )}
      {goals.length ? (
        <ul className="flex flex-col divide-y divide-border/60">
          {goals.map((g, i) => (
            <li key={g.id} className="group flex items-center gap-4 px-4 py-3">
              <div className="relative size-12 shrink-0">
                <svg viewBox="0 0 36 36" className="size-12 -rotate-90">
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    className="stroke-muted"
                    strokeWidth="3"
                  />
                  <motion.circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    className="stroke-aurora-lime"
                    strokeWidth="3"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: Math.min(g.rate / 100, 1) }}
                    transition={{
                      duration: 1.1,
                      delay: i * 0.1,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                </svg>
                <span className="absolute inset-0 grid place-items-center font-mono text-[10px] tabular">
                  {g.rate}%
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{g.name}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {g.kind === "event" ? "event" : "visit"} · {g.value}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-sm tabular">
                  <CountUp value={g.conversions} />
                </p>
                <p className="text-[10px] text-muted-foreground">conversions</p>
              </div>
              {editable && (
                <button
                  aria-label={`Delete goal ${g.name}`}
                  onClick={() => remove(g.id)}
                  className="rounded-md p-1 text-muted-foreground opacity-0 transition hover:text-aurora-coral group-hover:opacity-100 focus:opacity-100"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<Target />}
          title="No goals yet"
          hint="Track conversions like signups or purchases by adding a goal for a custom event or a page."
        />
      )}
    </Panel>
  );
}

/* ───────────── Engagement ───────────── */

export function ScrollFunnel({
  scroll,
  sessions,
}: {
  scroll: { depth: number; sessions: number }[];
  sessions: number;
}) {
  return (
    <Panel hue="amber" title="Scroll depth" icon={<ScrollText />}>
      {scroll.length ? (
        <div className="flex h-[240px] items-end gap-3 p-5">
          {[25, 50, 75, 90].map((d, i) => {
            const s = scroll.find((x) => x.depth === d)?.sessions ?? 0;
            const pct = sessions
              ? Math.min(100, Math.round((s / sessions) * 100))
              : 0;
            return (
              <div
                key={d}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="font-mono text-xs tabular">{pct}%</span>
                <motion.div
                  className="w-full rounded-t-xl bg-gradient-to-t from-aurora-amber/30 to-aurora-amber"
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(pct, 2)}%` }}
                  transition={{
                    duration: 0.9,
                    delay: i * 0.1,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
                <span className="font-mono text-[11px] text-muted-foreground">
                  {d}%
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<ScrollText />} title="No scroll data yet" />
      )}
      <p className="px-5 pb-4 text-xs text-muted-foreground">
        Share of visits that scrolled at least this far down a page.
      </p>
    </Panel>
  );
}

export function InteractionsPanel({ events }: { events: EventRow[] }) {
  const rows = events.filter((e) => e.type !== "event");
  return (
    <Panel
      hue="aqua"
      title="Outbound links, downloads & forms"
      icon={<MousePointerClick />}
    >
      {rows.length ? (
        <ul className="flex flex-col divide-y divide-border/60">
          {rows.map((e) => (
            <li
              key={e.type + e.name}
              className="flex items-center gap-3 px-4 py-2.5 text-sm"
            >
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                  e.type === "outbound_click" &&
                    "bg-aurora-aqua/15 text-aurora-aqua",
                  e.type === "download" &&
                    "bg-aurora-amber/15 text-aurora-amber",
                  e.type === "form_submit" &&
                    "bg-aurora-violet/15 text-aurora-violet",
                )}
              >
                {TYPE_LABEL[e.type] ?? e.type}
              </span>
              <span className="min-w-0 flex-1 truncate" title={e.name}>
                {e.name}
              </span>
              {e.type === "outbound_click" && (
                <ExternalLink className="size-3.5 text-muted-foreground" />
              )}
              {e.type === "download" && (
                <Download className="size-3.5 text-muted-foreground" />
              )}
              <span className="font-mono text-xs tabular">
                {formatNumber(e.count)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<MousePointerClick />}
          title="No interactions recorded"
          hint="Outbound clicks, file downloads and form submits are tracked automatically."
        />
      )}
    </Panel>
  );
}

/* ───────────── Performance ───────────── */

const rating = (ms: number) =>
  ms <= 2500 ? "good" : ms <= 4000 ? "ok" : "poor";
const RATING_CLS = {
  good: "text-aurora-lime",
  ok: "text-aurora-amber",
  poor: "text-aurora-coral",
} as const;
const RATING_STROKE = {
  good: "stroke-aurora-lime",
  ok: "stroke-aurora-amber",
  poor: "stroke-aurora-coral",
} as const;

function Gauge3({
  label,
  ms,
  delay,
}: {
  label: string;
  ms: number;
  delay: number;
}) {
  const r = rating(ms);
  const frac = Math.min(ms / 6000, 1);
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative size-28">
        <svg viewBox="0 0 100 60" className="w-full">
          <path
            d="M10 55 A40 40 0 0 1 90 55"
            fill="none"
            className="stroke-muted"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <motion.path
            d="M10 55 A40 40 0 0 1 90 55"
            fill="none"
            className={RATING_STROKE[r]}
            strokeWidth="8"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: frac }}
            transition={{ duration: 1.2, delay, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <span
          className={cn(
            "absolute inset-x-0 bottom-6 text-center font-mono text-lg font-semibold tabular",
            RATING_CLS[r],
          )}
        >
          {formatMs(ms)}
        </span>
      </div>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

export function PerformancePanel({
  perf,
}: {
  perf: {
    overall: { samples: number; p50: number; p75: number; p95: number };
    pages: PerfRow[];
  };
}) {
  if (!perf.overall.samples) {
    return (
      <Panel hue="coral" title="Page load performance" icon={<Gauge />}>
        <EmptyState
          icon={<Gauge />}
          title="No performance samples yet"
          hint="Load timings are collected automatically on every page load."
        />
      </Panel>
    );
  }
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Panel
        hue="coral"
        title="Page load time"
        icon={<Gauge />}
        className="lg:col-span-2"
      >
        <div className="flex flex-wrap items-center justify-around gap-2 p-4">
          <Gauge3 label="Median (p50)" ms={perf.overall.p50} delay={0} />
          <Gauge3 label="p75" ms={perf.overall.p75} delay={0.1} />
          <Gauge3 label="p95" ms={perf.overall.p95} delay={0.2} />
        </div>
        <p className="px-4 pb-4 text-xs text-muted-foreground">
          {formatNumber(perf.overall.samples, { compact: false })} samples ·
          good ≤ 2.5 s, poor &gt; 4 s (p75 is what Google uses for Core Web
          Vitals).
        </p>
      </Panel>
      <Panel
        hue="amber"
        title="Slowest pages (p75)"
        icon={<Zap />}
        className="lg:col-span-3"
      >
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-2 font-normal">Page</th>
              <th className="px-2 py-2 text-right font-normal">p50</th>
              <th className="px-2 py-2 text-right font-normal">p75</th>
              <th className="px-4 py-2 text-right font-normal">p95</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {perf.pages.map((p) => (
              <tr key={p.path}>
                <td className="max-w-[220px] truncate px-4 py-2">{p.path}</td>
                <td className="px-2 py-2 text-right font-mono text-xs tabular text-muted-foreground">
                  {formatMs(p.p50)}
                </td>
                <td
                  className={cn(
                    "px-2 py-2 text-right font-mono text-xs font-semibold tabular",
                    RATING_CLS[rating(p.p75)],
                  )}
                >
                  {formatMs(p.p75)}
                </td>
                <td className="px-4 py-2 text-right font-mono text-xs tabular text-muted-foreground">
                  {formatMs(p.p95)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
