"use client";

import { CountUp, formatNumber } from "@/components/motion";
import type { Summary, SummaryWithChange } from "@/data-access/stats";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DeltaChip } from "./shared";

export type MetricKey = "visitors" | "pageviews";

const KPIS: {
  key: keyof Summary;
  label: string;
  format: (v: number) => string;
  invert?: boolean;
  chart?: MetricKey;
}[] = [
  {
    key: "visitors",
    label: "Unique visitors",
    format: (v) => formatNumber(Math.round(v)),
    chart: "visitors",
  },
  {
    key: "pageviews",
    label: "Pageviews",
    format: (v) => formatNumber(Math.round(v)),
    chart: "pageviews",
  },
  {
    key: "bounceRate",
    label: "Bounce rate",
    format: (v) => `${v.toFixed(1)}%`,
    invert: true,
  },
  {
    key: "avgDuration",
    label: "Visit duration",
    format: (v) => formatDuration(v),
  },
  {
    key: "viewsPerSession",
    label: "Views / visit",
    format: (v) => v.toFixed(2),
  },
];

export function KpiStrip({
  summary,
  metric,
  onMetric,
}: {
  summary: SummaryWithChange;
  metric: MetricKey;
  onMetric: (m: MetricKey) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {KPIS.map((k, i) => {
        const active = !!k.chart && k.chart === metric;
        const body = (
          <>
            <span className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold">{k.label}</span>
              <DeltaChip
                value={summary.change[k.key]}
                invert={k.invert}
                className={active ? "bg-lamp-ink/10 text-lamp-ink" : undefined}
              />
            </span>
            <span className="mt-4 block text-3xl font-bold tracking-[-0.03em] md:text-4xl">
              <CountUp value={summary.current[k.key]} format={k.format} />
            </span>
            <span
              className={cn(
                "mt-1 block text-xs tabular",
                active ? "text-lamp-ink/75" : "text-muted-foreground",
              )}
            >
              {k.format(summary.previous[k.key])} the period before
            </span>
          </>
        );
        const base = cn(
          "block w-full rounded-2xl p-4 text-left",
          i === 4 && "max-md:col-span-2",
        );
        return k.chart ? (
          <button
            key={k.key}
            type="button"
            aria-pressed={active}
            onClick={() => onMetric(k.chart!)}
            className={cn(
              base,
              "panel press",
              active && "!bg-lamp !text-lamp-ink",
            )}
          >
            {body}
          </button>
        ) : (
          <div key={k.key} className={cn(base, "panel")}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
