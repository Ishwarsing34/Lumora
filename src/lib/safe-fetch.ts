import "server-only";
import { lookup } from "node:dns/promises";
import net from "node:net";

/** Private, loopback, link-local, CGNAT and other non-public ranges. */
export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return isPrivateIp(v.slice(7));
    return (
      v === "::" ||
      v === "::1" ||
      v.startsWith("fc") ||
      v.startsWith("fd") ||
      v.startsWith("fe8") ||
      v.startsWith("fe9") ||
      v.startsWith("fea") ||
      v.startsWith("feb")
    );
  }
  return true;
}

async function assertPublicHost(url: URL) {
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only http(s) URLs are allowed");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".internal")
  ) {
    throw new Error("Refusing to fetch a local address");
  }
  const addrs = net.isIP(host)
    ? [{ address: host }]
    : await lookup(host, { all: true });
  if (addrs.length === 0 || addrs.some((a) => isPrivateIp(a.address))) {
    throw new Error("Refusing to fetch a private address");
  }
}

/**
 * fetch() for user-supplied URLs: blocks private networks (incl. after
 * redirects), enforces a timeout and caps the response size. `headers` are
 * re-sent on redirects, so pass `maxRedirects: 0` when they hold a secret.
 */
export async function safeFetchText(
  input: string,
  {
    timeoutMs = 6000,
    maxBytes = 1_500_000,
    maxRedirects = 3,
    headers = {} as Record<string, string>,
  } = {},
): Promise<{ text: string; finalUrl: string; status: number }> {
  let url = new URL(input);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    for (let i = 0; i <= maxRedirects; i++) {
      await assertPublicHost(url);
      const res = await fetch(url, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; LumoraBot/1.0)",
          Accept: "text/html,application/xhtml+xml",
          ...headers,
        },
      });

      if (
        res.status >= 300 &&
        res.status < 400 &&
        res.headers.get("location")
      ) {
        url = new URL(res.headers.get("location")!, url);
        continue;
      }

      if (!res.body)
        return { text: "", finalUrl: url.toString(), status: res.status };

      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > maxBytes) {
          await reader.cancel();
          break;
        }
        chunks.push(value);
      }
      const text = new TextDecoder().decode(Buffer.concat(chunks));
      return { text, finalUrl: url.toString(), status: res.status };
    }
    throw new Error("Too many redirects");
  } finally {
    clearTimeout(timer);
  }
}
