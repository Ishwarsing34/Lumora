"use server";

import prisma from "@/lib/db";
import { extractMetadata } from "@/lib/metadata";
import { rateLimit } from "@/lib/rate-limit";
import { getCurrentUser } from "@/lib/session";

/** Scrape OG metadata for a project the current user owns. */
export async function fetchMetadataAction(domain: string) {
  const user = await getCurrentUser();
  if (!user) return null;

  const project = await prisma.project.findFirst({
    where: { domain, ownerId: user.id },
    select: { domain: true },
  });
  if (!project) return null;

  const limited = await rateLimit("fetch", user.id);
  if (!limited.ok) return null;

  const result = await extractMetadata(`https://${project.domain}`);
  return result.error ? null : result;
}
