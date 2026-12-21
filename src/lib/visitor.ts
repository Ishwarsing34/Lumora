import { createHash } from "node:crypto";

/**
 * Cookieless unique-visitor id (same approach as Plausible):
 *   sha256(dailySalt + ip + userAgent + domain)
 * The salt changes every UTC day and is derived from AUTH_SECRET, so hashes
 * can't be linked across days or reversed to an IP. Nothing personal is stored.
 */
export function dailySalt(
  date = new Date(),
  secret = process.env.AUTH_SECRET ?? "weblytics",
) {
  const day = date.toISOString().slice(0, 10);
  return createHash("sha256").update(`${secret}:${day}`).digest("hex");
}

export function visitorHash(
  ip: string,
  userAgent: string,
  domain: string,
  date = new Date(),
): string {
  return createHash("sha256")
    .update(`${dailySalt(date)}|${ip}|${userAgent}|${domain}`)
    .digest("hex");
}

/** Clean a referrer into a readable source ("google.com", "direct", …). */
export function referrerSource(
  referrer: string | null | undefined,
  ownDomain: string,
): string {
  if (!referrer) return "direct";
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
    if (!host) return "direct";
    if (host === ownDomain || host.endsWith(`.${ownDomain}`)) return "direct";
    return host;
  } catch {
    return "direct";
  }
}
