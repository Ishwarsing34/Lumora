import { AI_PROVIDERS, findProvider, pricesOf } from "@/lib/ai-models";
import { listModels, offers, parseModels } from "@/lib/ai-provider";
import prisma from "@/lib/db";
import { env } from "@/lib/env";
import { seal } from "@/lib/secret-box";
import { baseUrlSchema, resolveKey } from "@/use-cases/ai-key";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.AI_KEYS_SECRET = "integration-test-keys-secret-0123456789";
});

const custom = findProvider("custom")!;
const HOME = "https://ai.example/v1";
let userId = "";

beforeAll(async () => {
  const email = `ai-${Math.random().toString(36).slice(2, 8)}@test.invalid`;
  userId = (await prisma.user.create({ data: { email } })).id;
  await prisma.aiCredential.create({
    data: {
      userId,
      provider: "custom",
      model: "any/model",
      baseUrl: HOME,
      encryptedKey: seal("sk-saved-key", userId, env.AI_KEYS_SECRET),
    },
  });
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id: userId } });
  await prisma.$disconnect();
});

describe("saved keys", () => {
  it("are reused for the service they were saved for", async () => {
    expect(await resolveKey(userId, custom, { baseUrl: HOME })).toEqual({
      key: "sk-saved-key",
      baseUrl: HOME,
    });
  });

  it("are never sent to a different address or provider", async () => {
    const elsewhere = { baseUrl: "https://evil.example/v1" };
    expect(await resolveKey(userId, custom, elsewhere)).toHaveProperty(
      "problem",
    );
    expect(await resolveKey(userId, findProvider("groq")!, {})).toHaveProperty(
      "problem",
    );
  });
});

describe("custom addresses", () => {
  it.each([
    "http://ai.example/v1",
    "ftp://ai.example",
    "https://user:pass@ai.example",
    "https://ai.example/v1?key=1",
    "nonsense",
  ])("refuses %s", (url) => {
    expect(baseUrlSchema.safeParse(url).success).toBe(false);
  });

  it.each(["127.0.0.1", "169.254.169.254", "10.0.0.8", "localhost"])(
    "never contacts %s",
    async (host) => {
      const fetching = vi.spyOn(globalThis, "fetch");
      const result = await listModels(custom, "sk-x", `https://${host}/v1`);
      expect(result).toHaveProperty("problem");
      expect(fetching).not.toHaveBeenCalled();
      fetching.mockRestore();
    },
  );

  it("doesn't follow a redirect with the key", async () => {
    const fetching = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { location: "https://1.0.0.1/" },
      }),
    );
    const result = await listModels(custom, "sk-x", "https://1.1.1.1/v1");
    expect(result).toHaveProperty("problem");
    expect(fetching).toHaveBeenCalledTimes(1);
    fetching.mockRestore();
  });
});

describe("model lists", () => {
  it("reads Gemini's format and skips models that can't chat", () => {
    const body = JSON.stringify({
      models: [
        {
          name: "models/gemini-3-pro",
          displayName: "Gemini 3 Pro",
          supportedGenerationMethods: ["generateContent"],
        },
        {
          name: "models/text-embedding-004",
          supportedGenerationMethods: ["embedContent"],
        },
      ],
    });
    expect(parseModels("google", body)).toEqual([
      { id: "gemini-3-pro", label: "Gemini 3 Pro" },
    ]);
  });

  it("reads OpenRouter's prices and skips models without tools", () => {
    const body = JSON.stringify({
      data: [
        {
          id: "lab/one",
          name: "One",
          pricing: { prompt: "0.0000003", completion: "0.0000012" },
          supported_parameters: ["tools"],
        },
        { id: "lab/two", supported_parameters: ["temperature"] },
      ],
    });
    expect(parseModels("openrouter", body)).toEqual([
      { id: "lab/one", label: "One", inputPrice: 0.3, outputPrice: 1.2 },
    ]);
  });

  it("matches short names and variants, but not other models", () => {
    const list = [{ id: "claude-haiku-4-5-20251001" }, { id: "lab/one" }];
    expect(offers(list, "claude-haiku-4-5")).toBe(true);
    expect(offers(list, "lab/one:free")).toBe(true);
    expect(offers(list, "lab/on")).toBe(false);
  });
});

it("uses our price for known models and the user's for the rest", () => {
  const mine = { inputPrice: 7, outputPrice: 9 };
  const opus = { provider: "anthropic", model: "claude-opus-5-6", ...mine };
  expect(pricesOf(opus)).toMatchObject({ inputPrice: 4, outputPrice: 20 });
  expect(pricesOf({ ...opus, model: "something-new" })).toEqual(mine);
  expect(AI_PROVIDERS.every((p) => p.needsKey)).toBe(true);
});
