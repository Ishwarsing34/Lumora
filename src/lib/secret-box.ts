import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const deriveKey = (secret: string) =>
  createHash("sha256").update(`lumora:secret-box:v1:${secret}`).digest();

/**
 * AES-256-GCM. `context` (e.g. the owner's id) is authenticated but not stored,
 * so a ciphertext copied onto another user's row will not decrypt.
 */
export function seal(plain: string, context: string, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveKey(secret), iv);
  cipher.setAAD(Buffer.from(context));
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [
    "v1",
    ...[iv, cipher.getAuthTag(), body].map((b) => b.toString("base64url")),
  ].join(".");
}

export function open(sealed: string, context: string, secret: string): string {
  const [version, iv, tag, body] = sealed.split(".");
  if (version !== "v1" || !iv || !tag || !body) {
    throw new Error("Unreadable secret");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    deriveKey(secret),
    Buffer.from(iv, "base64url"),
    { authTagLength: 16 },
  );
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(body, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export function safeEqual(a: string, b: string): boolean {
  const h = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(h(a), h(b));
}

/** True when `Authorization: Bearer <secret>` matches a configured secret. */
export function bearerMatches(header: string | null, secret: string): boolean {
  if (secret.length < 16 || !header?.startsWith("Bearer ")) return false;
  return safeEqual(header.slice(7), secret);
}

/* ───────────── run tokens ───────────── */

export type RunClaims = { runId: string; projectId: string; exp: number };

const sign = (payload: string, secret: string) =>
  createHmac("sha256", secret).update(`run:${payload}`).digest("base64url");

/** A short-lived pass: read-only tools, one project, one investigation. */
export function issueRunToken(
  claims: Omit<RunClaims, "exp">,
  secret: string,
  ttlMs = 10 * 60_000,
): string {
  const payload = Buffer.from(
    JSON.stringify({ ...claims, exp: Date.now() + ttlMs }),
  ).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

export function readRunToken(
  header: string | null,
  secret: string,
): RunClaims | null {
  if (secret.length < 16 || !header?.startsWith("Bearer ")) return null;
  const [payload, signature] = header.slice(7).split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload, secret))) {
    return null;
  }
  try {
    const claims = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as RunClaims;
    return claims.exp > Date.now() ? claims : null;
  } catch {
    return null;
  }
}
