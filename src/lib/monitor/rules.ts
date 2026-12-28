/** Plain rules decide when something is wrong. The AI only explains it. */

export type IncidentKind = "site_down" | "traffic_spike" | "traffic_drop";
export type Verdict = "open" | "resolve" | "none";

export type Check = {
  ok: boolean;
  status: number | null;
  latencyMs: number;
  error: string | null;
};

/** 403/429 usually mean "bots not welcome", not "site down". */
export const isHealthyStatus = (status: number) =>
  status < 500 && status !== 404 && status !== 410;

/** `recent` is newest first. Two failures in a row open an incident. */
export function judgeUptime(recent: Pick<Check, "ok">[]): Verdict {
  if (recent[0]?.ok) return "resolve";
  return recent.length >= 2 && !recent[0].ok && !recent[1].ok ? "open" : "none";
}

export type TrafficJudgement = {
  spike: Verdict;
  drop: Verdict;
  baseline: number | null;
};

/**
 * Compares the last hour with the same hour on the same weekday in earlier
 * weeks, so a quiet Sunday night is never mistaken for an outage.
 */
export function judgeTraffic(
  current: number,
  sameHourInPastWeeks: number[],
): TrafficJudgement {
  const weeks = sameHourInPastWeeks.filter((v) => v > 0);
  if (weeks.length < 2) return { spike: "none", drop: "none", baseline: null };
  const baseline = weeks.reduce((a, b) => a + b, 0) / weeks.length;
  return {
    baseline: Math.round(baseline * 10) / 10,
    spike:
      current >= 50 && current >= baseline * 3
        ? "open"
        : current < baseline * 2
          ? "resolve"
          : "none",
    drop:
      current > 0
        ? "resolve"
        : baseline >= 20 && weeks.length >= 3
          ? "open"
          : "none",
  };
}
