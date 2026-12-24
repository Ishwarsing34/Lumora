"use client";

import { CountUp, LiveDot } from "@/components/motion";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Compass, Heart, Target, Users, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { SectionHeading } from "./section-heading";

type Row = { label: string; value: number; bar: string };

function Bars({ rows, unit }: { rows: Row[]; unit: string }) {
  const reduce = useReducedMotion();
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <ul className="space-y-4">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="mb-1.5 flex justify-between text-sm">
            <span className="font-medium">{r.label}</span>
            <span className="tabular text-muted-foreground">
              {r.value} {unit}
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-foreground/10">
            <motion.div
              className={cn("h-full origin-left rounded-full", r.bar)}
              style={{ width: `${(r.value / max) * 100}%` }}
              initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{
                duration: 0.8,
                delay: i * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

const WEEK = [
  { day: "Mon", v: 48 },
  { day: "Tue", v: 61 },
  { day: "Wed", v: 55 },
  { day: "Thu", v: 74 },
  { day: "Fri", v: 82 },
  { day: "Sat", v: 118 },
  { day: "Sun", v: 104 },
];

function Week() {
  const reduce = useReducedMotion();
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-6xl font-bold tracking-tight text-aurora-aqua">
          <CountUp value={542} />
          <span className="ml-2 text-base font-normal tracking-normal text-muted-foreground">
            people this week
          </span>
        </p>
        <span className="flex items-center gap-2 rounded-full bg-aurora-lime/15 px-3 py-1 text-sm font-medium text-aurora-lime">
          <LiveDot /> 6 here right now
        </span>
      </div>
      <div className="mt-8 flex h-36 items-end gap-2 sm:gap-3">
        {WEEK.map((d, i) => (
          <div
            key={d.day}
            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
          >
            <div className="flex w-full flex-1 items-end">
              <motion.div
                className="w-full origin-bottom rounded-t-lg bg-gradient-to-t from-aurora-violet to-aurora-aqua"
                style={{ height: `${(d.v / 118) * 100}%` }}
                initial={reduce ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{
                  duration: 0.7,
                  delay: i * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </div>
            <span className="text-xs text-muted-foreground">{d.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Orders() {
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <div className="grid w-full max-w-sm grid-cols-10 gap-2">
        {Array.from({ length: 50 }, (_, i) => (
          <motion.span
            key={i}
            className={cn(
              "aspect-square rounded-full",
              i < 4 ? "bg-aurora-coral" : "bg-foreground/15",
            )}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.012 }}
          />
        ))}
      </div>
      <p className="text-lg">
        <b className="text-aurora-coral">4 out of every 50 visitors</b> placed
        an order.
      </p>
    </div>
  );
}

const QUESTIONS: {
  q: string;
  icon: LucideIcon;
  color: string;
  takeaway: string;
  answer: React.ReactNode;
}[] = [
  {
    q: "Is anyone visiting my website?",
    icon: Users,
    color: "text-aurora-aqua",
    takeaway: "Weekends are busiest, so post your news on a Friday.",
    answer: <Week />,
  },
  {
    q: "How did they find me?",
    icon: Compass,
    color: "text-aurora-violet",
    takeaway: "Instagram is working. It's worth posting more often.",
    answer: (
      <Bars
        unit="people"
        rows={[
          { label: "Instagram", value: 231, bar: "bg-aurora-coral" },
          { label: "Google search", value: 168, bar: "bg-aurora-violet" },
          { label: "Typed your address", value: 96, bar: "bg-aurora-aqua" },
          { label: "Other websites", value: 47, bar: "bg-aurora-amber" },
        ]}
      />
    ),
  },
  {
    q: "What do they like most?",
    icon: Heart,
    color: "text-aurora-amber",
    takeaway: "Everyone loves the cakes. Put them on your home page.",
    answer: (
      <Bars
        unit="views"
        rows={[
          { label: "Birthday cakes", value: 412, bar: "bg-aurora-amber" },
          { label: "Home page", value: 365, bar: "bg-aurora-violet" },
          { label: "Opening hours", value: 188, bar: "bg-aurora-aqua" },
          { label: "About us", value: 39, bar: "bg-aurora-coral" },
        ]}
      />
    ),
  },
  {
    q: "Do visitors become customers?",
    icon: Target,
    color: "text-aurora-coral",
    takeaway: "Try a bigger order button and watch whether this number grows.",
    answer: <Orders />,
  },
];

const Questions = () => {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const current = QUESTIONS[active];

  return (
    <section
      id="questions"
      aria-labelledby="questions-heading"
      className="mx-auto w-full max-w-screen-xl scroll-mt-24 px-4 py-14 lg:px-20 lg:py-20"
    >
      <SectionHeading
        id="questions-heading"
        eyebrow="Try it"
        title="Ask a question."
        accent="Get an answer."
        color="text-aurora-aqua"
      >
        Tap a question to see how Lumora would answer it for a small bakery.
      </SectionHeading>

      <div className="mt-14 grid gap-5 lg:grid-cols-[1fr_1.35fr]">
        <div className="flex flex-col gap-3">
          {QUESTIONS.map((item, i) => {
            const on = i === active;
            return (
              <button
                key={item.q}
                type="button"
                aria-pressed={on}
                aria-controls="question-answer"
                onClick={() => setActive(i)}
                className={cn(
                  "flex flex-1 items-center gap-4 rounded-2xl border p-4 text-left text-base font-medium transition-colors sm:text-lg",
                  on
                    ? "border-aurora-violet/60 bg-aurora-violet/10"
                    : "border-border/70 bg-card/40 text-muted-foreground hover:bg-card hover:text-foreground",
                )}
              >
                <item.icon className={cn("size-6 shrink-0", item.color)} />
                {item.q}
              </button>
            );
          })}
        </div>

        <div
          id="question-answer"
          aria-live="polite"
          className="glass gradient-border min-h-[26rem] rounded-3xl p-6 sm:p-8"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="flex h-full min-h-[22rem] flex-col justify-between gap-8"
            >
              <h3 className="text-xl font-semibold">{current.q}</h3>
              {current.answer}
              <p className="rounded-2xl bg-foreground/5 px-4 py-3 text-sm sm:text-base">
                <b>What you could do:</b> {current.takeaway}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Example numbers for illustration.
      </p>
    </section>
  );
};

export default Questions;
