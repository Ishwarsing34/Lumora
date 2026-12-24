"use client";

import { CountUp, LiveDot, formatNumber } from "@/components/motion";
import { cn } from "@/lib/utils";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { useEffect, useId, useRef, useState } from "react";

const POINTS = [22, 30, 26, 38, 34, 48, 44, 58, 52, 66, 60, 78, 70, 88, 82];
const W = 400;
const H = 120;

function buildPath(pts: number[]) {
  const step = W / (pts.length - 1);
  const xy = pts.map((p, i) => [i * step, H - 10 - (p / 100) * (H - 24)]);
  let d = `M ${xy[0][0]} ${xy[0][1]}`;
  for (let i = 1; i < xy.length; i++) {
    const [px, py] = xy[i - 1];
    const [x, y] = xy[i];
    const cx = (px + x) / 2;
    d += ` C ${cx} ${py}, ${cx} ${y}, ${x} ${y}`;
  }
  return d;
}

const LINE = buildPath(POINTS);
const AREA = `${LINE} L ${W} ${H} L 0 ${H} Z`;

const KPIS = [
  {
    label: "Visitors",
    value: 12840,
    change: "+12.4%",
    up: true,
    color: "text-aurora-aqua",
    chip: "bg-aurora-aqua/15 text-aurora-aqua",
  },
  {
    label: "Pages viewed",
    value: 38210,
    change: "+8.1%",
    up: true,
    color: "text-aurora-violet",
    chip: "bg-aurora-violet/15 text-aurora-violet",
  },
  {
    label: "Left quickly",
    value: 38.2,
    change: "-3.2%",
    up: false,
    suffix: "%",
    color: "text-aurora-coral",
    chip: "bg-aurora-coral/15 text-aurora-coral",
  },
];

const PAGES = [
  { path: "Home", pct: 92, hue: "bg-aurora-violet" },
  { path: "Prices", pct: 64, hue: "bg-aurora-aqua" },
  { path: "Our story", pct: 41, hue: "bg-aurora-coral" },
  { path: "Contact us", pct: 27, hue: "bg-aurora-amber" },
];

export function LivePreview({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const gid = useId().replace(/:/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(12);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 120, damping: 18 });
  const sy = useSpring(my, { stiffness: 120, damping: 18 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-6, 6]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [6, -6]);

  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => {
      setLive((v) =>
        Math.min(19, Math.max(8, v + (Math.random() > 0.5 ? 1 : -1))),
      );
    }, 2600);
    return () => clearInterval(t);
  }, [reduce]);

  const onMove = (e: React.MouseEvent) => {
    if (reduce) return;
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={cn("relative [perspective:1200px]", className)}
      role="img"
      aria-label="Preview of the Lumora dashboard showing visitors, pages viewed, how many left quickly, a visitor chart and the most popular pages"
    >
      {/* floating chips */}
      <div
        aria-hidden
        className="glass absolute -left-3 -top-4 z-20 hidden animate-float items-center gap-2 rounded-full px-3 py-1.5 text-xs shadow-lg sm:flex"
      >
        <span className="size-1.5 rounded-full bg-aurora-aqua" /> New visitor
        from India
      </div>
      <div
        aria-hidden
        className="glass absolute -right-2 top-1/2 z-20 hidden animate-float items-center gap-2 rounded-full px-3 py-1.5 text-xs shadow-lg [animation-delay:-2s] sm:flex"
      >
        <span className="size-1.5 rounded-full bg-aurora-violet" /> New sign-up
        <b className="font-mono text-aurora-lime">+1</b>
      </div>
      <div
        aria-hidden
        className="glass absolute -bottom-4 left-10 z-20 hidden animate-float items-center gap-2 rounded-full px-3 py-1.5 text-xs shadow-lg [animation-delay:-4s] sm:flex"
      >
        <span className="size-1.5 rounded-full bg-aurora-coral" /> Someone in
        Germany is reading Prices
      </div>

      <motion.div
        style={
          reduce
            ? undefined
            : { rotateX, rotateY, transformStyle: "preserve-3d" }
        }
        className="glass gradient-border relative rounded-3xl p-4 shadow-[0_30px_80px_-30px_hsl(var(--aurora-violet)/0.55)] sm:p-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5" aria-hidden>
            <span className="size-2.5 rounded-full bg-aurora-coral/80" />
            <span className="size-2.5 rounded-full bg-aurora-amber/80" />
            <span className="size-2.5 rounded-full bg-aurora-lime/80" />
          </div>
          <div className="flex items-center gap-2 rounded-full bg-aurora-lime/15 px-2.5 py-1 font-mono text-[11px] font-medium text-aurora-lime">
            <LiveDot className="size-2" />
            LIVE · <span className="tabular">{live}</span> visitors
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {KPIS.map((k) => (
            <div
              key={k.label}
              className="rounded-2xl border border-border/60 bg-background/40 p-2.5 sm:p-3"
            >
              <p className="text-[11px] text-muted-foreground">{k.label}</p>
              <p
                className={cn(
                  "mt-1 font-mono text-lg font-semibold sm:text-2xl",
                  k.color,
                )}
              >
                <CountUp
                  value={k.value}
                  format={(v) =>
                    k.suffix
                      ? `${v.toFixed(1)}${k.suffix}`
                      : formatNumber(v, { compact: false })
                  }
                />
              </p>
              <span
                className={cn(
                  "mt-1 inline-block rounded-full px-1.5 py-0.5 font-mono text-[10px]",
                  k.chip,
                )}
              >
                {k.up ? "▲" : "▼"} {k.change}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-3 rounded-2xl border border-border/60 bg-background/40 p-3">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-28 w-full sm:h-36"
            preserveAspectRatio="none"
            aria-hidden
          >
            <defs>
              <linearGradient id={`${gid}-fill`} x1="0" x2="0" y1="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="hsl(var(--aurora-violet))"
                  stopOpacity="0.45"
                />
                <stop
                  offset="100%"
                  stopColor="hsl(var(--aurora-violet))"
                  stopOpacity="0"
                />
              </linearGradient>
              <linearGradient id={`${gid}-line`} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="hsl(var(--aurora-violet))" />
                <stop offset="60%" stopColor="hsl(var(--aurora-aqua))" />
                <stop offset="100%" stopColor="hsl(var(--aurora-coral))" />
              </linearGradient>
            </defs>
            {[30, 60, 90].map((y) => (
              <line
                key={y}
                x1="0"
                x2={W}
                y1={y}
                y2={y}
                stroke="hsl(var(--border))"
                strokeDasharray="3 5"
              />
            ))}
            <motion.path
              d={AREA}
              fill={`url(#${gid}-fill)`}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 1.2 }}
            />
            <motion.path
              d={LINE}
              fill="none"
              stroke={`url(#${gid}-line)`}
              strokeWidth="2.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.8, delay: 0.6, ease: "easeInOut" }}
            />
          </svg>
        </div>

        <ul className="mt-3 space-y-2 rounded-2xl border border-border/60 bg-background/40 p-3">
          {PAGES.map((p, i) => (
            <li key={p.path} className="flex items-center gap-3 text-xs">
              <span className="w-24 truncate text-muted-foreground">
                {p.path}
              </span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/10">
                <motion.span
                  className={cn("block h-full origin-left rounded-full", p.hue)}
                  style={{ width: `${p.pct}%` }}
                  initial={reduce ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: 1,
                    delay: 1 + i * 0.12,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </span>
              <span className="w-8 text-right font-mono tabular">{p.pct}%</span>
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}
