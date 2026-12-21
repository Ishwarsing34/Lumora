import type { DeviceType } from "@prisma/client";
import { UAParser } from "ua-parser-js";

const BOT_RE =
  /bot|crawl|spider|slurp|headless|lighthouse|pingdom|monitor|preview|facebookexternalhit|embedly|curl|wget|python-requests|axios|node-fetch/i;

export function isBot(ua: string | null | undefined): boolean {
  return !ua || BOT_RE.test(ua);
}

export function parseUserAgent(ua: string | null | undefined): {
  device: DeviceType;
  os: string;
  browser: string;
} {
  if (!ua) return { device: "DESKTOP", os: "Unknown", browser: "Unknown" };
  const parser = new UAParser(ua);
  const type = parser.getDevice().type?.toLowerCase() ?? "";
  const device: DeviceType = type.includes("tablet")
    ? "TABLET"
    : type.includes("mobile") || type.includes("wearable")
      ? "MOBILE"
      : "DESKTOP";
  return {
    device,
    os: parser.getOS().name || "Unknown",
    browser: parser.getBrowser().name || "Unknown",
  };
}
