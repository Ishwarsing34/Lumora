"use client";

import { AuroraBackground, LiveDot } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { LivePreview } from "./live-preview";

const WORDS: { text: string; accent?: boolean }[] = [
  { text: "See" },
  { text: "what" },
  { text: "happens" },
  { text: "on" },
  { text: "your" },
  { text: "website.", accent: true },
];

const PROMISES = ["Free to use", "No tech skills needed", "Private by design"];

const Hero = () => {
  const reduce = useReducedMotion();

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate flex min-h-screen w-full items-center overflow-hidden pb-16 pt-28 lg:pt-32"
    >
      <AuroraBackground />
      <div className="mx-auto grid w-full max-w-screen-xl items-center gap-14 px-4 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:px-20">
        <div className="flex flex-col items-start gap-7">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="glass inline-flex items-center gap-2.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
          >
            <LiveDot />A simple visitor dashboard for any website
          </motion.div>

          <h1
            id="hero-heading"
            className="text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl"
          >
            {WORDS.map((w, i) => (
              <motion.span
                key={w.text}
                initial={
                  reduce ? false : { opacity: 0, y: 18, filter: "blur(12px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{
                  duration: 0.7,
                  delay: 0.15 + i * 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={
                  w.accent
                    ? "text-aurora inline-block pr-2 font-serif font-normal italic"
                    : "mr-[0.25em] inline-block"
                }
              >
                {w.text}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="max-w-xl text-base text-muted-foreground sm:text-lg"
          >
            Lumora shows you how many people come to your website, how they
            found it and what they like. One clear page, no confusing reports.
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.85 }}
            className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row"
          >
            <Button asChild variant="aurora" size="lg" className="h-12 px-7">
              <Link href="/projects">
                Start for free <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="glass" size="lg" className="h-12 px-7">
              <Link href="/demo">See a live demo</Link>
            </Button>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.1 }}
            className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground"
          >
            {PROMISES.map((p) => (
              <span key={p} className="flex items-center gap-2">
                <Check className="size-4 text-aurora-lime" /> {p}
              </span>
            ))}
          </motion.div>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full"
        >
          <LivePreview />
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
