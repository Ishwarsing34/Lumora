"use client";

import {
  CountUp,
  LiveDot,
  Reveal,
  SpotlightCard,
  Stagger,
  StaggerItem,
} from "@/components/motion";
import { Features, type FeatureKey } from "@/config/features";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Lock } from "lucide-react";

/* ───────── tiny visuals, one per bento cell ───────── */

function Realtime() {
  return (
    <div className="flex items-end gap-1.5" aria-hidden>
      {[40, 65, 50, 85, 60, 95, 70, 55, 80, 45, 75, 90].map((h, i) => (
        <motion.span
          key={i}
          className="w-full max-w-3 rounded-full bg-aurora-lime/70"
          style={{ height: 8 }}
          whileInView={{ height: h * 0.6 }}
          viewport={{ once: true }}
          transition={{
            duration: 0.7,
            delay: i * 0.05,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
      ))}
      <span className="ml-3 flex items-center gap-2 self-center rounded-full bg-aurora-lime/15 px-3 py-1 font-mono text-xs text-aurora-lime">
        <LiveDot className="size-2" /> <CountUp value={24} /> online
      </span>
    </div>
  );
}

function Goals() {
  const steps = [
    { label: "Visit", pct: 100 },
    { label: "Signup", pct: 62 },
    { label: "Upgrade", pct: 24 },
  ];
  return (
    <div className="space-y-3" aria-hidden>
      {steps.map((s, i) => (
        <div key={s.label}>
          <div className="mb-1 flex justify-between font-mono text-xs text-muted-foreground">
            <span>{s.label}</span>
            <span>{s.pct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-foreground/10">
            <motion.div
              className="h-full origin-left rounded-full bg-gradient-to-r from-aurora-violet to-aurora-coral"
              style={{ width: `${s.pct}%` }}
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, delay: 0.2 + i * 0.15 }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Vitals() {
  const items = [
    { k: "LCP", v: "1.4s", c: "text-aurora-lime" },
    { k: "CLS", v: "0.02", c: "text-aurora-lime" },
    { k: "INP", v: "96ms", c: "text-aurora-aqua" },
  ];
  return (
    <div className="flex gap-2" aria-hidden>
      {items.map((m) => (
        <div
          key={m.k}
          className="flex-1 rounded-xl border border-border/60 bg-background/40 px-2 py-2 text-center"
        >
          <p className="font-mono text-[10px] text-muted-foreground">{m.k}</p>
          <p className={cn("font-mono text-sm font-semibold", m.c)}>{m.v}</p>
        </div>
      ))}
    </div>
  );
}

function Engagement() {
  return (
    <div className="flex items-center gap-4" aria-hidden>
      <svg viewBox="0 0 48 48" className="size-14 -rotate-90">
        <circle
          cx="24"
          cy="24"
          r="19"
          fill="none"
          stroke="hsl(var(--border))"
          strokeWidth="5"
        />
        <motion.circle
          cx="24"
          cy="24"
          r="19"
          fill="none"
          stroke="hsl(var(--aurora-amber))"
          strokeWidth="5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 0.72 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </svg>
      <div>
        <p className="font-mono text-xl font-semibold text-aurora-amber">
          <CountUp value={72} />%
        </p>
        <p className="text-xs text-muted-foreground">avg. scroll depth</p>
      </div>
    </div>
  );
}

function Privacy() {
  return (
    <div className="flex items-center gap-3 font-mono text-xs" aria-hidden>
      <span className="rounded-lg border border-border/60 bg-background/40 px-2 py-1.5 text-muted-foreground">
        203.0.113.42
      </span>
      <span className="text-aurora-coral">→</span>
      <span className="flex items-center gap-1.5 rounded-lg bg-aurora-coral/15 px-2 py-1.5 text-aurora-coral">
        <Lock className="size-3" /> 9f3a…c71e
      </span>
    </div>
  );
}

function Share() {
  return (
    <div className="flex flex-wrap gap-2 font-mono text-xs" aria-hidden>
      <span className="rounded-full bg-aurora-aqua/15 px-3 py-1 text-aurora-aqua">
        share link
      </span>
      <span className="rounded-full bg-aurora-violet/15 px-3 py-1 text-aurora-violet">
        export.csv
      </span>
      <span className="rounded-full bg-aurora-lime/15 px-3 py-1 text-aurora-lime">
        GET /api/stats
      </span>
    </div>
  );
}

const VISUALS: Record<FeatureKey, () => React.JSX.Element> = {
  realtime: Realtime,
  goals: Goals,
  performance: Vitals,
  engagement: Engagement,
  privacy: Privacy,
  share: Share,
};

const Perks = () => {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="mx-auto w-full max-w-screen-xl scroll-mt-24 px-4 py-20 lg:px-20 lg:py-28"
    >
      <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-aurora-aqua">
          Features
        </p>
        <h2
          id="features-heading"
          className="text-4xl font-bold tracking-tight sm:text-5xl"
        >
          Everything you need,{" "}
          <span className="text-aurora pr-1 font-serif font-normal italic">
            nothing you don&apos;t
          </span>
        </h2>
        <p className="text-muted-foreground">
          A focused toolkit for understanding your audience, built to be fast,
          private and a pleasure to use.
        </p>
      </Reveal>

      <Stagger
        className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6"
        stagger={0.08}
      >
        {Features.map((f) => {
          const Visual = VISUALS[f.key];
          return (
            <StaggerItem key={f.key} className={cn("md:col-span-1", f.span)}>
              <SpotlightCard
                hue={f.hue}
                className="flex h-full flex-col justify-between gap-8 p-6"
              >
                <div
                  className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full opacity-30 blur-3xl"
                  style={{ background: `hsl(${f.hue})` }}
                  aria-hidden
                />
                <div className="relative">
                  <h3 className="text-xl font-semibold tracking-tight">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {f.description}
                  </p>
                </div>
                <div className="relative">
                  <Visual />
                </div>
              </SpotlightCard>
            </StaggerItem>
          );
        })}
      </Stagger>
    </section>
  );
};

export default Perks;
