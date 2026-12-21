"use client";

import { RANGE_LABELS, RANGE_PRESETS } from "@/lib/stats/range";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { CalendarRange, Loader2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

export function RangePicker({ current }: { current: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [customOpen, setCustomOpen] = useState(current === "custom");
  const [from, setFrom] = useState(params.get("from") ?? "");
  const [to, setTo] = useState(params.get("to") ?? "");

  const go = (next: Record<string, string | null>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v === null) sp.delete(k);
      else sp.set(k, v);
    }
    startTransition(() =>
      router.push(`${pathname}?${sp.toString()}`, { scroll: false }),
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="radiogroup"
        aria-label="Date range"
        className="glass relative flex items-center rounded-xl p-1"
      >
        {RANGE_PRESETS.map((r) => {
          const active = current === r;
          return (
            <button
              key={r}
              role="radio"
              aria-checked={active}
              title={RANGE_LABELS[r]}
              onClick={() => {
                setCustomOpen(false);
                go({ range: r, from: null, to: null });
              }}
              className={cn(
                "relative z-10 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors",
                active
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {active && (
                <motion.span
                  layoutId="range-pill"
                  className="absolute inset-0 -z-10 rounded-lg bg-primary shadow-[0_4px_20px_-4px_hsl(var(--aurora-violet)/0.8)]"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                />
              )}
              {r.toUpperCase()}
            </button>
          );
        })}
        <button
          aria-label="Custom range"
          aria-expanded={customOpen}
          onClick={() => setCustomOpen((o) => !o)}
          className={cn(
            "relative z-10 rounded-lg px-2.5 py-1.5 text-muted-foreground hover:text-foreground",
            current === "custom" &&
              "bg-primary text-primary-foreground hover:text-primary-foreground",
          )}
        >
          <CalendarRange className="size-3.5" />
        </button>
      </div>

      {customOpen && (
        <motion.form
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (from && to) go({ range: null, from, to });
          }}
          className="glass flex items-center gap-1.5 rounded-xl p-1 text-xs"
        >
          <input
            type="date"
            aria-label="From"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-md bg-transparent px-2 py-1 font-mono outline-none"
          />
          <span className="text-muted-foreground">→</span>
          <input
            type="date"
            aria-label="To"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-md bg-transparent px-2 py-1 font-mono outline-none"
          />
          <button
            type="submit"
            className="rounded-md bg-primary px-2.5 py-1 text-primary-foreground"
          >
            Apply
          </button>
        </motion.form>
      )}

      {pending && (
        <Loader2
          aria-label="Loading"
          className="size-4 animate-spin text-muted-foreground"
        />
      )}
    </div>
  );
}
