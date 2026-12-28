"use client";

import { formatNumber } from "@/components/motion";
import type { SeriesPoint } from "@/data-access/stats";
import { format } from "date-fns";
import { useTheme } from "next-themes";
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
import { useChartColors } from "./shared";

const LABEL: Record<MetricKey, string> = {
  visitors: "Visitors",
  pageviews: "Pageviews",
};

export function TrafficLegend({ metric }: { metric: MetricKey }) {
  const other: MetricKey = metric === "visitors" ? "pageviews" : "visitors";
  return (
    <p className="flex items-center gap-4 text-sm">
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-4 rounded-[3px] border-t-2 border-ink bg-lamp" />
        {LABEL[metric]}
      </span>
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <span className="w-4 border-t-2 border-dashed border-signal" />
        {LABEL[other]}
      </span>
    </p>
  );
}

export function TrafficChart({
  series,
  metric,
  granularity,
}: {
  series: SeriesPoint[];
  metric: MetricKey;
  granularity: "hour" | "day" | "week";
}) {
  const c = useChartColors();
  const dark = useTheme().resolvedTheme === "dark";
  const other: MetricKey = metric === "visitors" ? "pageviews" : "visitors";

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
          <CartesianGrid vertical={false} stroke={c.border} />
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
              fontFamily: "var(--tabular)",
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
              fontFamily: "var(--tabular)",
            }}
          />
          <Tooltip
            cursor={{ stroke: c.ink, strokeWidth: 1.5 }}
            content={({ active, payload, label }) =>
              active && payload?.length ? (
                <div className="sticker rounded-xl px-3 py-2 text-sm">
                  <p className="mb-1.5 font-bold">{fmtFull(String(label))}</p>
                  {(["visitors", "pageviews"] as MetricKey[]).map((k) => (
                    <p
                      key={k}
                      className="flex items-center justify-between gap-6"
                    >
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span
                          className="size-2.5 rounded-sm"
                          style={{
                            background: k === metric ? c.lamp : c.signal,
                          }}
                        />
                        {LABEL[k]}
                      </span>
                      <span className="tabular">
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
            key={metric}
            type="monotone"
            dataKey={metric}
            stroke={c.ink}
            strokeWidth={2}
            fill={c.lamp}
            fillOpacity={dark ? 0.28 : 0.75}
            activeDot={{ r: 5, strokeWidth: 2, stroke: c.ink, fill: c.lamp }}
            animationDuration={700}
            animationEasing="ease-out"
          />
          <Area
            type="monotone"
            dataKey={other}
            stroke={c.signal}
            strokeWidth={1.75}
            strokeDasharray="4 4"
            fill="none"
            animationDuration={700}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
