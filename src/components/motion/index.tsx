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
  blur?: boolean;
};

export function Reveal({
  delay = 0,
  y = 16,
  blur = true,
  className,
  children,
  ...rest
}: RevealProps) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={
        reduce ? false : { opacity: 0, y, filter: blur ? "blur(6px)" : "none" }
      }
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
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
    <span ref={ref} className={cn("tabular", className)}>
      {text}
    </span>
  );
}

/* ───────────── Aurora background: slow drifting colour fields ───────────── */

export function AuroraBackground({
  className,
  intensity = 1,
}: {
  className?: string;
  intensity?: number;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
    >
      <div
        className="absolute -left-[10%] -top-[20%] h-[60vmax] w-[60vmax] rounded-full bg-aurora-violet blur-[120px] animate-aurora-1"
        style={{ opacity: 0.28 * intensity }}
      />
      <div
        className="absolute -right-[15%] top-[5%] h-[50vmax] w-[50vmax] rounded-full bg-aurora-aqua blur-[130px] animate-aurora-2"
        style={{ opacity: 0.18 * intensity }}
      />
      <div
        className="absolute bottom-[-25%] left-[25%] h-[45vmax] w-[45vmax] rounded-full bg-aurora-coral blur-[140px] animate-aurora-3"
        style={{ opacity: 0.14 * intensity }}
      />
      <div className="absolute inset-0 bg-grid" />
    </div>
  );
}

/* ───────────── Spotlight card: radial glow follows the cursor ───────────── */

export function SpotlightCard({
  className,
  children,
  hue = "var(--aurora-violet)",
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & { hue?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onMouseMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        ref.current!.style.setProperty("--x", `${e.clientX - r.left}px`);
        ref.current!.style.setProperty("--y", `${e.clientY - r.top}px`);
      }}
      style={{ ["--spot" as string]: hue }}
      className={cn(
        "spotlight rounded-2xl border bg-card/70 backdrop-blur-sm",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

/* ───────────── Live dot ───────────── */

export function LiveDot({
  className,
  color = "bg-aurora-lime",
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
