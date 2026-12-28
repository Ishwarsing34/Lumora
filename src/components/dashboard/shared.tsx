"use client";

import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import { useEffect, useState, type ReactNode } from "react";

type ChartColor = "lamp" | "ink" | "signal" | "muted" | "border" | "card";

const FALLBACK: Record<ChartColor, string> = {
  lamp: "#ffcb29",
  ink: "#17181c",
  signal: "#254eda",
  muted: "#595c64",
  border: "#d9dbde",
  card: "#ffffff",
};

/**
 * SVG attributes (used by Recharts) can't resolve CSS variables, so read the
 * resolved colours from :root and refresh them when the theme changes.
 */
export function useChartColors() {
  const { resolvedTheme } = useTheme();
  const [colors, setColors] = useState(FALLBACK);
  useEffect(() => {
    const s = getComputedStyle(document.documentElement);
    const v = (name: string) => `hsl(${s.getPropertyValue(name).trim()})`;
    setColors({
      lamp: v("--lamp"),
      ink: v("--ink"),
      signal: v("--signal"),
      muted: v("--muted-foreground"),
      border: v("--border"),
      card: v("--card"),
    });
  }, [resolvedTheme]);
  return colors;
}

export function Panel({
  title,
  icon,
  action,
  className,
  children,
}: {
  title?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "panel flex min-w-0 flex-col overflow-hidden rounded-2xl",
        className,
      )}
    >
      {(title || action) && (
        <header className="flex min-h-[3.25rem] flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border px-4 py-2">
          <h3 className="flex items-center gap-2 text-[15px] font-bold [&_svg]:size-4">
            {icon}
            {title}
          </h3>
          {action}
        </header>
      )}
      <div className="flex-1">{children}</div>
    </section>
  );
}

export function DeltaChip({
  value,
  invert = false,
  className,
}: {
  value: number | null;
  /** true when a decrease is good (e.g. bounce rate) */
  invert?: boolean;
  className?: string;
}) {
  if (value === null) {
    return (
      <span
        className={cn(
          "rounded-md bg-muted px-1.5 py-0.5 text-xs font-bold text-muted-foreground",
          className,
        )}
      >
        new
      </span>
    );
  }
  const up = value > 0;
  const good = value === 0 ? null : invert ? !up : up;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium tabular",
        good === null && "bg-muted text-muted-foreground",
        good === true && "bg-good/10 text-good",
        good === false && "bg-bad/10 text-bad",
        className,
      )}
    >
      {up ? "▲" : value < 0 ? "▼" : "•"} {Math.abs(value)}%
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  hint,
}: {
  icon?: ReactNode;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 p-6 text-center">
      {icon && (
        <div className="text-muted-foreground [&_svg]:size-7">{icon}</div>
      )}
      <p className="font-bold">{title}</p>
      {hint && <p className="max-w-xs text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
