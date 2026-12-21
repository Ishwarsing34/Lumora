import { countryName } from "./geo/countries";

export function formatDuration(seconds: number): string {
  if (!seconds || seconds < 1) return "0s";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return m ? `${m}m ${s.toString().padStart(2, "0")}s` : `${s}s`;
}

export function formatMs(ms: number): string {
  if (!ms) return "–";
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${Math.round(ms)}ms`;
}

export function flagEmoji(code: string): string {
  if (!/^[A-Z]{2}$/.test(code) || code === "XX") return "🌐";
  return String.fromCodePoint(
    ...code.split("").map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  );
}

export function countryLabel(code: string) {
  return `${flagEmoji(code)}  ${countryName(code)}`;
}

/** Favicon for a referrer host (DuckDuckGo's icon service). */
export function faviconUrl(host: string) {
  return `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`;
}
