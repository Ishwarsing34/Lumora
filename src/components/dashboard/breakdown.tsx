"use client";

import { formatNumber } from "@/components/motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BreakdownRow } from "@/data-access/stats";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Maximize2, Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { EmptyState, HUE_BG, Panel, type Hue } from "./shared";

export type BreakdownTab = {
  id: string;
  label: string;
  rows: BreakdownRow[];
  renderKey?: (key: string) => ReactNode;
  metric?: "visitors" | "pageviews";
};

function Rows({
  rows,
  hue,
  renderKey,
  metric,
  total,
}: {
  rows: BreakdownRow[];
  hue: Hue;
  renderKey?: (key: string) => ReactNode;
  metric: "visitors" | "pageviews";
  total: number;
}) {
  const max = Math.max(1, ...rows.map((r) => r[metric]));
  return (
    <ul className="flex flex-col gap-1">
      {rows.map((r, i) => {
        const pct = total ? Math.round((r[metric] / total) * 1000) / 10 : 0;
        return (
          <li
            key={r.key}
            className="group relative flex items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-sm"
          >
            <motion.span
              aria-hidden
              initial={{ width: 0 }}
              animate={{ width: `${(r[metric] / max) * 100}%` }}
              transition={{
                duration: 0.8,
                delay: i * 0.03,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={cn(
                "absolute inset-y-0 left-0 rounded-lg opacity-[0.13] transition-opacity group-hover:opacity-25",
                HUE_BG[hue],
              )}
            />
            <span className="relative z-10 min-w-0 truncate" title={r.key}>
              {renderKey ? renderKey(r.key) : r.key}
            </span>
            <span className="relative z-10 flex shrink-0 items-center gap-3 font-mono text-xs tabular">
              <span className="w-10 text-right text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                {pct}%
              </span>
              <span className="w-12 text-right">{formatNumber(r[metric])}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function BreakdownCard({
  title,
  icon,
  hue,
  tabs,
  limit = 8,
  className,
}: {
  title: string;
  icon: ReactNode;
  hue: Hue;
  tabs: BreakdownTab[];
  limit?: number;
  className?: string;
}) {
  const [active, setActive] = useState(tabs[0].id);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const tab = tabs.find((t) => t.id === active) ?? tabs[0];
  const metric = tab.metric ?? "visitors";
  const total = useMemo(
    () => tab.rows.reduce((s, r) => s + r[metric], 0),
    [tab, metric],
  );
  const filtered = useMemo(
    () => tab.rows.filter((r) => r.key.toLowerCase().includes(q.toLowerCase())),
    [tab, q],
  );

  return (
    <Panel
      hue={hue}
      className={className}
      title={title}
      icon={icon}
      action={
        <div className="flex items-center gap-1">
          {tabs.length > 1 &&
            tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setActive(t.id)}
                aria-pressed={t.id === active}
                className={cn(
                  "relative rounded-md px-2 py-0.5 text-xs transition-colors",
                  t.id === active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t.id === active && (
                  <motion.span
                    layoutId={`bd-${title}`}
                    className="absolute inset-0 -z-10 rounded-md bg-muted"
                  />
                )}
                {t.label}
              </button>
            ))}
          {tab.rows.length > limit && (
            <button
              onClick={() => setOpen(true)}
              aria-label={`View all ${title.toLowerCase()}`}
              className="ml-1 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Maximize2 className="size-3.5" />
            </button>
          )}
        </div>
      }
    >
      <div className="flex items-center justify-between px-4 pb-1 pt-3 text-[10px] uppercase tracking-wider text-muted-foreground">
        <span>{tab.label}</span>
        <span>{metric}</span>
      </div>
      <div className="px-1.5 pb-3">
        {tab.rows.length ? (
          <Rows
            rows={tab.rows.slice(0, limit)}
            hue={hue}
            renderKey={tab.renderKey}
            metric={metric}
            total={total}
          />
        ) : (
          <EmptyState
            title="No data yet"
            hint="Nothing recorded for this period."
          />
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glass max-w-2xl border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {title} · {tab.label}
            </DialogTitle>
          </DialogHeader>
          <label className="glass flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
            <Search className="size-4 text-muted-foreground" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Search ${tab.label.toLowerCase()}…`}
              className="w-full bg-transparent outline-none"
            />
          </label>
          <div className="max-h-[60vh] overflow-y-auto pr-1">
            <Rows
              rows={filtered}
              hue={hue}
              renderKey={tab.renderKey}
              metric={metric}
              total={total}
            />
          </div>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
