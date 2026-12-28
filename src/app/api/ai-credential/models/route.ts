import { findProvider } from "@/lib/ai-models";
import { listModels } from "@/lib/ai-provider";
import {
  fail,
  json,
  limitOr429,
  readJson,
  requireUser,
  zodFail,
} from "@/lib/api";
import { apiKeySchema, baseUrlSchema, resolveKey } from "@/use-cases/ai-key";
import { z } from "zod";

export const dynamic = "force-dynamic";

const input = z.object({
  provider: z.string().max(32),
  baseUrl: baseUrlSchema.optional(),
  apiKey: apiKeySchema.optional(),
});

/** Which models a key can use. A POST, so the key stays out of URLs and logs. */
export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const limited = await limitOr429("fetch", user.id);
  if (limited) return limited;
  const parsed = input.safeParse(await readJson(req));
  if (!parsed.success) return zodFail(parsed.error);
  const provider = findProvider(parsed.data.provider);
  if (!provider?.needsKey) return fail("Unknown provider", 400);
  const access = await resolveKey(user.id, provider, parsed.data);
  if ("problem" in access) return fail(access.problem, access.status);
  const listing = await listModels(provider, access.key, access.baseUrl);
  if ("problem" in listing) return fail(listing.problem, 400);
  return json({ success: true, models: listing.models ?? [] });
}
