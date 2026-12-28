import "server-only";
import type { AiProvider } from "@/lib/ai-models";
import prisma from "@/lib/db";
import { env } from "@/lib/env";
import { open } from "@/lib/secret-box";
import { z } from "zod";

// Header-safe characters only
export const apiKeySchema = z
  .string()
  .trim()
  .regex(/^[\x21-\x7e]{8,400}$/, "That doesn't look like an API key");

export const baseUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine((v) => {
    const url = URL.canParse(v) ? new URL(v) : null;
    return (
      url?.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  }, "Enter an address that starts with https://")
  .transform((v) => v.replace(/\/+$/, ""));

/** The key and address to use: the ones just entered, or else the saved key. */
export async function resolveKey(
  userId: string,
  provider: AiProvider,
  given: { apiKey?: string; baseUrl?: string },
): Promise<
  { key: string; baseUrl: string | null } | { problem: string; status: number }
> {
  if (!env.aiKeysEnabled) {
    return {
      problem: "This server isn't set up to store keys yet.",
      status: 503,
    };
  }
  const baseUrl = provider.id === "custom" ? (given.baseUrl ?? null) : null;
  if (provider.id === "custom" && !baseUrl) {
    return { problem: "Enter the service's address", status: 400 };
  }
  if (given.apiKey) return { key: given.apiKey, baseUrl };

  const saved = await prisma.aiCredential.findUnique({ where: { userId } });
  // A saved key only ever goes to the service it was saved for
  if (
    !saved?.encryptedKey ||
    saved.provider !== provider.id ||
    saved.baseUrl !== baseUrl
  ) {
    return { problem: "Paste an API key for this provider", status: 400 };
  }
  try {
    return {
      key: open(saved.encryptedKey, userId, env.AI_KEYS_SECRET),
      baseUrl,
    };
  } catch {
    return {
      problem: "Your saved key can't be read. Paste it again.",
      status: 400,
    };
  }
}
