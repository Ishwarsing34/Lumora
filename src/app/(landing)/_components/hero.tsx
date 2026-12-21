"use client";

import { AuroraBackground, LiveDot } from "@/components/motion";
import { Button } from "@/components/ui/button";
import Marquee from "@/components/ui/marquee";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { LivePreview } from "./live-preview";

const WORDS: { text: string; accent?: boolean }[] = [
  { text: "Analytics" },
  { text: "that" },
  { text: "respect" },
  { text: "everyone.", accent: true },
];

const Hero = () => {
  const reduce = useReducedMotion();
  const stack = [
    "Next.js 15",
    "React 19",
    "TypeScript",
    "Prisma",
    "PostgreSQL",
    "Tailwind",
    "Framer Motion",
    "Docker",
  ];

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
            <LiveDot />
            Cookieless · Open source · Real-time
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
            Real-time, cookieless web analytics you fully own. Know what your
            visitors love — without tracking who they are.
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.85 }}
            className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row"
          >
            <Button asChild variant="aurora" size="lg" className="h-12 px-7">
              <Link href="/projects">
                Start tracking free <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="glass" size="lg" className="h-12 px-7">
              <Link href="/demo">Live demo</Link>
            </Button>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1.1 }}
            className="flex w-full flex-col gap-2 pt-4"
          >
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Built with modern tech
            </p>
            <div className="relative w-full max-w-md overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_15%,black_85%,transparent)]">
              <Marquee className="select-none py-1 [--duration:28s] [--gap:0.75rem]">
                {stack.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-border/70 bg-card/40 px-3 py-1 font-mono text-xs text-muted-foreground backdrop-blur"
                  >
                    {t}
                  </span>
                ))}
              </Marquee>
            </div>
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
