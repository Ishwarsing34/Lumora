"use client";

import { formatNumber } from "@/components/motion";
import type { BreakdownRow } from "@/data-access/stats";
import { flagEmoji } from "@/lib/format";
import { AnimatePresence, motion } from "framer-motion";
import { Globe2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Panel, useChartColors } from "./shared";

type Shape = { code: string; name: string; d: string };

// Fetched once per tab (and HTTP-cached), shared by every map instance.
let shapesPromise: Promise<Shape[]> | null = null;
function useWorldShapes() {
  const [shapes, setShapes] = useState<Shape[] | null>(null);
  useEffect(() => {
    let alive = true;
    shapesPromise ??= fetch("/world-shapes.json")
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => {
        shapesPromise = null;
        return [];
      });
    shapesPromise.then((s) => alive && setShapes(s));
    return () => {
      alive = false;
    };
  }, []);
  return shapes;
}

export function WorldMap({
  countries,
  className,
}: {
  countries: BreakdownRow[];
  className?: string;
}) {
  const c = useChartColors();
  const shapes = useWorldShapes();
  const [hover, setHover] = useState<{
    shape: Shape;
    x: number;
    y: number;
  } | null>(null);
  const byCode = useMemo(
    () => new Map(countries.map((r) => [r.key, r.visitors])),
    [countries],
  );
  const max = Math.max(1, ...countries.map((r) => r.visitors));
  const total = countries.reduce((s, r) => s + r.visitors, 0);

  // perceptual scaling: sqrt makes small countries still visible
  const intensity = (v: number) => (v ? 0.18 + 0.82 * Math.sqrt(v / max) : 0);

  return (
    <Panel
      title="Visitors around the world"
      icon={<Globe2 />}
      className={className}
      action={
        <span className="tabular text-xs text-muted-foreground">
          {countries.length} countries
        </span>
      }
    >
      <div
        className="relative flex h-full items-center"
        onMouseLeave={() => setHover(null)}
      >
        <svg
          viewBox="0 0 960 470"
          className="h-auto w-full"
          role="img"
          aria-label="World map of visitors by country"
        >
          {!shapes && (
            <rect
              width="960"
              height="470"
              rx="12"
              className="shimmer"
              fill="currentColor"
              opacity={0.04}
            />
          )}
          {(shapes ?? []).map((s, i) => {
            const v = byCode.get(s.code) ?? 0;
            const a = intensity(v);
            return (
              <motion.path
                key={s.code + i}
                d={s.d}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: Math.min(i * 0.004, 0.6), duration: 0.5 }}
                fill={hover?.shape === s ? c.lamp : v ? c.ink : c.muted}
                fillOpacity={hover?.shape === s ? 1 : v ? a : 0.14}
                stroke={c.card}
                strokeWidth={0.6}
                className="cursor-pointer"
                onMouseMove={(e) => {
                  const r = (
                    e.currentTarget.ownerSVGElement as SVGSVGElement
                  ).getBoundingClientRect();
                  setHover({
                    shape: s,
                    x: e.clientX - r.left,
                    y: e.clientY - r.top,
                  });
                }}
              />
            );
          })}
        </svg>

        <AnimatePresence>
          {hover && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="sticker pointer-events-none absolute z-20 rounded-lg px-2.5 py-1.5 text-sm"
              style={{ left: hover.x + 12, top: hover.y + 12 }}
            >
              <p className="font-medium">
                {flagEmoji(hover.shape.code)} {hover.shape.name}
              </p>
              <p className="text-muted-foreground tabular">
                {formatNumber(byCode.get(hover.shape.code) ?? 0, {
                  compact: false,
                })}{" "}
                visitors
                {total
                  ? ` · ${Math.round(((byCode.get(hover.shape.code) ?? 0) / total) * 1000) / 10}%`
                  : ""}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* legend */}
        <div className="absolute bottom-3 left-4 flex items-center gap-2 tabular text-xs text-muted-foreground">
          <span>0</span>
          <span
            className="h-1.5 w-24 rounded-full"
            style={{
              background: `linear-gradient(90deg, ${c.ink.replace(")", " / 0.18)")}, ${c.ink})`,
            }}
          />
          <span>{formatNumber(max)}</span>
        </div>
      </div>
    </Panel>
  );
}
