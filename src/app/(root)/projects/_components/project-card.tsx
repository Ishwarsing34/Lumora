"use client";

import { formatNumber } from "@/components/motion";
import { Favicon } from "@/components/globals/favicon";
import { cn } from "@/lib/utils";
import { useModal } from "@/store/store";
import { FilePenLine, Trash2 } from "lucide-react";
import Link from "next/link";

function Sparkline({ data }: { data: number[] }) {
  const max = Math.max(1, ...data);
  return (
    <div className="flex h-16 items-end gap-[3px]" aria-hidden>
      {data.map((v, i) => (
        <span
          key={i}
          className={cn(
            "flex-1 rounded-t-[3px]",
            i === data.length - 1 ? "bg-lamp" : "bg-ink/15",
          )}
          style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

export const ProjectCard = ({
  data,
  spark,
}: {
  data: Project;
  spark: number[];
}) => {
  const { onOpen } = useModal();
  const href = `/projects/${encodeURIComponent(data.domain)}`;
  const total = spark.reduce((a, b) => a + b, 0);
  const half = Math.floor(spark.length / 2);
  const prev = spark.slice(0, half).reduce((a, b) => a + b, 0);
  const curr = spark.slice(half).reduce((a, b) => a + b, 0);
  const delta = prev ? Math.round(((curr - prev) / prev) * 100) : null;

  return (
    <article className="panel press group relative flex flex-col rounded-2xl p-5">
      <Link
        href={href}
        className="absolute inset-0 rounded-2xl"
        aria-label={`Open ${data.name} analytics`}
      />
      <div className="pointer-events-none relative flex items-start gap-3">
        <Favicon domain={data.domain} size={36} className="rounded-lg" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold leading-tight">
            {data.name}
          </h2>
          <p className="truncate text-sm text-muted-foreground">
            {data.domain}
          </p>
        </div>
        <div className="pointer-events-auto flex gap-1">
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
            className="rounded-md p-1.5 text-muted-foreground hover:bg-bad/10 hover:text-bad"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      <p className="pointer-events-none relative mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">
        {data.description || "No description"}
      </p>
      <div className="pointer-events-none relative mt-4 grid grid-cols-[auto_1fr] items-end gap-6">
        <div>
          <p className="text-4xl font-bold leading-none tracking-[-0.03em]">
            {formatNumber(total)}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            views in 14 days
            {delta !== null && (
              <span
                className={cn(
                  "ml-1.5 font-bold",
                  delta >= 0 ? "text-good" : "text-bad",
                )}
              >
                {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}%
              </span>
            )}
          </p>
        </div>
        <Sparkline data={spark} />
      </div>
    </article>
  );
};
