"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MousePointer2, Pause, Play } from "lucide-react";
import { useEffect, useReducer, useRef, useState } from "react";
import { Bun, Cake, Loaf } from "./bakery-art";

/*
 * A pretend bakery website next to the Lumora panel that watches it. Three
 * scripted visitors wander around; the reader's own pointer counts too.
 * Nothing here is sent anywhere: it is all local state.
 */

type Spot = "cake" | "loaf" | "bun" | "order";
type Who = "google" | "insta" | "friend" | "you";

const GOODS = [
  { id: "cake", name: "Birthday cakes", price: "from $32", Art: Cake },
  { id: "loaf", name: "Sourdough", price: "$7", Art: Loaf },
  { id: "bun", name: "Cinnamon buns", price: "$4", Art: Bun },
] as const;

const NAME: Record<Spot, string> = {
  cake: "Birthday cakes",
  loaf: "Sourdough",
  bun: "Cinnamon buns",
  order: "Order",
};

const SOURCE: Record<Who, string> = {
  google: "from Google",
  insta: "from Instagram",
  friend: "from a friend's link",
  you: "You",
};

// where a visitor's pointer rests on the page, in % of the site
const POS: Record<Spot, { left: number; top: number }> = {
  cake: { left: 21, top: 62 },
  loaf: { left: 52, top: 66 },
  bun: { left: 82, top: 62 },
  order: { left: 78, top: 26 },
};

// small offsets so two visitors on one item don't overlap
const NUDGE: Record<Who, { x: number; y: number }> = {
  google: { x: -34, y: -18 },
  insta: { x: 10, y: 16 },
  friend: { x: -20, y: 44 },
  you: { x: 0, y: 0 },
};

const SCRIPT: { who: Who; spot: Spot }[] = [
  { who: "insta", spot: "cake" },
  { who: "google", spot: "bun" },
  { who: "friend", spot: "loaf" },
  { who: "insta", spot: "order" },
  { who: "google", spot: "cake" },
  { who: "friend", spot: "bun" },
  { who: "insta", spot: "loaf" },
  { who: "google", spot: "order" },
  { who: "friend", spot: "cake" },
];

type State = {
  at: Partial<Record<Who, Spot>>;
  views: Record<"cake" | "loaf" | "bun", number>;
  orders: number;
  log: { id: number; who: Who; spot: Spot }[];
  next: number;
};

const START: State = {
  at: { google: "loaf", insta: "bun", friend: "cake" },
  views: { cake: 41, loaf: 27, bun: 18 },
  orders: 3,
  log: [
    { id: 3, who: "friend", spot: "cake" },
    { id: 2, who: "insta", spot: "bun" },
    { id: 1, who: "google", spot: "loaf" },
  ],
  next: 4,
};

type Action = { who: Who; spot: Spot } | { leave: true };

function reducer(s: State, a: Action): State {
  if ("leave" in a) {
    const at = { ...s.at };
    delete at.you;
    return { ...s, at };
  }
  return {
    at: { ...s.at, [a.who]: a.spot },
    views:
      a.spot === "order"
        ? s.views
        : { ...s.views, [a.spot]: s.views[a.spot] + 1 },
    orders: a.spot === "order" ? s.orders + 1 : s.orders,
    log: [{ id: s.next, ...a }, ...s.log].slice(0, 4),
    next: s.next + 1,
  };
}

