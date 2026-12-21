"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { useEffect, useState, type ReactNode } from "react";

export type Hue = "violet" | "aqua" | "coral" | "lime" | "amber";

export const HUE_VAR: Record<Hue, string> = {
  violet: "var(--aurora-violet)",
  aqua: "var(--aurora-aqua)",
  coral: "var(--aurora-coral)",
  lime: "var(--aurora-lime)",
  amber: "var(--aurora-amber)",
};

export const HUE_TEXT: Record<Hue, string> = {
  violet: "text-aurora-violet",
  aqua: "text-aurora-aqua",
  coral: "text-aurora-coral",
  lime: "text-aurora-lime",
  amber: "text-aurora-amber",
};

export const HUE_BG: Record<Hue, string> = {
  violet: "bg-aurora-violet",
  aqua: "bg-aurora-aqua",
  coral: "bg-aurora-coral",
  lime: "bg-aurora-lime",
  amber: "bg-aurora-amber",
};

/**
 * SVG attributes (used by Recharts) can't resolve CSS variables, so read the
 * resolved aurora colours from :root and refresh them when the theme changes.
 */
export function useAuroraColors() {
  const { resolvedTheme } = useTheme();
  const [colors, setColors] = useState<
    Record<Hue | "muted" | "border" | "fg", string>
  >({
    violet: "#8b5cf6",
    aqua: "#22d3ee",
    coral: "#fb7185",
    lime: "#a3e635",
    amber: "#fbbf24",
    muted: "#8b8b98",
    border: "#23232c",
    fg: "#f4f4f8",
  });
  useEffect(() => {
    const s = getComputedStyle(document.documentElement);
    const v = (name: string) => `hsl(${s.getPropertyValue(name).trim()})`;
    setColors({
      violet: v("--aurora-violet"),
      aqua: v("--aurora-aqua"),
      coral: v("--aurora-coral"),
      lime: v("--aurora-lime"),
      amber: v("--aurora-amber"),
      muted: v("--muted-foreground"),
      border: v("--border"),
      fg: v("--foreground"),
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
  hue = "violet",
}: {
  title?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
  hue?: Hue;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
      }}
      style={{ ["--spot" as string]: HUE_VAR[hue] }}
      className={cn(
        "spotlight flex flex-col rounded-2xl border bg-card/70 backdrop-blur-sm",
        className,
      )}
    >
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
          <h3 className="flex items-center gap-2 text-sm font-medium">
            {icon && (
              <span className={cn("[&_svg]:size-4", HUE_TEXT[hue])}>
                {icon}
              </span>
            )}
            {title}
          </h3>
          {action}
        </header>
      )}
      <div className="flex-1">{children}</div>
    </motion.section>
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
          "rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground",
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
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-medium tabular",
        good === null && "bg-muted text-muted-foreground",
        good === true && "bg-aurora-lime/15 text-aurora-lime",
        good === false && "bg-aurora-coral/15 text-aurora-coral",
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
      <p className="text-sm font-medium">{title}</p>
      {hint && <p className="max-w-xs text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
