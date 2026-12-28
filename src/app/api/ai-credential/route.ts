import { AI_PROVIDERS, findModel, PRACTICE_PROVIDER } from "@/lib/ai-models";
import {
  fail,
  json,
  limitOr429,
  readJson,
  requireUser,
  zodFail,
} from "@/lib/api";
import prisma from "@/lib/db";
import { env } from "@/lib/env";
import { seal } from "@/lib/secret-box";
import { spentThisMonth } from "@/use-cases/investigate";
import { z } from "zod";

export const dynamic = "force-dynamic";

const visible = {
  provider: true,
  model: true,
  keyHint: true,
  monthlyLimitUsd: true,
  autoRun: true,
} as const;

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const [credential, spentUsd] = await Promise.all([
    prisma.aiCredential.findUnique({
      where: { userId: user.id },
      select: visible,
    }),
    spentThisMonth(user.id),
  ]);
  return json({
    success: true,
    credential,
    spentUsd,
    keysEnabled: env.aiKeysEnabled,
    agentEnabled: env.agentEnabled,
    providers: env.AGENT_PRACTICE_MODEL
      ? [...AI_PROVIDERS, PRACTICE_PROVIDER]
      : AI_PROVIDERS,
  });
}

/** Asks the provider about the model: free, and proves the key works. */
async function testKey(provider: string, model: string, key: string) {
  const request: { url: string; headers: Record<string, string> } =
    provider === "anthropic"
      ? {
          url: `https://api.anthropic.com/v1/models/${model}`,
          headers: { "x-api-key": key, "anthropic-version": "2023-06-01" },
        }
      : {
          url: `https://api.openai.com/v1/models/${model}`,
          headers: { Authorization: `Bearer ${key}` },
        };
  try {
    const res = await fetch(request.url, {
      headers: request.headers,
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (res.ok) return null;
    if (res.status === 401) return "The provider didn't accept that key.";
    if (res.status === 403 || res.status === 404) {
      return "That key works, but it can't use this model.";
    }
    return `The provider answered ${res.status}. Try again in a minute.`;
  } catch {
    return "Could not reach the provider. Try again in a minute.";
  }
}

const input = z.object({
  provider: z.string().max(32),
  model: z.string().max(64),
  // Header-safe characters only
  apiKey: z
    .string()
    .trim()
    .regex(/^[\x21-\x7e]{16,400}$/, "That doesn't look like an API key")
    .optional(),
  monthlyLimitUsd: z.number().min(0.5).max(1000),
  autoRun: z.boolean(),
});

export async function PUT(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const limited = await limitOr429("fetch", user.id);
  if (limited) return limited;
  const parsed = input.safeParse(await readJson(req));
  if (!parsed.success) return zodFail(parsed.error);
  const { provider, model, apiKey, monthlyLimitUsd, autoRun } = parsed.data;

  const choice = findModel(provider, model);
  if (!choice || (!choice.provider.needsKey && !env.AGENT_PRACTICE_MODEL)) {
    return fail("Unknown model", 400);
  }

  const existing = await prisma.aiCredential.findUnique({
    where: { userId: user.id },
  });
  let secret: { encryptedKey: string | null; keyHint: string | null } = {
    encryptedKey: null,
    keyHint: null,
  };
  if (choice.provider.needsKey) {
    if (apiKey) {
      if (!env.aiKeysEnabled) {
        return fail("This server isn't set up to store keys yet.", 503);
      }
      const problem = await testKey(provider, model, apiKey);
      if (problem) return fail(problem, 400);
      secret = {
        encryptedKey: seal(apiKey, user.id, env.AI_KEYS_SECRET),
        keyHint: apiKey.slice(-4),
      };
    } else if (existing?.provider === provider && existing.encryptedKey) {
      secret = existing;
    } else {
      return fail("Paste an API key for this provider", 400);
    }
  }

  const data = {
    provider,
    model,
    monthlyLimitUsd,
    autoRun,
    encryptedKey: secret.encryptedKey,
    keyHint: secret.keyHint,
  };
  const credential = await prisma.aiCredential.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...data },
    update: data,
    select: visible,
  });
  return json({ success: true, credential });
}

export async function DELETE() {
  const { user, response } = await requireUser();
  if (!user) return response;
  await prisma.aiCredential.deleteMany({ where: { userId: user.id } });
  return json({ success: true });
}
