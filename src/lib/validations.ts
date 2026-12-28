import { z } from "zod";

/**
 * Normalise user input like "https://www.Example.com/path?x" → "example.com".
 * Keeps an explicit port for localhost (e.g. "localhost:3000").
 */
export function normalizeDomain(input: string): string {
  let value = input.trim().toLowerCase();
  value = value.replace(/^[a-z]+:\/\//, ""); // protocol
  value = value.replace(/[/?#].*$/, ""); // path, query, hash
  value = value.replace(/^www\./, "");
  value = value.replace(/\.$/, ""); // trailing dot
  return value;
}

const HOSTNAME_RE = /^(?=.{1,253}$)(?!-)([a-z0-9-]{1,63}(?<!-)\.)+[a-z]{2,63}$/;
const LOCALHOST_RE = /^localhost(:\d{1,5})?$/;

export function isValidDomain(domain: string): boolean {
  return HOSTNAME_RE.test(domain) || LOCALHOST_RE.test(domain);
}

export const domainSchema = z
  .string()
  .min(1, "Domain is required")
  .max(253)
  .transform(normalizeDomain)
  .refine(isValidDomain, {
    message: "Enter a valid domain, e.g. example.com or blog.example.com",
  });

export const projectInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  domain: domainSchema,
  description: z.string().trim().min(1, "Description is required").max(500),
});
export type ProjectInput = z.infer<typeof projectInputSchema>;

export const fixSchema = z.object({ fix: z.string().trim().max(2000) });

export const runbookSchema = z.object({
  title: z.string().trim().min(1, "Give it a title").max(120),
  body: z.string().trim().min(1, "Write the steps").max(10_000),
  /** Null means every site */
  projectId: z.string().max(64).nullable(),
});

export const logInputSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  level: z.enum(["info", "warn", "error"]).default("info"),
});

const shortStr = (max = 512) => z.string().max(max).optional().nullable();

export const trackPayloadSchema = z.object({
  event: z.string().min(1).max(64),
  domain: z.string().min(1).max(253),
  url: z.string().url().max(2048),
  path: shortStr(1024),
  title: shortStr(512),
  referrer: shortStr(2048),
  source: shortStr(253),
  visitor_id: shortStr(64),
  session_id: shortStr(64),
  user_agent: shortStr(1024),
  language: shortStr(35),
  timestamp: shortStr(64),
  screen: z
    .object({
      width: z.number().int().min(0).max(20000),
      height: z.number().int().min(0).max(20000),
    })
    .partial()
    .optional()
    .nullable(),
  utm: z
    .object({
      source: shortStr(200),
      medium: shortStr(200),
      campaign: shortStr(200),
      term: shortStr(200),
      content: shortStr(200),
    })
    .partial()
    .optional()
    .nullable(),
  data: z.record(z.unknown()).optional().nullable(),
});
export type TrackPayload = z.infer<typeof trackPayloadSchema>;

/**
 * True when `hostname` (from the page URL) belongs to `projectDomain`:
 * exact match, "www." variant or any subdomain. Ports are compared for localhost.
 */
export function hostnameMatchesDomain(
  pageUrl: string,
  projectDomain: string,
): boolean {
  let host: string;
  try {
    const u = new URL(pageUrl);
    host = u.host.toLowerCase(); // includes port when non-default
  } catch {
    return false;
  }
  const domain = normalizeDomain(projectDomain);
  const bareHost = host.replace(/^www\./, "");
  if (bareHost === domain) return true;
  // subdomain match (only for real hostnames, not localhost:port)
  const hostNoPort = bareHost.replace(/:\d+$/, "");
  return !domain.startsWith("localhost") && hostNoPort.endsWith(`.${domain}`);
}
