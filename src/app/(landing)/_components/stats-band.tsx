"use client";

import { CountUp, Reveal, Stagger, StaggerItem } from "@/components/motion";

const STATS = [
  {
    node: (
      <>
        &lt;{" "}
        <CountUp value={1} format={(v) => String(Math.max(1, Math.round(v)))} />{" "}
        KB
      </>
    ),
    label: "Tracking script",
    color: "text-aurora-aqua",
  },
  {
    node: <CountUp value={0} />,
    label: "Cookies set",
    color: "text-aurora-violet",
  },
  {
    node: (
      <>
        <CountUp value={100} />%
      </>
    ),
    label: "Data ownership",
    color: "text-aurora-coral",
  },
  {
    node: <>Live</>,
    label: "Real-time updates",
    color: "text-aurora-lime",
  },
];

const StatsBand = () => (
  <section
    aria-label="Key facts"
    className="relative w-full px-4 py-12 lg:px-20"
  >
    <Reveal>
      <Stagger className="glass mx-auto grid max-w-screen-xl grid-cols-2 gap-y-8 rounded-3xl px-6 py-10 lg:grid-cols-4">
        {STATS.map((s) => (
          <StaggerItem key={s.label} className="text-center">
            <p
              className={`font-mono text-4xl font-semibold tracking-tight sm:text-5xl ${s.color}`}
            >
              {s.node}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{s.label}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </Reveal>
  </section>
);

export default StatsBand;
