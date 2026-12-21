import { RateLimiterMemory, RateLimiterRes } from "rate-limiter-flexible";

/**
 * In-memory limiters. On multi-instance / serverless deployments each instance
 * keeps its own counters — good enough to stop floods from a single client.
 * Swap for RateLimiterRedis / RateLimiterPostgres to share state.
 */
const limiters = {
  // ingestion: per IP + project
  track: new RateLimiterMemory({ points: 120, duration: 60 }),
  // authenticated mutations: per user
  mutation: new RateLimiterMemory({ points: 30, duration: 60 }),
  // outbound fetches (metadata scraping, install checks): per user
  fetch: new RateLimiterMemory({ points: 20, duration: 60 }),
};

export type LimiterName = keyof typeof limiters;

export async function rateLimit(
  name: LimiterName,
  key: string,
): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  try {
    await limiters[name].consume(key);
    return { ok: true };
  } catch (err) {
    if (err instanceof RateLimiterRes) {
      return { ok: false, retryAfter: Math.ceil(err.msBeforeNext / 1000) };
    }
    // Never block traffic because the limiter itself failed
    return { ok: true };
  }
}

export function getClientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    headers.get("cf-connecting-ip") ||
    "unknown"
  );
}
