export const RANGE_PRESETS = ["24h", "7d", "30d", "90d", "12m"] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];
export type Granularity = "hour" | "day" | "week";

export type DateRange = {
  preset: RangePreset | "custom";
  from: Date;
  to: Date;
  prevFrom: Date;
  prevTo: Date;
  granularity: Granularity;
};

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const RANGE_LABELS: Record<RangePreset, string> = {
  "24h": "Last 24 hours",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "12m": "Last 12 months",
};

export function isRangePreset(v: unknown): v is RangePreset {
  return (
    typeof v === "string" && (RANGE_PRESETS as readonly string[]).includes(v)
  );
}

function startOfUtcDay(d: Date) {
  const x = new Date(d);
  x.setUTCHours(0, 0, 0, 0);
  return x;
}

function granularityFor(ms: number): Granularity {
  if (ms <= 2 * DAY) return "hour";
  if (ms <= 120 * DAY) return "day";
  return "week";
}

/**
 * Resolve a preset (or custom from/to) into the current window plus an
 * equally long previous window for period-over-period comparison.
 */
export function resolveRange(
  input: { range?: string | null; from?: string | null; to?: string | null },
  now = new Date(),
): DateRange {
  let preset: DateRange["preset"] = isRangePreset(input.range)
    ? input.range
    : "30d";
  let from: Date;
  let to: Date;

  const customFrom = input.from ? new Date(input.from) : null;
  const customTo = input.to ? new Date(input.to) : null;

  if (
    customFrom &&
    customTo &&
    !Number.isNaN(customFrom.getTime()) &&
    !Number.isNaN(customTo.getTime()) &&
    customFrom < customTo
  ) {
    preset = "custom";
    from = startOfUtcDay(customFrom);
    // inclusive end day
    to = new Date(startOfUtcDay(customTo).getTime() + DAY);
    // cap custom ranges at 2 years
    if (to.getTime() - from.getTime() > 731 * DAY) {
      from = new Date(to.getTime() - 731 * DAY);
    }
  } else if (preset === "24h") {
    to = new Date(Math.ceil(now.getTime() / HOUR) * HOUR);
    from = new Date(to.getTime() - 24 * HOUR);
  } else {
    const days =
      preset === "7d" ? 7 : preset === "90d" ? 90 : preset === "12m" ? 365 : 30;
    to = new Date(startOfUtcDay(now).getTime() + DAY);
    from = new Date(to.getTime() - days * DAY);
  }

  const span = to.getTime() - from.getTime();
  return {
    preset,
    from,
    to,
    prevFrom: new Date(from.getTime() - span),
    prevTo: from,
    granularity: granularityFor(span),
  };
}

/** Percentage change; null when there's no baseline to compare with. */
export function percentChange(
  current: number,
  previous: number,
): number | null {
  if (!previous) return current ? null : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}
