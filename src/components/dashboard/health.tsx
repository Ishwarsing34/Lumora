"use client";

import { Button } from "@/components/ui/button";
import type { BreakdownRow, PerfRow } from "@/data-access/stats";
import { formatMs } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Panel } from "./shared";

export type VerifyResult = {
  reachable: boolean;
  scriptFound: boolean;
  domainMatches: boolean;
  receivingData: boolean;
  lastEventAt: string | null;
  error: string | null;
  meta: {
    title: string | null;
    description: string | null;
    ogImage: string | null;
    favicon: boolean;
    viewport: boolean;
    lang: string | null;
    h1Count: number;
  } | null;
};

type Severity = "pass" | "info" | "warn" | "fail";
type Check = { id: string; severity: Severity; title: string; detail: string };

const ICON: Record<Severity, typeof CheckCircle2> = {
  pass: CheckCircle2,
  info: Info,
  warn: AlertTriangle,
  fail: XCircle,
};
const TONE: Record<Severity, string> = {
  pass: "text-aurora-lime bg-aurora-lime/10",
  info: "text-aurora-aqua bg-aurora-aqua/10",
  warn: "text-aurora-amber bg-aurora-amber/10",
  fail: "text-aurora-coral bg-aurora-coral/10",
};

export function useVerify(projectId: string) {
  const [data, setData] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const run = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/project/${projectId}/verify`, {
        cache: "no-store",
      });
      setData(res.ok ? await res.json() : null);
    } finally {
      setLoading(false);
    }
  }, [projectId]);
  return { data, loading, run };
}

function buildChecks(
  v: VerifyResult | null,
  ctx: {
    bounceRate: number;
    pages: BreakdownRow[];
    perfPages: PerfRow[];
    p75: number;
  },
): Check[] {
  const checks: Check[] = [];

  // Tracking
  if (v) {
    if (v.receivingData) {
      checks.push({
        id: "data",
        severity: "pass",
        title: "Receiving data",
        detail: `Last event ${new Date(v.lastEventAt!).toLocaleString()}.`,
      });
    } else {
      checks.push({
        id: "data",
        severity: "fail",
        title: "No events in the last 24 hours",
        detail:
          "Make sure the tracking script is on every page and the data-domain matches this project.",
      });
    }
    if (!v.reachable) {
      checks.push({
        id: "reach",
        severity: "warn",
        title: "Site could not be reached",
        detail:
          v.error ??
          "The homepage did not respond, so on-page checks were skipped.",
      });
    } else {
      checks.push(
        v.scriptFound
          ? v.domainMatches
            ? {
                id: "script",
                severity: "pass",
                title: "Tracking script installed",
                detail: "Found on the homepage with a matching data-domain.",
              }
            : {
                id: "script",
                severity: "fail",
                title: "data-domain mismatch",
                detail:
                  "The script is installed but its data-domain doesn't match this project's domain.",
              }
          : {
              id: "script",
              severity: "warn",
              title: "Script not found on homepage",
              detail:
                "It may be injected at runtime (e.g. via a tag manager) — if data is arriving you can ignore this.",
            },
      );
    }
    const m = v.meta;
    if (m) {
      const tl = m.title?.length ?? 0;
      checks.push(
        !m.title
          ? {
              id: "title",
              severity: "fail",
              title: "Missing <title>",
              detail:
                "Every page needs a descriptive title for search results and tabs.",
            }
          : tl < 15 || tl > 60
            ? {
                id: "title",
                severity: "warn",
                title: `Title is ${tl} characters`,
                detail:
                  "Aim for 15–60 characters so it isn't truncated in search results.",
              }
            : {
                id: "title",
                severity: "pass",
                title: "Good page title",
                detail: `“${m.title}”`,
              },
      );
      const dl = m.description?.length ?? 0;
      checks.push(
        !m.description
          ? {
              id: "desc",
              severity: "fail",
              title: "Missing meta description",
              detail:
                "Add a 70–160 character summary to improve click-through from search.",
            }
          : dl < 70 || dl > 160
            ? {
                id: "desc",
                severity: "warn",
                title: `Meta description is ${dl} characters`,
                detail: "Recommended length is 70–160 characters.",
              }
            : {
                id: "desc",
                severity: "pass",
                title: "Good meta description",
                detail: m.description,
              },
      );
      checks.push(
        m.ogImage
          ? {
              id: "og",
              severity: "pass",
              title: "Open Graph image set",
              detail: "Links shared on social media will show a preview image.",
            }
          : {
              id: "og",
              severity: "warn",
              title: "No Open Graph image",
              detail: "Add og:image so shared links get a rich preview.",
            },
      );
      if (!m.viewport)
        checks.push({
          id: "vp",
          severity: "fail",
          title: "No viewport meta tag",
          detail: "Pages won't scale correctly on mobile devices.",
        });
      if (!m.lang)
        checks.push({
          id: "lang",
          severity: "info",
          title: "No lang attribute on <html>",
          detail:
            "Helps screen readers and search engines pick the right language.",
        });
      if (m.h1Count !== 1)
        checks.push({
          id: "h1",
          severity: "info",
          title: `${m.h1Count} <h1> headings on homepage`,
          detail: "One clear H1 per page is recommended.",
        });
      if (!m.favicon)
        checks.push({
          id: "fav",
          severity: "info",
          title: "No favicon link",
          detail:
            "Browsers will request /favicon.ico; declare an icon explicitly.",
        });
    }
  }

  // Behaviour-based
  if (ctx.p75 > 4000) {
    checks.push({
      id: "perf",
      severity: "fail",
      title: `Slow page loads (p75 ${formatMs(ctx.p75)})`,
      detail:
        "Most visitors wait over 4 seconds. Optimise images, scripts and server response time.",
    });
  } else if (ctx.p75 > 2500) {
    checks.push({
      id: "perf",
      severity: "warn",
      title: `Page loads need work (p75 ${formatMs(ctx.p75)})`,
      detail: "Google considers ≤ 2.5 s good.",
    });
  } else if (ctx.p75 > 0) {
    checks.push({
      id: "perf",
      severity: "pass",
      title: `Fast page loads (p75 ${formatMs(ctx.p75)})`,
      detail: "Within Google's 'good' threshold.",
    });
  }
  for (const p of ctx.perfPages.filter((p) => p.p75 > 4000).slice(0, 3)) {
    checks.push({
      id: `slow-${p.path}`,
      severity: "warn",
      title: `Slow page: ${p.path}`,
      detail: `p75 load time ${formatMs(p.p75)} across ${p.samples} visits.`,
    });
  }
  const notFound = ctx.pages.filter((p) =>
    /(^|\/)(404|not-found)(\/|$)/i.test(p.key),
  );
  if (notFound.length) {
    checks.push({
      id: "404",
      severity: "warn",
      title: "Visitors are hitting 404 pages",
      detail: `${notFound.reduce((s, p) => s + p.pageviews, 0)} views of ${notFound.map((p) => p.key).join(", ")}. Check for broken links.`,
    });
  }
  if (ctx.bounceRate > 70) {
    checks.push({
      id: "bounce",
      severity: "warn",
      title: `High bounce rate (${ctx.bounceRate}%)`,
      detail:
        "Most visitors leave after one page. Review landing page relevance and calls to action.",
    });
  }

  const order: Severity[] = ["fail", "warn", "info", "pass"];
  return checks.sort(
    (a, b) => order.indexOf(a.severity) - order.indexOf(b.severity),
  );
}

export function HealthPanel({
  projectId,
  bounceRate,
  pages,
  perf,
}: {
  projectId: string;
  bounceRate: number;
  pages: BreakdownRow[];
  perf: { overall: { p75: number }; pages: PerfRow[] };
}) {
  const { data, loading, run } = useVerify(projectId);
  useEffect(() => {
    run();
  }, [run]);

  const checks = buildChecks(data, {
    bounceRate,
    pages,
    perfPages: perf.pages,
    p75: perf.overall.p75,
  });
  const score = checks.length
    ? Math.round(
        (checks.reduce(
          (s, c) => s + { pass: 1, info: 0.8, warn: 0.5, fail: 0 }[c.severity],
          0,
        ) /
          checks.length) *
          100,
      )
    : 0;
  const scoreTone =
    score >= 85
      ? "text-aurora-lime"
      : score >= 60
        ? "text-aurora-amber"
        : "text-aurora-coral";

  return (
    <Panel
      hue="coral"
      title="Site health"
      icon={<ShieldCheck />}
      action={
        <Button size="sm" variant="ghost" onClick={run} disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : <RefreshCw />}{" "}
          Re-run
        </Button>
      }
    >
      <div className="grid gap-6 p-5 md:grid-cols-[180px_1fr]">
        <div className="flex flex-col items-center justify-center gap-2">
          <div className="relative size-36">
            <svg viewBox="0 0 36 36" className="size-36 -rotate-90">
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                className="stroke-muted"
                strokeWidth="2.5"
              />
              <motion.circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
                className={cn(
                  "transition-colors",
                  scoreTone.replace("text-", "stroke-"),
                )}
                initial={{ pathLength: 0 }}
                animate={{ pathLength: loading && !data ? 0.05 : score / 100 }}
                transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={cn(
                  "font-mono text-3xl font-semibold tabular",
                  scoreTone,
                )}
              >
                {loading && !data ? "…" : score}
              </span>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                score
              </span>
            </div>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            Tracking, SEO and real-user performance checks
          </p>
        </div>
        <ul className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {loading && !data && (
              <motion.li exit={{ opacity: 0 }} className="flex flex-col gap-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="shimmer h-14 rounded-xl" />
                ))}
              </motion.li>
            )}
            {checks.map((c, i) => {
              const Icon = ICON[c.severity];
              return (
                <motion.li
                  key={c.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-start gap-3 rounded-xl border border-border/60 p-3"
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-lg",
                      TONE[c.severity],
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{c.title}</p>
                    <p className="break-words text-xs text-muted-foreground">
                      {c.detail}
                    </p>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </div>
    </Panel>
  );
}
