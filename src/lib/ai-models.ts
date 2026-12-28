/** Prices: USD per 1M tokens. */
export type AiModel = {
  id: string;
  label: string;
  hint: string;
  inputPrice: number;
  outputPrice: number;
};

export type AiProvider = {
  id: string;
  label: string;
  needsKey: boolean;
  keyPlaceholder: string;
  keyUrl: string;
  /** Where OpenAI-compatible providers live. The agent needs no address for the rest. */
  baseUrl?: string;
  /** Suggestions with known prices. Any other model of the provider works too. */
  models: AiModel[];
};

/** What a provider says it offers. Prices only when the provider shares them. */
export type ListedModel = {
  id: string;
  label?: string;
  inputPrice?: number;
  outputPrice?: number;
};

export const PRACTICE_PROVIDER: AiProvider = {
  id: "practice",
  label: "Practice (no key)",
  needsKey: false,
  keyPlaceholder: "",
  keyUrl: "",
  models: [
    {
      id: "scripted",
      label: "Scripted run",
      hint: "Uses the real tools, but follows a fixed script. Not AI.",
      inputPrice: 0,
      outputPrice: 0,
    },
  ],
};

export const AI_PROVIDERS: AiProvider[] = [
  {
    id: "anthropic",
    label: "Claude",
    needsKey: true,
    keyPlaceholder: "sk-ant-…",
    keyUrl: "https://platform.claude.com/settings/keys",
    models: [
      {
        id: "claude-opus-5-6",
        label: "Claude Opus 5.6",
        hint: "Most thorough",
        inputPrice: 4,
        outputPrice: 20,
      },
      {
        id: "claude-haiku-5-5",
        label: "Claude Haiku 5.5",
        hint: "Fast and cheap",
        inputPrice: 0.1,
        outputPrice: 0.5,
      },
    ],
  },
  {
    id: "openai",
    label: "OpenAI",
    needsKey: true,
    keyPlaceholder: "sk-…",
    keyUrl: "https://platform.openai.com/api-keys",
    models: [
      {
        id: "gpt-6.2-sol",
        label: "GPT-6.2 Sol",
        hint: "Balanced",
        inputPrice: 2,
        outputPrice: 10,
      },
      {
        id: "gpt-6-luna",
        label: "GPT-6 Luna",
        hint: "Fast and cheap",
        inputPrice: 0.1,
        outputPrice: 0.5,
      },
    ],
  },
  {
    id: "google",
    label: "Gemini",
    needsKey: true,
    keyPlaceholder: "AIza…",
    keyUrl: "https://aistudio.google.com/apikey",
    models: [],
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    needsKey: true,
    keyPlaceholder: "sk-or-…",
    keyUrl: "https://openrouter.ai/settings/keys",
    baseUrl: "https://openrouter.ai/api/v1",
    models: [],
  },
  {
    id: "groq",
    label: "Groq",
    needsKey: true,
    keyPlaceholder: "gsk_…",
    keyUrl: "https://console.groq.com/keys",
    baseUrl: "https://api.groq.com/openai/v1",
    models: [],
  },
  {
    id: "mistral",
    label: "Mistral",
    needsKey: true,
    keyPlaceholder: "Paste your key",
    keyUrl: "https://console.mistral.ai/api-keys",
    baseUrl: "https://api.mistral.ai/v1",
    models: [],
  },
  {
    id: "xai",
    label: "xAI",
    needsKey: true,
    keyPlaceholder: "xai-…",
    keyUrl: "https://console.x.ai",
    baseUrl: "https://api.x.ai/v1",
    models: [],
  },
  {
    id: "custom",
    label: "Other",
    needsKey: true,
    keyPlaceholder: "Paste your key",
    keyUrl: "",
    models: [],
  },
];

export const findProvider = (id: string) =>
  [...AI_PROVIDERS, PRACTICE_PROVIDER].find((p) => p.id === id);

/** Our own price if we know the model, otherwise what the user entered. */
export function pricesOf(c: {
  provider: string;
  model: string;
  inputPrice: number;
  outputPrice: number;
}): { inputPrice: number; outputPrice: number } {
  return (
    findProvider(c.provider)?.models.find((m) => m.id === c.model) ?? {
      inputPrice: c.inputPrice,
      outputPrice: c.outputPrice,
    }
  );
}

export const costOf = (
  p: { inputPrice: number; outputPrice: number },
  input: number,
  output: number,
) => (input * p.inputPrice + output * p.outputPrice) / 1_000_000;
