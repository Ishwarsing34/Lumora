"use client";

import { CountUp, formatNumber } from "@/components/motion";
import type { Summary, SummaryWithChange } from "@/data-access/stats";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Clock, Eye, Layers, LogOut, Users } from "lucide-react";
import { DeltaChip, HUE_BG, HUE_TEXT, HUE_VAR, type Hue } from "./shared";

export type MetricKey = "visitors" | "pageviews";

const KPIS: {
  key: keyof Summary;
  label: string;
  hue: Hue;
  icon: typeof Users;
  format: (v: number) => string;
  invert?: boolean;
  chart?: MetricKey;
}[] = [
  {
    key: "visitors",
    label: "Unique visitors",
    hue: "aqua",
    icon: Users,
    format: (v) => formatNumber(Math.round(v)),
    chart: "visitors",
  },
  {
    key: "pageviews",
    label: "Pageviews",
    hue: "violet",
    icon: Eye,
    format: (v) => formatNumber(Math.round(v)),
    chart: "pageviews",
  },
  {
    key: "bounceRate",
    label: "Bounce rate",
    hue: "coral",
    icon: LogOut,
    format: (v) => `${v.toFixed(1)}%`,
    invert: true,
  },
  {
    key: "avgDuration",
    label: "Visit duration",
    hue: "amber",
    icon: Clock,
    format: (v) => formatDuration(v),
  },
  {
    key: "viewsPerSession",
    label: "Views / visit",
    hue: "lime",
    icon: Layers,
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
        const selectable = !!k.chart;
        const active = k.chart === metric;
        const Comp = selectable ? motion.button : motion.div;
        return (
          <Comp
            key={k.key}
            {...(selectable
              ? {
                  onClick: () => onMetric(k.chart!),
                  "aria-pressed": active,
                  type: "button" as const,
                }
              : {})}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: i * 0.06,
              duration: 0.5,
              ease: [0.22, 1, 0.36, 1],
            }}
            whileHover={{ y: -3 }}
            style={{ ["--spot" as string]: HUE_VAR[k.hue] }}
            className={cn(
              "group relative overflow-hidden rounded-2xl border bg-card/70 p-4 text-left backdrop-blur-sm transition-shadow",
              selectable && "cursor-pointer",
              active &&
                "shadow-[0_0_0_1px_hsl(var(--spot)/0.6),0_12px_40px_-12px_hsl(var(--spot)/0.6)]",
              i === 4 && "max-md:col-span-2",
            )}
          >
            {/* hue glow */}
            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute -right-8 -top-8 size-24 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-40",
                HUE_BG[k.hue],
                active && "opacity-50",
              )}
            />
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <k.icon className={cn("size-3.5", HUE_TEXT[k.hue])} />
                {k.label}
              </span>
              <DeltaChip value={summary.change[k.key]} invert={k.invert} />
            </div>
            <div className="mt-3 font-mono text-2xl font-semibold tracking-tight md:text-[1.7rem]">
              <CountUp value={summary.current[k.key]} format={k.format} />
            </div>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground tabular">
              prev {k.format(summary.previous[k.key])}
            </p>
            {active && (
              <motion.span
                layoutId="kpi-active"
                className={cn(
                  "absolute inset-x-4 bottom-0 h-0.5 rounded-full",
                  HUE_BG[k.hue],
                )}
              />
            )}
          </Comp>
        );
      })}
    </div>
  );
}
