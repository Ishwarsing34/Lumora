"use client";

import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { motion, useReducedMotion } from "framer-motion";

const STEPS = [
  {
    n: "01",
    title: "Tell us your website address",
    body: "Sign in with Google and type in your address. That's it for this step.",
    color: "text-aurora-violet border-aurora-violet/50",
  },
  {
    n: "02",
    title: "Copy one line into your website",
    body: "Lumora gives you the exact line to paste. Not technical? Send it to whoever looks after your website.",
    color: "text-aurora-aqua border-aurora-aqua/50",
  },
  {
    n: "03",
    title: "Open your dashboard",
    body: "Your visitors start showing up straight away, and the page updates as they arrive.",
    color: "text-aurora-coral border-aurora-coral/50",
  },
];

const HowItWorks = () => {
  const reduce = useReducedMotion();
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="mx-auto w-full max-w-screen-xl scroll-mt-24 px-4 py-14 lg:px-20 lg:py-20"
    >
      <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
        <p className="text-sm font-semibold text-aurora-coral">
          Getting started
        </p>
        <h2
          id="how-heading"
          className="text-4xl font-bold tracking-tight sm:text-5xl"
        >
          Set up in{" "}
          <span className="text-aurora pr-1 font-serif font-normal italic">
            three steps
          </span>
        </h2>
      </Reveal>

      <div className="mt-14 grid grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-2">
        <div className="relative">
          <motion.div
            aria-hidden
            className="absolute bottom-6 left-[1.4rem] top-6 w-px origin-top bg-gradient-to-b from-aurora-violet via-aurora-aqua to-aurora-coral"
            initial={reduce ? false : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 1.4, ease: "easeInOut" }}
          />
          <Stagger className="space-y-8" stagger={0.18}>
            {STEPS.map((s) => (
              <StaggerItem key={s.n} className="relative flex gap-5">
                <span
                  className={`relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full border bg-background font-mono text-sm font-semibold ${s.color}`}
                >
                  {s.n}
                </span>
                <div>
                  <h3 className="text-lg font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>

        <Reveal>
          <div className="glass gradient-border overflow-hidden rounded-2xl">
            <div
              className="flex items-center gap-1.5 border-b border-border/60 px-4 py-3"
              aria-hidden
            >
              <span className="size-2.5 rounded-full bg-aurora-coral/80" />
              <span className="size-2.5 rounded-full bg-aurora-amber/80" />
              <span className="size-2.5 rounded-full bg-aurora-lime/80" />
              <span className="ml-3 font-mono text-xs text-muted-foreground">
                The one line you copy
              </span>
            </div>
            <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed">
              <code>
                <span className="text-muted-foreground">{"<"}</span>
                <span className="text-aurora-coral">script</span>
                {"\n  "}
                <span className="text-aurora-amber">defer</span>
                {"\n  "}
                <span className="text-aurora-amber">data-domain</span>
                <span className="text-muted-foreground">=</span>
                <span className="text-aurora-lime">
                  &quot;yoursite.com&quot;
                </span>
                {"\n  "}
                <span className="text-aurora-amber">src</span>
                <span className="text-muted-foreground">=</span>
                <span className="text-aurora-aqua">
                  &quot;https://your-app/tracking-script.js&quot;
                </span>
                <span className="text-muted-foreground">{">"}</span>
                <span className="text-muted-foreground">{"</"}</span>
                <span className="text-aurora-coral">script</span>
                <span className="text-muted-foreground">{">"}</span>
              </code>
            </pre>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

export default HowItWorks;
