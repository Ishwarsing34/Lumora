"use client";

import { cn } from "@/lib/utils";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  type HTMLMotionProps,
} from "framer-motion";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/* ───────────── Reveal: fade/slide in once when scrolled into view ───────────── */

type RevealProps = HTMLMotionProps<"div"> & {
  delay?: number;
  y?: number;
};

export function Reveal({
  delay = 0,
  y = 10,
  className,
  children,
  ...rest
}: RevealProps) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/* ───────────── Stagger: children animate in sequence ───────────── */

export function Stagger({
  children,
  className,
  stagger = 0.06,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, margin: "-40px" }}
      variants={{
        hidden: {},
        show: {
          transition: { staggerChildren: stagger, delayChildren: delay },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  ...rest
}: HTMLMotionProps<"div">) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 14, scale: 0.98 },
        show: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/* ───────────── CountUp: animated number ───────────── */

export function formatNumber(
  value: number,
  opts: { compact?: boolean; decimals?: number } = {},
) {
  const { compact = true, decimals } = opts;
  if (compact && Math.abs(value) >= 10_000) {
    return new Intl.NumberFormat("en", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  }
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: decimals ?? (Number.isInteger(value) ? 0 : 1),
    minimumFractionDigits: decimals ?? 0,
  }).format(value);
}

export function CountUp({
  value,
  format = (v) => formatNumber(v),
  duration = 1.1,
  className,
}: {
  value: number;
  format?: (v: number) => string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  // Render the real value on the server / without JS; animate only when visible
  const [text, setText] = useState(() => format(value));
  const [armed, setArmed] = useState(false);

  useIsoLayoutEffect(() => {
    if (!reduce && document.visibilityState === "visible") {
      mv.set(0);
      setText(format(0));
      setArmed(true);
    }
  }, []);

  useEffect(() => {
    if (!armed) {
      setText(format(value));
      return;
    }
    if (!inView) return;
    const controls = animate(mv, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setText(format(v)),
      onComplete: () => setText(format(value)),
    });
    // if the page gets hidden mid-animation, jump to the final value
    const onHide = () => {
      if (document.hidden) {
        controls.stop();
        setText(format(value));
      }
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      controls.stop();
      document.removeEventListener("visibilitychange", onHide);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, inView, armed]);

  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  );
}

/* ───────────── Live dot ───────────── */

export function LiveDot({
  className,
  color = "bg-good",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <span className={cn("relative inline-flex size-2.5", className)}>
      <span
        className={cn(
          "absolute inline-flex size-full rounded-full animate-pulse-ring",
          color,
        )}
      />
      <span
        className={cn("relative inline-flex size-2.5 rounded-full", color)}
      />
    </span>
  );
}