export function Playground() {
  const reduce = useReducedMotion();
  const [state, dispatch] = useReducer(reducer, START);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const step = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const running = !paused && !reduce && visible;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      dispatch(SCRIPT[step.current % SCRIPT.length]);
      step.current++;
    }, 2400);
    return () => clearInterval(id);
  }, [running]);

  const here = Object.keys(state.at).length;
  const max = Math.max(...Object.values(state.views));
  const you = state.at.you;

  return (
    <div ref={root} className="mt-12 lg:mt-16">
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-[15px] font-bold">
          Try it: move around this bakery&apos;s website and tap things.
        </p>
        {!reduce && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {paused ? (
              <Play className="size-3.5 fill-current" />
            ) : (
              <Pause className="size-3.5 fill-current" />
            )}
            {paused ? "Play" : "Pause"}
          </button>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        {/* the example website */}
        <div
          className="relative flex flex-col overflow-hidden rounded-2xl border-[1.5px] border-line bg-[#FBE4D6] text-[#4A2413]"
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse" || !tag.current) return;
            const r = e.currentTarget.getBoundingClientRect();
            tag.current.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 18}px)`;
            tag.current.style.opacity = "1";
          }}
          onPointerLeave={() => {
            if (tag.current) tag.current.style.opacity = "0";
            if (you) dispatch({ leave: true });
          }}
        >
          <div className="flex items-center gap-2 border-b-[1.5px] border-line bg-card px-4 py-2.5 text-sm text-muted-foreground">
            <span className="flex-1 truncate rounded-md bg-muted px-3 py-1">
              rosies-bakery.com
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-8 sm:pt-7">
            <p className="text-2xl font-black tracking-[-0.03em] sm:text-4xl">
              Rosie&apos;s Bakery
            </p>
            <button
              type="button"
              onClick={() => dispatch({ who: "you", spot: "order" })}
              className="rounded-full bg-[#D8503A] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#B93E2A] sm:text-base"
            >
              Order
            </button>
          </div>
          <p className="px-5 text-sm sm:px-8 sm:text-base">
            Baked this morning. Gone by noon.
          </p>
          <div className="grid flex-1 grid-cols-3 gap-2.5 p-5 sm:gap-4 sm:p-8">
            {GOODS.map(({ id, name, price, Art }) => (
              <button
                key={id}
                type="button"
                onPointerEnter={(e) =>
                  e.pointerType === "mouse" &&
                  you !== id &&
                  dispatch({ who: "you", spot: id })
                }
                onClick={() => you !== id && dispatch({ who: "you", spot: id })}
                className={cn(
                  "flex flex-col rounded-xl bg-[#FFF6EC] p-2.5 text-left ring-[#D8503A] transition-shadow sm:p-4",
                  you === id && "ring-[3px]",
                )}
              >
                <span className="block h-20 w-full sm:h-auto sm:min-h-36 sm:flex-1">
                  <Art />
                </span>
                <span className="mt-3 text-sm font-bold leading-tight sm:text-lg">
                  {name}
                </span>
                <span className="text-xs sm:text-sm">{price}</span>
              </button>
            ))}
          </div>

          {/* other visitors */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {(["google", "insta", "friend"] as const).map((w) => {
              const p = POS[state.at[w]!];
              return (
                <motion.div
                  key={w}
                  className="absolute"
                  initial={false}
                  animate={{ left: `${p.left}%`, top: `${p.top}%` }}
                  transition={{
                    duration: reduce ? 0 : 1.3,
                    ease: [0.5, 0, 0.2, 1],
                  }}
                >
                  <div
                    style={{
                      transform: `translate(${NUDGE[w].x}px, ${NUDGE[w].y}px)`,
                    }}
                  >
                    <MousePointer2 className="size-5 fill-[#17181c] stroke-white" />
                    <span className="ml-3 block w-max rounded-md bg-[#17181c] px-2 py-0.5 text-xs font-bold text-white max-sm:hidden">
                      {SOURCE[w]}
                    </span>
                  </div>
                </motion.div>
              );
            })}
            <span
              ref={tag}
              className="absolute left-0 top-0 rounded-md bg-lamp px-2 py-0.5 text-xs font-bold text-lamp-ink opacity-0"
            >
              You
            </span>
          </div>
        </div>

        {/* what Lumora shows */}
        <div className="sticker flex flex-col rounded-2xl p-5 sm:p-6">
          <p className="font-bold">What Rosie sees in Lumora</p>
          <div className="mt-4 flex items-end justify-between gap-4 border-b border-border pb-5">
            <p>
              <span className="block text-7xl font-bold leading-none tracking-[-0.05em]">
                {here}
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">
                people here right now
              </span>
            </p>
            <p className="text-right">
              <span className="block text-3xl font-bold leading-none">
                {state.orders}
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">
                orders today
              </span>
            </p>
          </div>

          <p className="mt-5 text-sm font-bold">Most looked at</p>
          <ul className="mt-1.5">
            {GOODS.map((g) => (
              <li
                key={g.id}
                className="relative flex justify-between px-2.5 py-2 text-[15px]"
              >
                <span
                  aria-hidden
                  className="absolute inset-y-0.5 left-0 rounded-[4px] bg-marker transition-[width] duration-500"
                  style={{ width: `${(state.views[g.id] / max) * 100}%` }}
                />
                <span className="relative">{g.name}</span>
                <span className="relative tabular">{state.views[g.id]}</span>
              </li>
            ))}
          </ul>

          <p className="mt-5 text-sm font-bold">Just now</p>
          <ul className="mt-2 h-[8.5rem] overflow-hidden text-[15px]">
            <AnimatePresence initial={false} mode="popLayout">
              {state.log.map((l) => (
                <motion.li
                  key={l.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: -14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="truncate py-1.5"
                >
                  <b className={cn(l.who === "you" && "marker")}>
                    {l.who === "you" ? "You" : `Someone ${SOURCE[l.who]}`}
                  </b>{" "}
                  {l.spot === "order"
                    ? "placed an order"
                    : `looked at ${NAME[l.spot]}`}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      </div>
      <p className="mt-5 text-sm text-muted-foreground">
        A pretend shop with made-up numbers. Nothing you do here is recorded.
      </p>
    </div>
  );
}
