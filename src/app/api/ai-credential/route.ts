import { AI_PROVIDERS, findProvider, PRACTICE_PROVIDER } from "@/lib/ai-models";
import { listModels, offers } from "@/lib/ai-provider";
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
import { apiKeySchema, baseUrlSchema, resolveKey } from "@/use-cases/ai-key";
import { spentThisMonth } from "@/use-cases/investigate";
import { z } from "zod";

export const dynamic = "force-dynamic";

const visible = {
  provider: true,
  model: true,
  baseUrl: true,
  inputPrice: true,
  outputPrice: true,
  keyHint: true,
  monthlyLimitUsd: true,
  autoRun: true,
} as const;

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const mine = { project: { ownerId: user.id } };
  const [credential, spentUsd, watching, openIncidents, lastRun] =
    await Promise.all([
      prisma.aiCredential.findUnique({
        where: { userId: user.id },
        select: visible,
      }),
      spentThisMonth(user.id),
      prisma.monitor.count({ where: mine }),
      prisma.incident.count({ where: { ...mine, status: "open" } }),
      prisma.agentRun.findFirst({
        where: { userId: user.id },
        orderBy: { startedAt: "desc" },
        select: { incidentId: true, status: true, startedAt: true },
      }),
    ]);
  return json({
    success: true,
    credential,
    spentUsd,
    status: { watching, openIncidents, lastRun },
    keysEnabled: env.aiKeysEnabled,
    agentEnabled: env.agentEnabled,
    providers: env.AGENT_PRACTICE_MODEL
      ? [...AI_PROVIDERS, PRACTICE_PROVIDER]
      : AI_PROVIDERS,
  });
}

const price = z.number().min(0).max(10_000);
const input = z.object({
  provider: z.string().max(32),
  model: z
    .string()
    .trim()
    .regex(/^[\x21-\x7e]{1,200}$/, "Enter a model name without spaces"),
  baseUrl: baseUrlSchema.optional(),
  apiKey: apiKeySchema.optional(),
  inputPrice: price.optional(),
  outputPrice: price.optional(),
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
  const { model, monthlyLimitUsd, autoRun } = parsed.data;

  let secret: { encryptedKey: string | null; keyHint: string | null } = {
    encryptedKey: null,
    keyHint: null,
  };
  let baseUrl: string | null = null;
  let prices = { inputPrice: 0, outputPrice: 0 };
  let verified = true;

  const provider = findProvider(parsed.data.provider);
  if (!provider) return fail("Unknown provider", 400);
  if (!provider.needsKey) {
    if (!env.AGENT_PRACTICE_MODEL || model !== provider.models[0].id) {
      return fail("Unknown model", 400);
    }
  } else {
    const access = await resolveKey(user.id, provider, parsed.data);
    if ("problem" in access) return fail(access.problem, access.status);
    baseUrl = access.baseUrl;

    const known = provider.models.find((m) => m.id === model);
    const { inputPrice, outputPrice } = known ?? parsed.data;
    if (inputPrice === undefined || outputPrice === undefined) {
      return fail("Enter this model's prices, so the limit can work", 400);
    }
    prices = { inputPrice, outputPrice };

    // Changing just the limit shouldn't depend on the provider being up
    const unchanged =
      !parsed.data.apiKey &&
      !!(await prisma.aiCredential.findFirst({
        where: { userId: user.id, model },
        select: { id: true },
      }));
    const listing = unchanged
      ? { models: [{ id: model }] }
      : await listModels(provider, access.key, baseUrl);
    if ("problem" in listing) return fail(listing.problem, 400);
    verified = !!listing.models && offers(listing.models, model);
    // Other services' lists can be incomplete, so there it's only a warning
    if (!verified && provider.id !== "custom") {
      return fail("That key works, but it can't use this model.", 400);
    }
    secret = {
      encryptedKey: seal(access.key, user.id, env.AI_KEYS_SECRET),
      keyHint: access.key.slice(-4),
    };
  }

  const data = {
    provider: provider.id,
    model,
    baseUrl,
    ...prices,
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
  return json({ success: true, credential, verified });
}

export async function DELETE() {
  const { user, response } = await requireUser();
  if (!user) return response;
  await prisma.aiCredential.deleteMany({ where: { userId: user.id } });
  return json({ success: true });
}
