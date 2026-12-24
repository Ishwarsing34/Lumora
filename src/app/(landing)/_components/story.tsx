"use client";

import { LiveDot, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { motion, useReducedMotion } from "framer-motion";
import { MousePointer2, Search } from "lucide-react";
import { SectionHeading } from "./section-heading";

function Finds() {
  return (
    <div className="flex h-full flex-col justify-center gap-3 px-6">
      <div className="flex items-center gap-2 rounded-full border border-border/70 bg-background/70 px-4 py-2.5 text-sm">
        <Search className="size-4 text-muted-foreground" />
        best bakery near me
      </div>
      <div className="rounded-xl border border-aurora-violet/40 bg-aurora-violet/10 px-4 py-3">
        <p className="text-sm font-semibold text-aurora-violet">
          Rosie&apos;s Bakery
        </p>
        <p className="text-xs text-muted-foreground">
          Fresh bread and cakes, baked daily
        </p>
      </div>
    </div>
  );
}

function Looks({ reduce }: { reduce: boolean | null }) {
  return (
    <div className="relative flex h-full items-center justify-center gap-3 px-6">
      {[
        { emoji: "🏠", label: "Home" },
        { emoji: "🎂", label: "Cakes" },
        { emoji: "📞", label: "Order" },
      ].map((p) => (
        <div
          key={p.label}
          className="flex w-20 flex-col items-center gap-2 rounded-xl border border-border/70 bg-background/70 py-4 text-xs"
        >
          <span className="text-2xl">{p.emoji}</span>
          {p.label}
        </div>
      ))}
      <motion.span
        className="absolute left-1/2 top-[62%] text-aurora-aqua"
        initial={{ x: -92 }}
        animate={reduce ? undefined : { x: [-92, -92, 0, 0, 92, 92, -92] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      >
        <MousePointer2 className="size-6 fill-current" />
      </motion.span>
    </div>
  );
}

function Sees() {
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 px-6 text-sm">
      <div className="flex items-center gap-2 rounded-xl bg-aurora-lime/15 px-3 py-2 font-medium text-aurora-lime">
        <LiveDot className="size-2.5" /> Someone is on your site now
      </div>
      <div className="flex justify-between rounded-xl border border-border/70 bg-background/70 px-3 py-2">
        <span className="text-muted-foreground">Came from</span> Google
      </div>
      <div className="flex justify-between rounded-xl border border-border/70 bg-background/70 px-3 py-2">
        <span className="text-muted-foreground">Looked at</span> Cakes, Order
      </div>
    </div>
  );
}

const Story = () => {
  const reduce = useReducedMotion();
  const steps = [
    {
      title: "Someone finds your website",
      body: "Maybe through Google, Instagram or a link from a friend.",
      visual: <Finds />,
      glow: "from-aurora-violet/20",
    },
    {
      title: "They look around",
      body: "They open a few pages, stay for a while, or leave straight away.",
      visual: <Looks reduce={reduce} />,
      glow: "from-aurora-aqua/20",
    },
    {
      title: "Lumora shows you",
      body: "You open one simple page and see what happened, as it happens.",
      visual: <Sees />,
      glow: "from-aurora-lime/20",
    },
  ];

  return (
    <section
      id="what-it-does"
      aria-labelledby="story-heading"
      className="mx-auto w-full max-w-screen-xl scroll-mt-24 px-4 py-14 lg:px-20 lg:py-20"
    >
      <SectionHeading
        id="story-heading"
        eyebrow="What Lumora does"
        title="Think of your website as"
        accent="a shop."
      >
        In a real shop you can see people walk in, what they pick up and when
        they leave. On a website, you can&apos;t see anyone. Lumora turns the
        lights on.
      </SectionHeading>

      <Stagger className="mt-14 grid gap-5 lg:grid-cols-3" stagger={0.15}>
        {steps.map((s) => (
          <StaggerItem
            key={s.title}
            className="glass overflow-hidden rounded-3xl"
          >
            <div
              aria-hidden
              className={`h-52 border-b border-border/60 bg-gradient-to-b ${s.glow} to-transparent`}
            >
              {s.visual}
            </div>
            <div className="p-6">
              <h3 className="text-xl font-semibold tracking-tight">
                {s.title}
              </h3>
              <p className="mt-2 text-muted-foreground">{s.body}</p>
            </div>
          </StaggerItem>
        ))}
      </Stagger>
      <Reveal className="mt-8 text-center text-sm text-muted-foreground">
        People in the business call this “website analytics”. That&apos;s all it
        means.
      </Reveal>
    </section>
  );
};

export default Story;
