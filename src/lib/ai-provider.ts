import "server-only";
import type { AiProvider, ListedModel } from "./ai-models";
import { safeFetchText } from "./safe-fetch";

const NOT_CHAT =
  /embed|whisper|tts|dall-e|image|audio|realtime|moderation|transcri|sora|guard|ocr|rerank|veo|imagen/i;

type Raw = {
  id?: unknown;
  name?: unknown;
  display_name?: unknown;
  displayName?: unknown;
  supportedGenerationMethods?: string[];
  supported_parameters?: string[];
  pricing?: { prompt?: string; completion?: string };
};

const text = (v: unknown) => (typeof v === "string" && v ? v : undefined);
const perMillion = (v?: string) => {
  const n = Number(v) * 1e6;
  return v !== undefined && Number.isFinite(n) && n >= 0
    ? Number(n.toFixed(4))
    : undefined;
};

/** Turns any provider's model list into ours, without the ones that can't chat. */
export function parseModels(provider: string, body: string): ListedModel[] {
  const parsed = JSON.parse(body);
  const rows: Raw[] = Array.isArray(parsed)
    ? parsed
    : (parsed?.data ?? parsed?.models ?? []);
  if (!Array.isArray(rows)) return [];
  return rows
    .filter(
      (m) =>
        m &&
        (m.supportedGenerationMethods?.includes("generateContent") ?? true) &&
        // The agent works by calling tools
        (m.supported_parameters?.includes("tools") ?? true),
    )
    .map((m) => ({
      id:
        provider === "google"
          ? (text(m.name) ?? "").replace(/^models\//, "")
          : (text(m.id) ?? ""),
      label:
        text(m.display_name) ??
        text(m.displayName) ??
        (provider === "google" ? undefined : text(m.name)),
      inputPrice: perMillion(m.pricing?.prompt),
      outputPrice: perMillion(m.pricing?.completion),
    }))
    .filter((m) => m.id && m.id.length <= 200 && !NOT_CHAT.test(m.id))
    .slice(0, 1000)
    .sort((a, b) => a.id.localeCompare(b.id));
}

type Listing = { models: ListedModel[] | null } | { problem: string };

/**
 * Asks the provider which models this key can use. Free, and proves the key
 * works. `models` is null when a service has no list to offer.
 */
export async function listModels(
  provider: AiProvider,
  key: string,
  customUrl: string | null,
): Promise<Listing> {
  const bearer = { Authorization: `Bearer ${key}` };
  const base = (provider.baseUrl ?? customUrl ?? "").replace(/\/+$/, "");
  const [url, headers]: [string, Record<string, string>] =
    provider.id === "anthropic"
      ? [
          "https://api.anthropic.com/v1/models?limit=1000",
          { "x-api-key": key, "anthropic-version": "2023-06-01" },
        ]
      : provider.id === "google"
        ? [
            "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000",
            { "x-goog-api-key": key },
          ]
        : provider.id === "openai"
          ? ["https://api.openai.com/v1/models", bearer]
          : [`${base}/models`, bearer];
  const get = (address: string) =>
    safeFetchText(address, {
      timeoutMs: 10_000,
      maxBytes: 5_000_000,
      // A redirect would carry the key to another address
      maxRedirects: 0,
      headers: { Accept: "application/json", ...headers },
    });

  try {
    // OpenRouter's model list is public, so it says nothing about the key
    const [list, check] = await Promise.all([
      get(url),
      provider.id === "openrouter" ? get(`${base}/key`) : null,
    ]);
    const status = check && check.status !== 200 ? check.status : list.status;
    // Gemini and xAI answer 400 to a wrong key
    if ([400, 401, 403].includes(status)) {
      return { problem: "The provider didn't accept that key." };
    }
    if (provider.id === "custom" && [404, 405, 501].includes(status)) {
      return { models: null };
    }
    if (status !== 200) {
      return {
        problem: `The provider answered ${status}. Try again in a minute.`,
      };
    }
    return { models: parseModels(provider.id, list.text) };
  } catch (e) {
    if (provider.id === "custom") {
      return {
        problem:
          e instanceof SyntaxError
            ? "That address didn't answer like an AI service. It usually ends in /v1."
            : "Could not reach that address. It must be public and start with https://.",
      };
    }
    return { problem: "Could not reach the provider. Try again in a minute." };
  }
}

/** Lists use full names, while people also use short ones and variants. */
export const offers = (models: ListedModel[], id: string) =>
  models.some(
    (m) =>
      m.id === id ||
      m.id === id.replace(/:[\w-]+$/, "") ||
      m.id.startsWith(`${id}-20`),
  );
