"use client";

import { cn } from "@/lib/utils";
import { useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const PEOPLE = [
  { note: "Found you on Google", x: 10, h: 78, phone: false },
  { note: "Reading your prices", x: 30, h: 92, phone: true },
  { note: "On a phone in Portugal", x: 50, h: 70, phone: true },
  { note: "Opened three pages", x: 70, h: 88, phone: false },
  { note: "About to order", x: 90, h: 76, phone: false },
];

const Person = ({ phone }: { phone: boolean }) => (
  <svg viewBox="0 0 60 130" className="h-full w-auto" aria-hidden>
    <circle cx="30" cy="18" r="15" fill="currentColor" />
    <path d="M8 130V62a22 22 0 0 1 44 0v68Z" fill="currentColor" />
    {phone && (
      <rect x="21" y="66" width="18" height="28" rx="3.5" fill="#fff" />
    )}
  </svg>
);

const LightsOn = () => {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const seen = useInView(ref, { once: true, amount: 0.55 });
  const [on, setOn] = useState(false);
  const touched = useRef(false);

  // Flip the switch once for people who only scroll past
  useEffect(() => {
    if (!seen || touched.current) return;
    const t = setTimeout(
      () => !touched.current && setOn(true),
      reduce ? 0 : 1100,
    );
    return () => clearTimeout(t);
  }, [seen, reduce]);

  return (
    <section
      id="what-it-does"
      ref={ref}
      aria-labelledby="lights-heading"
      className={cn(
        "border-y-[1.5px] border-line transition-colors duration-300",
        on ? "bg-lamp text-lamp-ink" : "bg-[#17181c] text-white",
      )}
    >
      <div className="mx-auto w-full max-w-[1320px] px-4 pt-16 sm:px-8 sm:pt-24">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
          <h2
            id="lights-heading"
            className="max-w-4xl text-4xl font-bold leading-[1.02] sm:text-6xl lg:text-7xl"
          >
            {on
              ? "Lumora turns the lights on."
              : "People visit your website. You can't see them."}
          </h2>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label="Lights"
            onClick={() => {
              touched.current = true;
              setOn((o) => !o);
            }}
            className={cn(
              "flex shrink-0 items-center gap-3 self-start rounded-xl border-[1.5px] py-2.5 pl-4 pr-3 font-bold",
              on ? "border-lamp-ink" : "border-white/50",
            )}
          >
            Lights
            <span
              className={cn(
                "flex h-7 w-12 items-center rounded-full p-1 transition-colors",
                on ? "bg-lamp-ink" : "bg-white/25",
              )}
            >
              <span
                className={cn(
                  "size-5 rounded-full transition-transform duration-200",
                  on ? "translate-x-5 bg-lamp" : "bg-white",
                )}
              />
            </span>
          </button>
        </div>
        <p className="mt-6 max-w-2xl text-lg sm:text-xl">
          In a real shop you see people walk in, what they pick up and when they
          leave. On a website you see nothing. Lumora shows you that someone is
          there and what they do, never who they are.
        </p>

        <div className="relative mt-14 h-64 sm:h-80" aria-hidden>
          {PEOPLE.map((p, i) => (
            <div
              key={p.note}
              className={cn(
                "absolute bottom-0 flex -translate-x-1/2 flex-col items-center",
                i % 2 === 1 && "max-sm:hidden",
              )}
              style={{ left: `${p.x}%`, height: `${p.h}%` }}
            >
              <span
                className={cn(
                  "mb-3 w-max max-w-[7.5rem] rounded-lg bg-white px-2.5 py-1 text-center text-sm font-bold leading-tight text-[#17181c] transition-[opacity,transform] duration-300 sm:max-w-none",
                  on ? "opacity-100" : "translate-y-2 opacity-0",
                )}
                style={{ transitionDelay: on ? `${150 + i * 90}ms` : "0ms" }}
              >
                {p.note}
              </span>
              <span
                className={cn(
                  "min-h-0 flex-1 transition-colors duration-300",
                  on ? "text-[#17181c]" : "text-[#202227]",
                )}
              >
                <Person phone={p.phone && on} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default LightsOn;
