"use client";

import { formatNumber } from "@/components/motion";
import type { SeriesPoint } from "@/data-access/stats";
import { format } from "date-fns";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MetricKey } from "./kpi-strip";
import { useAuroraColors } from "./shared";

const LABEL: Record<MetricKey, string> = {
  visitors: "Visitors",
  pageviews: "Pageviews",
};

export function TrafficChart({
  series,
  metric,
  granularity,
}: {
  series: SeriesPoint[];
  metric: MetricKey;
  granularity: "hour" | "day" | "week";
}) {
  const c = useAuroraColors();
  const main = metric === "visitors" ? c.aqua : c.violet;
  const other: MetricKey = metric === "visitors" ? "pageviews" : "visitors";
  const otherColor = metric === "visitors" ? c.violet : c.aqua;

  const fmtTick = (iso: string) =>
    format(new Date(iso), granularity === "hour" ? "HH:mm" : "MMM d");
  const fmtFull = (iso: string) =>
    format(
      new Date(iso),
      granularity === "hour"
        ? "EEE, MMM d · HH:mm"
        : granularity === "week"
          ? "'Week of' MMM d"
          : "EEE, MMM d yyyy",
    );

  return (
    <div
      className="h-[300px] w-full px-1 pb-2 pt-4 md:h-[340px]"
      role="img"
      aria-label={`${LABEL[metric]} over time`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={series}
          margin={{ top: 8, right: 24, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="fill-main" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={main} stopOpacity={0.45} />
              <stop offset="100%" stopColor={main} stopOpacity={0} />
            </linearGradient>
            <filter id="glow" height="300%" width="300%" x="-100%" y="-100%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke={c.border}
            strokeDasharray="3 6"
          />
          <XAxis
            dataKey="bucket"
            tickFormatter={fmtTick}
            tickLine={false}
            axisLine={false}
            minTickGap={32}
            interval="preserveStartEnd"
            padding={{ left: 8, right: 8 }}
            tick={{
              fill: c.muted,
              fontSize: 11,
              fontFamily: "var(--font-mono)",
            }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={44}
            allowDecimals={false}
            tickFormatter={(v) => formatNumber(v)}
            tick={{
              fill: c.muted,
              fontSize: 11,
              fontFamily: "var(--font-mono)",
            }}
          />
          <Tooltip
            cursor={{
              stroke: main,
              strokeOpacity: 0.4,
              strokeDasharray: "4 4",
            }}
            content={({ active, payload, label }) =>
              active && payload?.length ? (
                <div className="glass rounded-xl px-3 py-2 text-xs shadow-2xl">
                  <p className="mb-1.5 font-medium">{fmtFull(String(label))}</p>
                  {(["visitors", "pageviews"] as MetricKey[]).map((k) => (
                    <p
                      key={k}
                      className="flex items-center justify-between gap-6"
                    >
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span
                          className="size-2 rounded-full"
                          style={{
                            background: k === "visitors" ? c.aqua : c.violet,
                          }}
                        />
                        {LABEL[k]}
                      </span>
                      <span className="font-mono tabular">
                        {formatNumber(Number(payload[0].payload[k]), {
                          compact: false,
                        })}
                      </span>
                    </p>
                  ))}
                </div>
              ) : null
            }
          />
          <Area
            type="monotone"
            dataKey={other}
            stroke={otherColor}
            strokeOpacity={0.35}
            strokeWidth={1.5}
            strokeDasharray="4 4"
            fill="none"
            animationDuration={900}
          />
          <Area
            key={metric}
            type="monotone"
            dataKey={metric}
            stroke={main}
            strokeWidth={2.5}
            fill="url(#fill-main)"
            filter="url(#glow)"
            activeDot={{
              r: 5,
              strokeWidth: 2,
              stroke: main,
              fill: "hsl(var(--background))",
            }}
            animationDuration={1200}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
