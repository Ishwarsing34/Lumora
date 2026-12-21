"use client";

import { formatNumber } from "@/components/motion";
import { Favicon } from "@/components/globals/favicon";
import { cn } from "@/lib/utils";
import { useModal } from "@/store/store";
import { motion } from "framer-motion";
import { ArrowUpRight, FilePenLine, Trash2 } from "lucide-react";
import Link from "next/link";

const HUES = [
  "--aurora-violet",
  "--aurora-aqua",
  "--aurora-coral",
  "--aurora-amber",
  "--aurora-lime",
];

function Sparkline({ data, hue }: { data: number[]; hue: string }) {
  const w = 220;
  const h = 56;
  const max = Math.max(1, ...data);
  const pts = data.map((v, i) => [
    (i / Math.max(data.length - 1, 1)) * w,
    h - 4 - (v / max) * (h - 10),
  ]);
  const line = pts
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${w},${h} L0,${h} Z`;
  const id = `spark-${hue.slice(9)}`;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-14 w-full"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={`hsl(var(${hue}))`} stopOpacity="0.35" />
          <stop offset="100%" stopColor={`hsl(var(${hue}))`} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <motion.path
        d={line}
        fill="none"
        stroke={`hsl(var(${hue}))`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

export const ProjectCard = ({
  data,
  spark,
  index = 0,
}: {
  data: Project;
  spark: number[];
  index?: number;
}) => {
  const { onOpen } = useModal();
  const hue = HUES[index % HUES.length];
  const href = `/projects/${encodeURIComponent(data.domain)}`;
  const total = spark.reduce((a, b) => a + b, 0);
  const half = Math.floor(spark.length / 2);
  const prev = spark.slice(0, half).reduce((a, b) => a + b, 0);
  const curr = spark.slice(half).reduce((a, b) => a + b, 0);
  const delta = prev ? Math.round(((curr - prev) / prev) * 100) : null;

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: index * 0.06,
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -4 }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
      }}
      style={{ ["--spot" as string]: `var(${hue})` }}
      className="spotlight group relative flex flex-col overflow-hidden rounded-2xl border bg-card/70 backdrop-blur-sm transition-shadow hover:shadow-[0_20px_50px_-20px_hsl(var(--spot)/0.6)]"
    >
      <Link
        href={href}
        className="absolute inset-0 z-0"
        aria-label={`Open ${data.name} analytics`}
      />
      <div className="pointer-events-none relative z-10 flex items-start gap-3 p-5 pb-2">
        <Favicon domain={data.domain} size={32} className="rounded-lg" />
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-1 truncate font-semibold">
            {data.name}
            <ArrowUpRight className="size-4 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
          </h2>
          <p className="truncate font-mono text-xs text-muted-foreground">
            {data.domain}
          </p>
        </div>
        <div className="pointer-events-auto flex gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
          <button
            onClick={() => onOpen("editProject", data)}
            aria-label={`Edit ${data.name}`}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <FilePenLine className="size-4" />
          </button>
          <button
            onClick={() => onOpen("deleteProject", data)}
            aria-label={`Delete ${data.name}`}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-aurora-coral/15 hover:text-aurora-coral"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      <p className="pointer-events-none relative z-10 line-clamp-2 min-h-[2.5rem] px-5 text-sm text-muted-foreground">
        {data.description || "No description provided"}
      </p>
      <div className="pointer-events-none relative z-10 mt-3 flex items-end justify-between px-5">
        <div>
          <p className="font-mono text-xl font-semibold tabular">
            {formatNumber(total)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            pageviews · 14 days
          </p>
        </div>
        {delta !== null && (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 font-mono text-[11px]",
              delta >= 0
                ? "bg-aurora-lime/15 text-aurora-lime"
                : "bg-aurora-coral/15 text-aurora-coral",
            )}
          >
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}%
          </span>
        )}
      </div>
      <div className="pointer-events-none relative z-10 mt-2">
        <Sparkline data={spark} hue={hue} />
      </div>
    </motion.article>
  );
};
