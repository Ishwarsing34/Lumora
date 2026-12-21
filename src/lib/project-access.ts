import "server-only";
import { auth } from "@/auth";
import prisma from "@/lib/db";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";

export type AccessibleProject = {
  id: string;
  name: string;
  domain: string;
  description: string | null;
  isPublic: boolean;
  shareToken: string | null;
  ownerId: string;
  createdAt: Date;
};

const select = {
  id: true,
  name: true,
  domain: true,
  description: true,
  isPublic: true,
  shareToken: true,
  ownerId: true,
  createdAt: true,
} as const;

/** Project owned by the signed-in user, looked up by id or domain. */
/** Deduplicated per request (React cache), so layout + page share one query. */
export const getOwnedProject = cache(
  async (
    idOrDomain: string,
    userId: string,
  ): Promise<AccessibleProject | null> =>
    prisma.project.findFirst({
      where: {
        ownerId: userId,
        OR: [{ id: idOrDomain }, { domain: idOrDomain }],
      },
      select,
    }),
);

/** Project exposed via a public share link. */
export async function getSharedProject(
  token: string,
): Promise<AccessibleProject | null> {
  if (!token || token.length < 8 || token.length > 64) return null;
  return prisma.project.findFirst({
    where: { shareToken: token, isPublic: true },
    select,
  });
}

/**
 * Read access for JSON endpoints: the owner (session) or anyone holding a
 * valid public share token (?token=).
 */
export async function getReadableProject(
  id: string,
  shareToken?: string | null,
): Promise<AccessibleProject | null> {
  if (shareToken) {
    const shared = await getSharedProject(shareToken);
    return shared && shared.id === id ? shared : null;
  }
  const session = await auth();
  if (!session?.user?.id) return null;
  return getOwnedProject(id, session.user.id);
}

export const newShareToken = () => randomBytes(12).toString("base64url");

/* ───────────── API keys ───────────── */

export const hashApiKey = (key: string) =>
  createHash("sha256").update(key).digest("hex");

export function generateApiKey() {
  const secret = randomBytes(24).toString("base64url");
  const key = `lm_${secret}`;
  return { key, prefix: key.slice(0, 10), hashedKey: hashApiKey(key) };
}

/** Resolve the user behind an `Authorization: Bearer lm_…` header. */
export async function userFromApiKey(header: string | null) {
  const key = header?.match(/^Bearer\s+(lm_[A-Za-z0-9_-]{20,})$/)?.[1];
  if (!key) return null;
  const record = await prisma.apiKey.findUnique({
    where: { hashedKey: hashApiKey(key) },
    select: { id: true, userId: true },
  });
  if (!record) return null;
  await prisma.apiKey
    .update({ where: { id: record.id }, data: { lastUsedAt: new Date() } })
    .catch(() => undefined);
  return record.userId;
}
