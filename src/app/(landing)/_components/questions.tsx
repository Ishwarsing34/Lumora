"use client";

import { CountUp, LiveDot } from "@/components/motion";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useState } from "react";

type Row = { label: string; value: number };

function Bars({ rows, unit }: { rows: Row[]; unit: string }) {
  const reduce = useReducedMotion();
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <ul className="space-y-1">
      {rows.map((r, i) => (
        <li
          key={r.label}
          className="relative flex justify-between px-3 py-3 text-lg"
        >
          <motion.span
            aria-hidden
            className="absolute inset-y-1 left-0 origin-left rounded-[5px] bg-marker"
            style={{ width: `${(r.value / max) * 100}%` }}
            initial={reduce ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: 0.5,
              delay: i * 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
          <span className="relative font-bold">{r.label}</span>
          <span className="relative tabular">
            {r.value} {unit}
          </span>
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
        <p className="text-7xl font-bold tracking-[-0.05em]">
          <CountUp value={542} format={(v) => String(Math.round(v))} />
          <span className="ml-2 text-base font-normal tracking-normal text-muted-foreground">
            people this week
          </span>
        </p>
        <span className="flex items-center gap-2 rounded-full bg-good/10 px-3 py-1 text-sm font-bold text-good">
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
                className="w-full origin-bottom rounded-t-md border-[1.5px] border-b-0 border-line bg-lamp"
                style={{ height: `${(d.v / 118) * 100}%` }}
                initial={reduce ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{
                  duration: 0.45,
                  delay: i * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </div>
            <span className="text-sm text-muted-foreground">{d.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Orders() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid w-full max-w-sm grid-cols-10 gap-2">
        {Array.from({ length: 50 }, (_, i) => (
          <motion.span
            key={i}
            className={cn(
              "aspect-square rounded-full",
              i < 4 ? "border-[1.5px] border-line bg-lamp" : "bg-foreground/15",
            )}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.012 }}
          />
        ))}
      </div>
      <p className="text-xl">
        <b>4 out of every 50 visitors</b> placed an order.
      </p>
    </div>
  );
}

const QUESTIONS: {
  q: string;
  takeaway: string;
  answer: React.ReactNode;
}[] = [
  {
    q: "Is anyone visiting my website?",
    takeaway: "Weekends are busiest, so post your news on a Friday.",
    answer: <Week />,
  },
  {
    q: "How did they find me?",
    takeaway: "Instagram is working. It's worth posting more often.",
    answer: (
      <Bars
        unit="people"
        rows={[
          { label: "Instagram", value: 231 },
          { label: "Google search", value: 168 },
          { label: "Typed your address", value: 96 },
          { label: "Other websites", value: 47 },
        ]}
      />
    ),
  },
  {
    q: "What do they like most?",
    takeaway: "Everyone loves the cakes. Put them on your home page.",
    answer: (
      <Bars
        unit="views"
        rows={[
          { label: "Birthday cakes", value: 412 },
          { label: "Home page", value: 365 },
          { label: "Opening hours", value: 188 },
          { label: "About us", value: 39 },
        ]}
      />
    ),
  },
  {
    q: "Do visitors become customers?",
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
      className="mx-auto w-full max-w-[1320px] px-4 py-20 sm:px-8 lg:py-28"
    >
      <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <div>
          <h2
            id="questions-heading"
            className="text-4xl font-bold leading-[1.02] sm:text-6xl"
          >
            Ask it anything you&apos;d ask a shopkeeper.
          </h2>
          <p className="mt-5 max-w-md text-lg text-muted-foreground">
            Pick a question. This is how Lumora would answer it for the bakery.
          </p>
          <div className="mt-8 border-t-[1.5px] border-line">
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
                    "flex w-full items-center justify-between gap-4 border-b-[1.5px] border-line px-3 py-4 text-left text-lg font-bold transition-colors sm:text-xl",
                    on ? "bg-lamp text-lamp-ink" : "hover:bg-muted",
                  )}
                >
                  {item.q}
                  <ArrowRight
                    className={cn(
                      "size-5 shrink-0 transition-transform",
                      on ? "translate-x-0" : "-translate-x-1 opacity-40",
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div
          id="question-answer"
          aria-live="polite"
          className="sticker min-h-[30rem] rounded-2xl p-6 sm:p-9"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="flex h-full min-h-[25.5rem] flex-col justify-between gap-8"
            >
              <h3 className="text-2xl font-bold tracking-[-0.02em]">
                {current.q}
              </h3>
              {current.answer}
              <p className="border-t border-border pt-5 text-lg">
                <b>What you could do:</b> {current.takeaway}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <p className="mt-6 text-sm text-muted-foreground lg:text-right">
        Example numbers for illustration.
      </p>
    </section>
  );
};

export default Questions;
