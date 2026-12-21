"use client";

import { LiveDot } from "@/components/motion";
import { AnimatePresence, motion } from "framer-motion";
import { Radio } from "lucide-react";
import { useEffect, useState } from "react";
import { Panel } from "./shared";

type Live = { visitors: number; pages: { path: string; visitors: number }[] };

/** Polls the live endpoint every 10 s (pauses while the tab is hidden). */
export function useLiveVisitors(
  projectId: string,
  initial: Live,
  shareToken?: string | null,
) {
  const [live, setLive] = useState(initial);
  useEffect(() => {
    let stop = false;
    const url = `/api/project/${projectId}/live${shareToken ? `?token=${encodeURIComponent(shareToken)}` : ""}`;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.ok && !stop) {
          const j = await res.json();
          setLive({ visitors: j.visitors, pages: j.pages });
        }
      } catch {
        /* offline — keep last value */
      }
    };
    const id = setInterval(tick, 10_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      stop = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [projectId, shareToken]);
  return live;
}

export function LiveBadge({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-aurora-lime/30 bg-aurora-lime/10 px-3 py-1 text-xs font-medium text-aurora-lime">
      <LiveDot />
      <span className="relative inline-flex h-4 min-w-[1ch] overflow-hidden font-mono tabular">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={count}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {count}
          </motion.span>
        </AnimatePresence>
      </span>
      online now
    </span>
  );
}

export function LiveCard({
  live,
  className,
}: {
  live: Live;
  className?: string;
}) {
  const max = Math.max(1, ...live.pages.map((p) => p.visitors));
  return (
    <Panel
      hue="lime"
      title="Right now"
      icon={<Radio />}
      className={className}
      action={<LiveDot />}
    >
      <div className="flex flex-col gap-4 p-4">
        <div>
          <div className="flex items-baseline gap-2">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={live.visitors}
                initial={{ y: 16, opacity: 0, filter: "blur(4px)" }}
                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                exit={{ y: -16, opacity: 0 }}
                className="font-mono text-5xl font-semibold text-aurora-lime tabular"
              >
                {live.visitors}
              </motion.span>
            </AnimatePresence>
            <span className="text-sm text-muted-foreground">
              active visitors
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Last 5 minutes · refreshes every 10 s
          </p>
        </div>
        <ul className="flex flex-col gap-2">
          {live.pages.length === 0 && (
            <li className="text-xs text-muted-foreground">
              No one is browsing right now.
            </li>
          )}
          {live.pages.map((p) => (
            <li key={p.path} className="text-xs">
              <div className="mb-1 flex justify-between gap-2">
                <span className="truncate">{p.path}</span>
                <span className="font-mono tabular">{p.visitors}</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-muted">
                <motion.div
                  className="h-full rounded-full bg-aurora-lime"
                  initial={{ width: 0 }}
                  animate={{ width: `${(p.visitors / max) * 100}%` }}
                  transition={{ duration: 0.6 }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}
